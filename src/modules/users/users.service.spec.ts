import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DeleteResult, Repository } from 'typeorm';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { UserRole } from './entities/user-role.entity';
import { CreateUserDto } from './dtos/create-user.dto';
import {
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { UpdateUserDto } from './dtos/update-user.dto';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

type MockUserRepository = Pick<
  Repository<User>,
  'create' | 'save' | 'find' | 'findOne' | 'remove' | 'update'
>;
type MockRoleRepository = Pick<Repository<Role>, 'find'>;
type MockUserRoleRepository = Pick<
  Repository<UserRole>,
  'create' | 'save' | 'delete'
>;

const createMockUserRepo = (): MockUserRepository => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
  update: jest.fn(),
});

const createMockRoleRepo = (): MockRoleRepository => ({
  find: jest.fn(),
});

const createMockUserRoleRepo = (): MockUserRoleRepository => ({
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
});

describe('UsersService', () => {
  let service: UsersService;
  let userRepo: MockUserRepository;
  let roleRepo: MockRoleRepository;
  let userRoleRepo: MockUserRoleRepository;

  const mockUser = new User();
  mockUser.id = 'user-uuid';
  mockUser.email = 'test@test.com';
  mockUser.firstName = 'Test';
  mockUser.lastName = 'User';
  mockUser.passwordHash = 'hashedPassword';
  mockUser.userRoles = [];

  const mockRole = new Role();
  mockRole.id = 'role-uuid';
  mockRole.name = 'TESTER';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useFactory: createMockUserRepo,
        },
        {
          provide: getRepositoryToken(Role),
          useFactory: createMockRoleRepo,
        },
        {
          provide: getRepositoryToken(UserRole),
          useFactory: createMockUserRoleRepo,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    userRepo = module.get(getRepositoryToken(User));
    roleRepo = module.get(getRepositoryToken(Role));
    userRoleRepo = module.get(getRepositoryToken(UserRole));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createUserDto: CreateUserDto = {
      email: 'test@test.com',
      password: 'Password123!',
      firstName: 'Test',
      lastName: 'User',
      roleIds: [mockRole.id],
    };

    it('should create a user without roles if roleIds is empty', async () => {
      const dtoWithoutRoles = { ...createUserDto, roleIds: [] };

      // CORRECCIÓN: Usar mockResolvedValueOnce
      (userRepo.findOne as jest.Mock)
        .mockResolvedValueOnce(null) // Para validateEmailNotExists
        .mockResolvedValueOnce(mockUser); // Para findEntityById

      (roleRepo.find as jest.Mock).mockResolvedValue([]);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      (userRepo.create as jest.Mock).mockReturnValue(mockUser);
      (userRepo.save as jest.Mock).mockResolvedValue(mockUser);

      await service.create(dtoWithoutRoles);

      expect(userRoleRepo.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if email already exists', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      await expect(service.create(createUserDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw BadRequestException if a roleId is invalid', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(null);
      (roleRepo.find as jest.Mock).mockResolvedValue([]);
      await expect(service.create(createUserDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return an array of users', async () => {
      (userRepo.find as jest.Mock).mockResolvedValue([mockUser]);
      const users = await service.findAll();
      expect(users).toBeInstanceOf(Array);
      expect(users.length).toBe(1);
      expect(users[0].id).toBe(mockUser.id);
    });
  });

  describe('findOne', () => {
    it('should retrieve and return a single user by ID', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      const user = await service.findOne(mockUser.id);
      expect(user).toBeDefined();
      expect(user.id).toBe(mockUser.id);
    });

    it('should throw NotFoundException if user is not found', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(null);
      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByEmail', () => {
    it('should return a user by email', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      const user = await service.findByEmail('test@test.com');
      expect(user).toBeDefined();
      expect(user.email).toBe('test@test.com');
    });

    it('should throw NotFoundException if email is not found', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(null);
      await expect(service.findByEmail('wrong@test.com')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a user with new password and roles', async () => {
      const updateUserDto: UpdateUserDto = {
        email: 'new@email.com',
        password: 'NewPassword123!',
        roleIds: [mockRole.id],
      };
      const updatedUser = { ...mockUser, email: 'new@email.com' };

      (userRepo.findOne as jest.Mock)
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(updatedUser);

      (bcrypt.hash as jest.Mock).mockResolvedValue('newHashedPassword');
      (roleRepo.find as jest.Mock).mockResolvedValue([mockRole]);
      (userRepo.save as jest.Mock).mockResolvedValue(updatedUser);

      await service.update(mockUser.id, updateUserDto);

      expect(bcrypt.hash).toHaveBeenCalledWith(updateUserDto.password, 12);
      expect(userRoleRepo.delete).toHaveBeenCalledWith({ userId: mockUser.id });
      expect(userRoleRepo.save).toHaveBeenCalled();
      expect(userRepo.save).toHaveBeenCalled();
    });

    it('should update a user without changing password or roles', async () => {
      const updateUserDto: UpdateUserDto = { firstName: 'John' };
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      (userRepo.save as jest.Mock).mockResolvedValue({
        ...mockUser,
        ...updateUserDto,
      });

      await service.update(mockUser.id, updateUserDto);

      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(userRoleRepo.delete).not.toHaveBeenCalled();
      expect(userRoleRepo.save).not.toHaveBeenCalled();
      expect(userRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ firstName: 'John' }),
      );
    });

    it('should throw ConflictException on email conflict', async () => {
      const dtoWithExistingEmail: UpdateUserDto = {
        email: 'existing@test.com',
      };
      (userRepo.findOne as jest.Mock)
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce({ ...mockUser, id: 'another-uuid' });

      await expect(
        service.update(mockUser.id, dtoWithExistingEmail),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('should successfully remove a user', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      (userRoleRepo.delete as jest.Mock).mockResolvedValue({
        raw: [],
        affected: 1,
      } as DeleteResult);
      (userRepo.remove as jest.Mock).mockResolvedValue(mockUser);

      await service.remove(mockUser.id);

      expect(userRoleRepo.delete).toHaveBeenCalledWith({ userId: mockUser.id });
      expect(userRepo.remove).toHaveBeenCalledWith(mockUser);
    });
  });

  describe('validatePassword', () => {
    it('should return true for a valid password', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      const isValid = await service.validatePassword(
        mockUser.email,
        'password',
      );
      expect(isValid).toBe(true);
    });

    it('should return false for an invalid password', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      const isValid = await service.validatePassword(
        mockUser.email,
        'wrong-password',
      );
      expect(isValid).toBe(false);
    });

    it('should return false if the user does not exist', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(null);
      const isValid = await service.validatePassword(
        'nonexistent@test.com',
        'password',
      );
      expect(isValid).toBe(false);
    });
  });

  describe('2FA methods', () => {
    it('updateRefreshToken should call userRepo.update', async () => {
      await service.updateRefreshToken('user-uuid', 'hash');
      expect(userRepo.update).toHaveBeenCalledWith('user-uuid', {
        refreshTokenHash: 'hash',
      });
    });

    it('updateRefreshToken should handle null hash', async () => {
      await service.updateRefreshToken('user-uuid', null);
      expect(userRepo.update).toHaveBeenCalledWith('user-uuid', {
        refreshTokenHash: null,
      });
    });

    it('updateTwoFactorSecret should call userRepo.update', async () => {
      await service.updateTwoFactorSecret('user-uuid', 'secret');
      expect(userRepo.update).toHaveBeenCalledWith('user-uuid', {
        twoFactorSecret: 'secret',
      });
    });

    it('updateBackupCodes should call userRepo.update', async () => {
      await service.updateBackupCodes('user-uuid', 'codes');
      expect(userRepo.update).toHaveBeenCalledWith('user-uuid', {
        twoFactorBackupCodes: 'codes',
      });
    });

    it('enableTwoFactor should call userRepo.update', async () => {
      await service.enableTwoFactor('user-uuid');
      expect(userRepo.update).toHaveBeenCalledWith('user-uuid', {
        twoFactorEnabled: true,
      });
    });

    it('disableTwoFactor should call userRepo.update', async () => {
      await service.disableTwoFactor('user-uuid');
      expect(userRepo.update).toHaveBeenCalledWith('user-uuid', {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
      });
    });
  });

  describe('findUserFor2FA', () => {
    it('should return user with 2FA fields', async () => {
      const userFor2FA = {
        id: 'user-uuid',
        email: 'test@test.com',
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
      };
      (userRepo.findOne as jest.Mock).mockResolvedValue(userFor2FA);
      const result = await service.findUserFor2FA('user-uuid');
      expect(result).toHaveProperty('id');
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should throw NotFoundException if user not found', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(null);
      await expect(service.findUserFor2FA('wrong-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findUserEntityById', () => {
    it('should call findEntityById and return a user', async () => {
      (userRepo.findOne as jest.Mock).mockResolvedValue(mockUser);
      const result = await service.findUserEntityById(mockUser.id);
      expect(userRepo.findOne).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        relations: ['userRoles', 'userRoles.role'],
      });
      expect(result).toEqual(mockUser);
    });
  });
});

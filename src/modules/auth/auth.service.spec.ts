import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dtos/register.dto';
import { ResponseUserDto } from '../users/dtos/response-user.dto';
import { UserRole } from '../users/entities/user-role.entity';

// 1. Mockear el módulo bcrypt completo
jest.mock('bcrypt');

// Mock de UsersService
const mockUsersService = {
  findUserWithPasswordByEmail: jest.fn(),
  create: jest.fn(),
  updateRefreshToken: jest.fn(),
};

// Mock de JwtService
const mockJwtService = {
  sign: jest.fn(),
};

// Objeto User completo para evitar errores de TypeScript
const mockUser: User = {
  id: '1',
  email: 'test@test.com',
  passwordHash: 'hashedPassword',
  firstName: 'Test',
  lastName: 'User',
  createdAt: new Date(),
  refreshTokenHash: null,
  userRoles: [],
  purchases: [],
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('debería estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('debería retornar el usuario sin el hash de contraseña si las credenciales son válidas', async () => {
      const password = 'password';
      mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser(mockUser.email, password);

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash: _, ...userWithoutPassword } = mockUser;
      expect(result).toEqual(userWithoutPassword);
      expect(bcrypt.compare).toHaveBeenCalledWith(
        password,
        mockUser.passwordHash,
      );
    });

    it('debería retornar null si el usuario no se encuentra', async () => {
      mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(null);
      const result = await service.validateUser(
        'notfound@test.com',
        'password',
      );
      expect(result).toBeNull();
    });

    it('debería retornar null si la contraseña es incorrecta', async () => {
      mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await service.validateUser(
        mockUser.email,
        'wrongpassword',
      );

      expect(result).toBeNull();
      expect(bcrypt.compare).toHaveBeenCalledWith(
        'wrongpassword',
        mockUser.passwordHash,
      );
    });
  });

  describe('login', () => {
    it('debería retornar tokens y manejar un payload sin roles', async () => {
      const userWithoutRoles: User = { ...mockUser, userRoles: [] };
      const accessToken = 'access-token';
      const refreshToken = 'refresh-token';

      mockJwtService.sign
        .mockReturnValueOnce(accessToken)
        .mockReturnValueOnce(refreshToken);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-refresh-token');

      const result = await service.login(userWithoutRoles);

      expect(result).toEqual({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      expect(mockJwtService.sign).toHaveBeenCalledWith(
        { sub: userWithoutRoles.id, email: userWithoutRoles.email, roles: [] },
        expect.any(Object),
      );
      expect(bcrypt.hash).toHaveBeenCalledWith(refreshToken, 12);
    });

    it('debería crear un payload de JWT con roles si el usuario los tiene', async () => {
      const userWithRoles: User = {
        ...mockUser,
        userRoles: [{ role: { name: 'ADMINISTRATOR' } } as UserRole],
      };
      const accessToken = 'access-token-roles';
      const refreshToken = 'refresh-token-roles';

      mockJwtService.sign
        .mockReturnValueOnce(accessToken)
        .mockReturnValueOnce(refreshToken);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-refresh-token');

      await service.login(userWithRoles);

      expect(mockJwtService.sign).toHaveBeenCalledWith(
        {
          sub: userWithRoles.id,
          email: userWithRoles.email,
          roles: ['ADMINISTRATOR'],
        },
        expect.any(Object),
      );
    });
  });

  describe('register', () => {
    it('debería llamar a usersService.create y retornar el usuario creado', async () => {
      const registerDto: RegisterDto = {
        email: 'new@test.com',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User',
      };
      const expectedUser: ResponseUserDto = {
        id: 'new-id',
        email: 'new@test.com',
        firstName: 'Test',
        lastName: 'User',
        createdAt: new Date(),
        roleIds: [],
      };
      mockUsersService.create.mockResolvedValue(expectedUser);

      const result = await service.register(registerDto);

      expect(mockUsersService.create).toHaveBeenCalledWith(registerDto);
      expect(result).toEqual(expectedUser);
    });
  });

  describe('getUserByEmail', () => {
    it('debería llamar a usersService.findUserWithPasswordByEmail', async () => {
      const email = 'test@test.com';
      mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(mockUser);
      const result = await service.getUserByEmail(email);
      expect(mockUsersService.findUserWithPasswordByEmail).toHaveBeenCalledWith(
        email,
      );
      expect(result).toEqual(mockUser);
    });
  });

  describe('removeRefreshToken', () => {
    it('debería llamar a usersService.updateRefreshToken con null', async () => {
      const userId = 'user-id';
      await service.removeRefreshToken(userId);
      expect(mockUsersService.updateRefreshToken).toHaveBeenCalledWith(
        userId,
        null,
      );
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolesService } from './roles.service';
import { Role } from './entities/role.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { RolePermission } from './entities/role-permission.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { ConflictException, BadRequestException } from '@nestjs/common';
import { CreateRoleDto } from './dtos/create-role.dto';
import { UpdateRoleDto } from './dtos/update-role.dto';

// Mocks for repositories
const mockRoleRepo = {
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockPermissionRepo = {
  find: jest.fn(),
};

const mockRolePermissionRepo = {
  create: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
};

const mockUserRoleRepo = {
  count: jest.fn(),
};

describe('RolesService', () => {
  let service: RolesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        { provide: getRepositoryToken(Role), useValue: mockRoleRepo },
        {
          provide: getRepositoryToken(Permission),
          useValue: mockPermissionRepo,
        },
        {
          provide: getRepositoryToken(RolePermission),
          useValue: mockRolePermissionRepo,
        },
        { provide: getRepositoryToken(UserRole), useValue: mockUserRoleRepo },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a role with permissions', async () => {
      const createDto: CreateRoleDto = {
        name: 'New Role',
        permissionIds: ['perm-1'],
      };
      // Mock checks
      mockRoleRepo.findOne.mockResolvedValueOnce(null);
      mockPermissionRepo.find.mockResolvedValue([{ id: 'perm-1' }]);
      // Mock creation
      mockRoleRepo.create.mockReturnValue({ name: 'New Role' });
      mockRoleRepo.save.mockResolvedValue({ id: 'role-1', name: 'New Role' });
      mockRolePermissionRepo.create.mockReturnValue({});
      mockRolePermissionRepo.save.mockResolvedValue(undefined);
      // Mock final find to return the full object
      mockRoleRepo.findOne.mockResolvedValueOnce({
        id: 'role-1',
        name: 'New Role',
        rolePermissions: [{ permission: { id: 'perm-1' } }],
      });

      const result = await service.create(createDto);
      expect(result.name).toBe('New Role');
      expect(result.permissionIds).toContain('perm-1');
      expect(mockRolePermissionRepo.save).toHaveBeenCalled();
    });

    it('should create a role without permissions', async () => {
      const createDto: CreateRoleDto = { name: 'Simple Role' };
      mockRoleRepo.findOne.mockResolvedValueOnce(null); // For name check
      mockRoleRepo.create.mockReturnValue({ name: 'Simple Role' });
      mockRoleRepo.save.mockResolvedValue({
        id: 'role-2',
        name: 'Simple Role',
      });
      mockRoleRepo.findOne.mockResolvedValueOnce({
        id: 'role-2',
        name: 'Simple Role',
        rolePermissions: [],
      }); // For final find

      const result = await service.create(createDto);
      expect(result.name).toBe('Simple Role');
      expect(result.permissionIds).toEqual([]);
      expect(mockPermissionRepo.find).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if role name exists', async () => {
      mockRoleRepo.findOne.mockResolvedValue({ id: '1', name: 'Existing' });
      await expect(service.create({ name: 'Existing' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw BadRequestException if a permission ID is invalid', async () => {
      mockRoleRepo.findOne.mockResolvedValue(null);
      mockPermissionRepo.find.mockResolvedValue([]); // Simulate not finding the requested permission
      await expect(
        service.create({ name: 'Role', permissionIds: ['invalid-id'] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('should update a role and its permissions', async () => {
      const updateDto: UpdateRoleDto = {
        name: 'Updated Name',
        permissionIds: ['perm-new'],
      };
      const existingRole = { id: '1', name: 'Old Name' };

      mockRoleRepo.findOne.mockResolvedValueOnce(existingRole); // For findEntityById
      mockRoleRepo.findOne.mockResolvedValueOnce(null); // For name conflict check
      mockPermissionRepo.find.mockResolvedValue([{ id: 'perm-new' }]);
      mockRoleRepo.save.mockResolvedValue({});
      mockRolePermissionRepo.delete.mockResolvedValue({});
      mockRolePermissionRepo.create.mockReturnValue({});
      mockRolePermissionRepo.save.mockResolvedValue({});
      mockRoleRepo.findOne.mockResolvedValueOnce({
        // For final findEntityById
        id: '1',
        name: 'Updated Name',
        rolePermissions: [{ permission: { id: 'perm-new' } }],
      });

      const result = await service.update('1', updateDto);
      expect(result.name).toBe('Updated Name');
      expect(result.permissionIds).toEqual(['perm-new']);
      expect(mockRolePermissionRepo.delete).toHaveBeenCalledWith({
        roleId: '1',
      });
      expect(mockRolePermissionRepo.save).toHaveBeenCalled();
    });

    it('should remove all permissions if permissionIds is an empty array', async () => {
      const updateDto: UpdateRoleDto = { permissionIds: [] };
      const existingRole = { id: '1', name: 'Old Name' };

      mockRoleRepo.findOne.mockResolvedValue(existingRole);
      mockPermissionRepo.find.mockResolvedValue([]);
      mockRoleRepo.save.mockResolvedValue({});
      mockRolePermissionRepo.delete.mockResolvedValue({});

      await service.update('1', updateDto);
      expect(mockRolePermissionRepo.delete).toHaveBeenCalledWith({
        roleId: '1',
      });
      expect(mockRolePermissionRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove an unused role', async () => {
      const role = { id: '1', name: 'Unused Role' };
      mockRoleRepo.findOne.mockResolvedValue(role);
      mockUserRoleRepo.count.mockResolvedValue(0);

      await service.remove('1');

      expect(mockUserRoleRepo.count).toHaveBeenCalledWith({
        where: { roleId: '1' },
      });
      expect(mockRolePermissionRepo.delete).toHaveBeenCalledWith({
        roleId: '1',
      });
      expect(mockRoleRepo.remove).toHaveBeenCalledWith(role);
    });

    it('should throw ConflictException if the role is in use', async () => {
      const role = { id: '1', name: 'Used Role' };
      mockRoleRepo.findOne.mockResolvedValue(role);
      mockUserRoleRepo.count.mockResolvedValue(1); // In use by 1 user

      await expect(service.remove('1')).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return all roles', async () => {
      const roles = [{ id: '1', name: 'Admin' }];
      mockRoleRepo.find.mockResolvedValue(roles);
      const result = await service.findAll();
      expect(result).toHaveLength(1);
      expect(mockRoleRepo.find).toHaveBeenCalled();
    });
  });
});

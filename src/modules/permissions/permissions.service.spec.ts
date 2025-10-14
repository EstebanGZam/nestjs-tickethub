import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, ObjectLiteral } from 'typeorm';
import { PermissionsService } from './permissions.service';
import { Permission } from './entities/permission.entity';
import { RolePermission } from '../roles/entities/role-permission.entity';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CreatePermissionDto } from './dtos/create-permission.dto';
import { UpdatePermissionDto } from './dtos/update-permission.dto';

type MockRepository<T extends ObjectLiteral> = {
  [K in keyof Repository<T>]: jest.Mock;
};

const createMockRepository = <T extends ObjectLiteral>(): MockRepository<T> =>
  ({
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    count: jest.fn(),
  }) as unknown as MockRepository<T>;

describe('PermissionsService', () => {
  let service: PermissionsService;
  let permissionRepository: MockRepository<Permission>;
  let rolePermissionRepository: MockRepository<RolePermission>;

  const mockPermission: Permission = {
    id: 'a-uuid-string',
    name: 'VIEW_EVENTS',
    description: 'View all events',
    rolePermissions: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsService,
        {
          provide: getRepositoryToken(Permission),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(RolePermission),
          useFactory: createMockRepository,
        },
      ],
    }).compile();

    service = module.get<PermissionsService>(PermissionsService);
    permissionRepository = module.get(getRepositoryToken(Permission));
    rolePermissionRepository = module.get(getRepositoryToken(RolePermission));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('debería estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debería crear y retornar un permiso', async () => {
      const createDto: CreatePermissionDto = { name: 'NEW_PERMISSION' };
      permissionRepository.findOne.mockResolvedValue(null);
      permissionRepository.create.mockReturnValue(createDto as any);
      permissionRepository.save.mockResolvedValue({
        ...mockPermission,
        ...createDto,
      });

      const result = await service.create(createDto);
      expect(result.name).toEqual(createDto.name);
      expect(permissionRepository.save).toHaveBeenCalledWith(createDto);
    });

    it('debería lanzar ConflictException si el nombre del permiso ya existe', async () => {
      const createDto: CreatePermissionDto = { name: 'VIEW_EVENTS' };
      permissionRepository.findOne.mockResolvedValue(mockPermission);
      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('debería retornar un array de permisos', async () => {
      permissionRepository.find.mockResolvedValue([mockPermission]);
      const result = await service.findAll();
      expect(result).toBeInstanceOf(Array);
      expect(result[0].name).toEqual(mockPermission.name);
    });
  });

  describe('findOne', () => {
    it('debería encontrar y retornar un permiso por ID', async () => {
      permissionRepository.findOne.mockResolvedValue(mockPermission);
      const result = await service.findOne(mockPermission.id);
      expect(result.id).toEqual(mockPermission.id);
    });

    it('debería lanzar NotFoundException si el permiso no existe', async () => {
      permissionRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne('wrong-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('debería actualizar y retornar un permiso', async () => {
      const updateDto: UpdatePermissionDto = { name: 'UPDATED_PERMISSION' };
      const updatedPermission = { ...mockPermission, ...updateDto };

      permissionRepository.findOne
        .mockResolvedValueOnce(mockPermission)
        .mockResolvedValueOnce(null);
      permissionRepository.save.mockResolvedValue(updatedPermission);

      const result = await service.update(mockPermission.id, updateDto);
      expect(result.name).toEqual('UPDATED_PERMISSION');
    });

    it('debería lanzar ConflictException si el nuevo nombre ya está en uso', async () => {
      const updateDto: UpdatePermissionDto = { name: 'EXISTING_NAME' };
      permissionRepository.findOne.mockResolvedValueOnce(mockPermission);
      permissionRepository.findOne.mockResolvedValueOnce({
        id: 'another-id',
        name: 'EXISTING_NAME',
      });
      await expect(
        service.update(mockPermission.id, updateDto),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('debería eliminar un permiso si no está en uso', async () => {
      permissionRepository.findOne.mockResolvedValue(mockPermission);
      rolePermissionRepository.count.mockResolvedValue(0);

      await service.remove(mockPermission.id);
      expect(permissionRepository.remove).toHaveBeenCalledWith(mockPermission);
    });

    it('debería lanzar ConflictException si el permiso está en uso', async () => {
      permissionRepository.findOne.mockResolvedValue(mockPermission);
      rolePermissionRepository.count.mockResolvedValue(1);
      await expect(service.remove(mockPermission.id)).rejects.toThrow(
        ConflictException,
      );
    });

    it('debería lanzar NotFoundException si el permiso a eliminar no se encuentra', async () => {
      permissionRepository.findOne.mockResolvedValue(null);
      await expect(service.remove('wrong-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

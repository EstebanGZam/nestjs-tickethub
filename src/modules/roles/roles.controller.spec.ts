import { Test, TestingModule } from '@nestjs/testing';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { CreateRoleDto } from './dtos/create-role.dto';
import { UpdateRoleDto } from './dtos/update-role.dto';

describe('RolesController', () => {
  let controller: RolesController;

  const mockRolesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RolesController],
      providers: [
        {
          provide: RolesService,
          useValue: mockRolesService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<RolesController>(RolesController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a role', async () => {
      const dto: CreateRoleDto = { name: 'Admin' };
      const expectedResult = { id: '1', ...dto };
      mockRolesService.create.mockResolvedValue(expectedResult);
      expect(await controller.create(dto)).toEqual(expectedResult);
    });

    it('should propagate ConflictException from service', async () => {
      mockRolesService.create.mockRejectedValue(new ConflictException());
      await expect(controller.create({ name: 'Admin' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should find all roles', async () => {
      const expectedResult = [{ id: '1', name: 'Admin' }];
      mockRolesService.findAll.mockResolvedValue(expectedResult);
      expect(await controller.findAll()).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should find a role by ID', async () => {
      const expectedResult = { id: '1', name: 'Admin' };
      mockRolesService.findOne.mockResolvedValue(expectedResult);
      expect(await controller.findOne('1')).toEqual(expectedResult);
    });

    it('should propagate NotFoundException from service', async () => {
      mockRolesService.findOne.mockRejectedValue(new NotFoundException());
      await expect(controller.findOne('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a role', async () => {
      const dto: UpdateRoleDto = { name: 'Super Admin' };
      const expectedResult = { id: '1', name: 'Super Admin' };
      mockRolesService.update.mockResolvedValue(expectedResult);
      expect(await controller.update('1', dto)).toEqual(expectedResult);
    });

    it('should propagate NotFoundException from service on update', async () => {
      mockRolesService.update.mockRejectedValue(new NotFoundException());
      await expect(controller.update('1', {})).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should remove a role', async () => {
      mockRolesService.remove.mockResolvedValue(undefined);
      await expect(controller.remove('1')).resolves.toBeUndefined();
    });

    it('should propagate ConflictException from service on remove', async () => {
      mockRolesService.remove.mockRejectedValue(new ConflictException());
      await expect(controller.remove('1')).rejects.toThrow(ConflictException);
    });
  });
});

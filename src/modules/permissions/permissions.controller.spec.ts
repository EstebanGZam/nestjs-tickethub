import { Test, TestingModule } from '@nestjs/testing';
import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';
import { CreatePermissionDto } from './dtos/create-permission.dto';
import { UpdatePermissionDto } from './dtos/update-permission.dto';
import { ResponsePermissionDto } from './dtos/response-permission.dto';

const mockPermissionsService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('PermissionsController', () => {
  let controller: PermissionsController;

  const mockPermissionDto: ResponsePermissionDto = {
    id: 'a-uuid-string',
    name: 'VIEW_EVENTS',
    description: 'View all events',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PermissionsController],
      providers: [
        {
          provide: PermissionsService,
          useValue: mockPermissionsService,
        },
      ],
    }).compile();

    controller = module.get<PermissionsController>(PermissionsController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call service.create with correct data', async () => {
      const createDto: CreatePermissionDto = { name: 'NEW_PERMISSION' };
      mockPermissionsService.create.mockResolvedValue(mockPermissionDto);

      const result = await controller.create(createDto);

      expect(mockPermissionsService.create).toHaveBeenCalledWith(createDto);
      expect(result).toEqual(mockPermissionDto);
    });
  });

  describe('findAll', () => {
    it('should call service.findAll and return an array of permissions', async () => {
      mockPermissionsService.findAll.mockResolvedValue([mockPermissionDto]);

      const result = await controller.findAll();

      expect(mockPermissionsService.findAll).toHaveBeenCalled();
      expect(result).toEqual([mockPermissionDto]);
    });
  });

  describe('findOne', () => {
    it('should call service.findOne with the correct id', async () => {
      const id = 'a-uuid-string';
      mockPermissionsService.findOne.mockResolvedValue(mockPermissionDto);

      const result = await controller.findOne(id);

      expect(mockPermissionsService.findOne).toHaveBeenCalledWith(id);
      expect(result).toEqual(mockPermissionDto);
    });
  });

  describe('update', () => {
    it('should call service.update with correct id and data', async () => {
      const id = 'a-uuid-string';
      const updateDto: UpdatePermissionDto = { name: 'UPDATED_PERMISSION' };
      mockPermissionsService.update.mockResolvedValue({
        ...mockPermissionDto,
        ...updateDto,
      });

      const result = await controller.update(id, updateDto);

      expect(mockPermissionsService.update).toHaveBeenCalledWith(id, updateDto);
      expect(result.name).toEqual(updateDto.name);
    });
  });

  describe('remove', () => {
    it('should call service.remove with the correct id', async () => {
      const id = 'a-uuid-string';
      mockPermissionsService.remove.mockResolvedValue(undefined);

      await controller.remove(id);

      expect(mockPermissionsService.remove).toHaveBeenCalledWith(id);
    });
  });
});

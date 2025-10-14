import { Test, TestingModule } from '@nestjs/testing';
import { VenuesController } from './venues.controller';
import { VenuesService } from './venues.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { CreateVenueDto } from './dtos/create-venue.dto';
import { UpdateVenueDto } from './dtos/update-venue.dto';

describe('VenuesController', () => {
  let controller: VenuesController;

  const mockVenuesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockVenueResponse = {
    id: 'venue-id',
    name: 'Test Venue',
    address: '123 Test',
    city: 'Testville',
    maxCapacity: 100,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VenuesController],
      providers: [
        {
          provide: VenuesService,
          useValue: mockVenuesService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<VenuesController>(VenuesController);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call service.create with the provided DTO', async () => {
      const createDto: CreateVenueDto = {
        name: 'New Venue',
        address: 'Addr',
        city: 'City',
        maxCapacity: 100,
      };
      mockVenuesService.create.mockResolvedValue(mockVenueResponse);

      const result = await controller.create(createDto);

      expect(mockVenuesService.create).toHaveBeenCalledWith(createDto);
      expect(result).toEqual(mockVenueResponse);
    });
  });

  describe('findAll', () => {
    it('should call service.findAll and return an array of venues', async () => {
      mockVenuesService.findAll.mockResolvedValue([mockVenueResponse]);

      const result = await controller.findAll();

      expect(mockVenuesService.findAll).toHaveBeenCalled();
      expect(result).toEqual([mockVenueResponse]);
    });
  });

  describe('findOne', () => {
    it('should call service.findOne with the correct id', async () => {
      const id = 'venue-id';
      mockVenuesService.findOne.mockResolvedValue(mockVenueResponse);

      const result = await controller.findOne(id);

      expect(mockVenuesService.findOne).toHaveBeenCalledWith(id);
      expect(result).toEqual(mockVenueResponse);
    });
  });

  describe('update', () => {
    it('should call service.update with the correct id and DTO', async () => {
      const id = 'venue-id';
      const updateDto: UpdateVenueDto = { name: 'Updated Name' };
      mockVenuesService.update.mockResolvedValue({
        ...mockVenueResponse,
        ...updateDto,
      });

      const result = await controller.update(id, updateDto);

      expect(mockVenuesService.update).toHaveBeenCalledWith(id, updateDto);
      expect(result.name).toBe('Updated Name');
    });
  });

  describe('remove', () => {
    it('should call service.remove with the correct id', async () => {
      const id = 'venue-id';
      mockVenuesService.remove.mockResolvedValue(undefined);

      await controller.remove(id);

      expect(mockVenuesService.remove).toHaveBeenCalledWith(id);
    });
  });
});

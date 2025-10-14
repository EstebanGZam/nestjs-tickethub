import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VenuesService } from './venues.service';
import { Venue } from './entities/venue.entity';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { CreateVenueDto } from './dtos/create-venue.dto';
import { UpdateVenueDto } from './dtos/update-venue.dto';

type MockVenueRepository = Partial<Record<keyof Repository<Venue>, jest.Mock>>;

const createMockRepository = (): MockVenueRepository => ({
  findOne: jest.fn(),
  find: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
});

describe('VenuesService', () => {
  let service: VenuesService;
  let repository: MockVenueRepository;

  const mockVenue: Venue = {
    id: 'venue-uuid-1',
    name: 'Test Venue',
    address: '123 Test Street',
    city: 'Testville',
    maxCapacity: 1000,
    events: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VenuesService,
        {
          provide: getRepositoryToken(Venue),
          useFactory: createMockRepository,
        },
      ],
    }).compile();

    service = module.get<VenuesService>(VenuesService);
    repository = module.get<MockVenueRepository>(getRepositoryToken(Venue));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create and return a venue', async () => {
      const createDto: CreateVenueDto = {
        name: 'New Venue',
        address: '456 New Ave',
        city: 'New City',
        maxCapacity: 500,
      };
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);
      jest.spyOn(repository, 'save').mockResolvedValue(mockVenue);

      const result = await service.create(createDto);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { name: createDto.name },
        select: ['id'],
      });
      expect(repository.save).toHaveBeenCalled();
      expect(result.name).toBe(mockVenue.name);
    });

    it('should throw ConflictException if venue name already exists', async () => {
      const createDto: CreateVenueDto = {
        name: 'Existing Venue',
        address: '123',
        city: 'City',
        maxCapacity: 100,
      };
      jest.spyOn(repository, 'findOne').mockResolvedValue(mockVenue);

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('should return an array of venues', async () => {
      jest.spyOn(repository, 'find').mockResolvedValue([mockVenue]);
      const venues = await service.findAll();
      expect(venues).toHaveLength(1);
      expect(venues[0].name).toBe(mockVenue.name);
    });
  });

  describe('findOne', () => {
    it('should find and return a venue by ID', async () => {
      jest.spyOn(repository, 'findOne').mockResolvedValue(mockVenue);
      const result = await service.findOne(mockVenue.id);
      expect(result.id).toBe(mockVenue.id);
    });

    it('should throw NotFoundException if venue not found', async () => {
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);
      await expect(service.findOne('wrong-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a venue successfully', async () => {
      const updateDto: UpdateVenueDto = { name: 'Updated Venue Name' };
      const updatedVenue = { ...mockVenue, ...updateDto };

      jest.spyOn(repository, 'findOne').mockResolvedValueOnce(mockVenue);
      jest.spyOn(repository, 'findOne').mockResolvedValueOnce(null);
      jest.spyOn(repository, 'save').mockResolvedValue(updatedVenue);

      const result = await service.update(mockVenue.id, updateDto);
      expect(result.name).toBe('Updated Venue Name');
    });

    it('should update a venue without changing the name', async () => {
      const updateDto: UpdateVenueDto = { city: 'New City' };
      jest.spyOn(repository, 'findOne').mockResolvedValue(mockVenue);
      jest
        .spyOn(repository, 'save')
        .mockResolvedValue({ ...mockVenue, ...updateDto });

      const result = await service.update(mockVenue.id, updateDto);

      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(result.city).toBe('New City');
    });

    it('should throw ConflictException if updated name is already in use', async () => {
      const updateDto: UpdateVenueDto = { name: 'Existing Name' };
      const existingVenueWithDifferentId = { ...mockVenue, id: 'venue-uuid-2' };

      jest.spyOn(repository, 'findOne').mockResolvedValueOnce(mockVenue);
      jest
        .spyOn(repository, 'findOne')
        .mockResolvedValueOnce(existingVenueWithDifferentId);

      await expect(service.update(mockVenue.id, updateDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('should remove a venue if it has no associated events', async () => {
      const venueWithoutEvents = { ...mockVenue, events: [] };
      jest.spyOn(repository, 'findOne').mockResolvedValue(venueWithoutEvents);

      await service.remove(mockVenue.id);
      expect(repository.remove).toHaveBeenCalledWith(venueWithoutEvents);
    });

    it('should throw ConflictException if the venue has associated events', async () => {
      const venueWithEvents = {
        ...mockVenue,
        events: [{ id: 'event-1' } as any],
      };
      jest.spyOn(repository, 'findOne').mockResolvedValue(venueWithEvents);

      await expect(service.remove(mockVenue.id)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw NotFoundException if venue to remove is not found', async () => {
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);
      await expect(service.remove('wrong-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});

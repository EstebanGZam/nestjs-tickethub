import { VenueMapper } from './venue.mapper';
import { CreateVenueDto } from '../dtos/create-venue.dto';
import { Venue } from '../entities/venue.entity';
import { UpdateVenueDto } from '../dtos/update-venue.dto';
import { ResponseVenueDto } from '../dtos/response-venue.dto';

describe('VenueMapper', () => {
  describe('toEntity', () => {
    it('should map a CreateVenueDto to a Venue entity', () => {
      const createDto: CreateVenueDto = {
        name: 'Test Venue',
        address: '123 Test St',
        city: 'Test City',
        maxCapacity: 1000,
      };
      const entity = VenueMapper.toEntity(createDto);

      expect(entity).toBeInstanceOf(Venue);
      expect(entity.name).toEqual(createDto.name);
      expect(entity.maxCapacity).toEqual(createDto.maxCapacity);
    });
  });

  describe('updateEntity', () => {
    let entity: Venue;

    beforeEach(() => {
      entity = new Venue();
      entity.id = '1';
      entity.name = 'Old Name';
      entity.address = 'Old Address';
      entity.city = 'Old City';
      entity.maxCapacity = 500;
    });

    it('should update all provided fields', () => {
      const updateDto: UpdateVenueDto = {
        name: 'New Name',
        city: 'New City',
        maxCapacity: 1500,
      };
      const updated = VenueMapper.updateEntity(entity, updateDto);
      expect(updated.name).toBe('New Name');
      expect(updated.city).toBe('New City');
      expect(updated.maxCapacity).toBe(1500);
      expect(updated.address).toBe('Old Address'); // Should not change
    });

    it('should not update undefined fields', () => {
      const updateDto: UpdateVenueDto = { name: 'New Name Only' };
      const updated = VenueMapper.updateEntity(entity, updateDto);
      expect(updated.name).toBe('New Name Only');
      expect(updated.city).toBe('Old City');
    });
  });

  describe('toResponseDto', () => {
    it('should map a Venue entity to a ResponseVenueDto', () => {
      const venue = new Venue();
      venue.id = '1';
      venue.name = 'Test Venue';
      venue.createdAt = new Date();
      venue.updatedAt = new Date();

      const dto = VenueMapper.toResponseDto(venue);

      expect(dto).toBeInstanceOf(ResponseVenueDto);
      expect(dto.id).toBe('1');
      expect(dto.name).toBe('Test Venue');
    });
  });

  describe('toResponseDtoList', () => {
    it('should map an array of Venue entities to an array of DTOs', () => {
      const venue1 = new Venue();
      const venue2 = new Venue();
      const dtoList = VenueMapper.toResponseDtoList([venue1, venue2]);
      expect(dtoList.length).toBe(2);
      expect(dtoList[0]).toBeInstanceOf(ResponseVenueDto);
    });
  });
});

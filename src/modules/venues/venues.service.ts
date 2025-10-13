import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Venue } from './entities/venue.entity';
import { CreateVenueDto } from './dtos/create-venue.dto';
import { UpdateVenueDto } from './dtos/update-venue.dto';
import { ResponseVenueDto } from './dtos/response-venue.dto';
import { VenueMapper } from './mappers/venue.mapper';

@Injectable()
export class VenuesService {
  constructor(
    @InjectRepository(Venue)
    private readonly venueRepo: Repository<Venue>,
  ) {}

  async create(createVenueDto: CreateVenueDto): Promise<ResponseVenueDto> {
    await this.validateVenueNameNotExists(createVenueDto.name);

    const venue = VenueMapper.toEntity(createVenueDto);
    const savedVenue = await this.venueRepo.save(venue);

    return VenueMapper.toResponseDto(savedVenue);
  }

  async findAll(): Promise<ResponseVenueDto[]> {
    const venues = await this.venueRepo.find({
      order: { createdAt: 'DESC' },
    });
    return VenueMapper.toResponseDtoList(venues);
  }

  async findOne(id: string): Promise<ResponseVenueDto> {
    const venue = await this.findEntityById(id);
    return VenueMapper.toResponseDto(venue);
  }

  async update(
    id: string,
    updateVenueDto: UpdateVenueDto,
  ): Promise<ResponseVenueDto> {
    const venue = await this.findEntityById(id);

    if (updateVenueDto.name && updateVenueDto.name !== venue.name) {
      await this.validateVenueNameNotExists(updateVenueDto.name);
    }

    VenueMapper.updateEntity(venue, updateVenueDto);
    const updatedVenue = await this.venueRepo.save(venue);

    return VenueMapper.toResponseDto(updatedVenue);
  }

  async remove(id: string): Promise<void> {
    const venue = await this.venueRepo.findOne({
      where: { id },
      relations: ['events'],
    });

    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }

    // Check if venue has associated events
    if (venue.events && venue.events.length > 0) {
      throw new ConflictException(
        `Cannot delete venue with associated events. This venue has ${venue.events.length} event(s).`,
      );
    }

    await this.venueRepo.remove(venue);
  }

  private async findEntityById(id: string): Promise<Venue> {
    const venue = await this.venueRepo.findOne({
      where: { id },
    });

    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }

    return venue;
  }

  private async validateVenueNameNotExists(name: string): Promise<void> {
    const existingVenue = await this.venueRepo.findOne({
      where: { name },
      select: ['id'],
    });

    if (existingVenue) {
      throw new ConflictException('Venue name already in use');
    }
  }
}

import { plainToInstance } from 'class-transformer';
import { Venue } from '../entities/venue.entity';
import { CreateVenueDto } from '../dtos/create-venue.dto';
import { UpdateVenueDto } from '../dtos/update-venue.dto';
import { ResponseVenueDto } from '../dtos/response-venue.dto';

export class VenueMapper {
  static toEntity(createVenueDto: CreateVenueDto): Venue {
    const venue = new Venue();
    venue.name = createVenueDto.name;
    venue.address = createVenueDto.address;
    venue.city = createVenueDto.city;
    venue.maxCapacity = createVenueDto.maxCapacity;
    return venue;
  }

  static toResponseDto(venue: Venue): ResponseVenueDto {
    return plainToInstance(
      ResponseVenueDto,
      {
        id: venue.id,
        name: venue.name,
        address: venue.address,
        city: venue.city,
        maxCapacity: venue.maxCapacity,
        createdAt: venue.createdAt,
        updatedAt: venue.updatedAt,
      },
      { excludeExtraneousValues: true },
    );
  }

  static toResponseDtoList(venues: Venue[]): ResponseVenueDto[] {
    return venues.map((venue) => this.toResponseDto(venue));
  }

  static updateEntity(venue: Venue, updateVenueDto: UpdateVenueDto): Venue {
    if (updateVenueDto.name !== undefined) {
      venue.name = updateVenueDto.name;
    }

    if (updateVenueDto.address !== undefined) {
      venue.address = updateVenueDto.address;
    }

    if (updateVenueDto.city !== undefined) {
      venue.city = updateVenueDto.city;
    }

    if (updateVenueDto.maxCapacity !== undefined) {
      venue.maxCapacity = updateVenueDto.maxCapacity;
    }

    return venue;
  }
}

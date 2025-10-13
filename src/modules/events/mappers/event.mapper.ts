import { plainToInstance } from 'class-transformer';
import { Event } from '../entities/event.entity';
import { ResponseEventDto } from '../dto/response-event.dto';
import { VenueMapper } from '../../venues/mappers/venue.mapper';
import { EventCategoryMapper } from '../../event-categories/mappers/event-category.mapper';

export class EventMapper {
  static toResponseDto(event: Event): ResponseEventDto {
    return plainToInstance(
      ResponseEventDto,
      {
        id: event.id,
        title: event.title,
        description: event.description,
        date: event.date,
        status: event.status,
        category: event.category
          ? EventCategoryMapper.toResponseDto(event.category)
          : undefined,
        venue: event.venue ? VenueMapper.toResponseDto(event.venue) : undefined,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
      },
      { excludeExtraneousValues: true },
    );
  }

  static toResponseDtoList(events: Event[]): ResponseEventDto[] {
    return events.map((event) => this.toResponseDto(event));
  }
}

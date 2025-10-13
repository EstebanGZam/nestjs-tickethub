import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { ResponseVenueDto } from '../../venues/dtos/response-venue.dto';
import { ResponseEventCategoryDto } from '../../event-categories/dtos/response-event-category.dto';
import { EventStatus } from '../enums/event-status.enum';

@Exclude()
export class ResponseEventDto {
  @ApiProperty({
    description: 'Event unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  id: string;

  @ApiProperty({
    description: 'Event title',
    example: 'Rock Concert 2025',
  })
  @Expose()
  title: string;

  @ApiProperty({
    description: 'Event description',
    example: 'An amazing rock concert featuring top bands',
    required: false,
  })
  @Expose()
  description?: string;

  @ApiProperty({
    description: 'Event date and time',
    example: '2025-12-31T20:00:00Z',
  })
  @Expose()
  date: Date;

  @ApiProperty({
    description: 'Event status',
    enum: EventStatus,
    example: EventStatus.DRAFT,
  })
  @Expose()
  status: EventStatus;

  @ApiProperty({
    description: 'Event category',
    type: () => ResponseEventCategoryDto,
  })
  @Expose()
  @Type(() => ResponseEventCategoryDto)
  category: ResponseEventCategoryDto;

  @ApiProperty({
    description: 'Venue where the event will take place',
    type: () => ResponseVenueDto,
  })
  @Expose()
  @Type(() => ResponseVenueDto)
  venue: ResponseVenueDto;

  @ApiProperty({
    description: 'Date when the event was created',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the event was last updated',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  updatedAt: Date;
}

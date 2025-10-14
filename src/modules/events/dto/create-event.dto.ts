import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsDateString,
  IsUUID,
} from 'class-validator';

export class CreateEventDto {
  @ApiProperty({
    description: 'Event title',
    example: 'Rock Concert 2025',
    maxLength: 120,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @ApiProperty({
    description: 'Event description',
    example: 'An amazing rock concert featuring top bands',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Event date and time (ISO 8601 format)',
    example: '2025-12-31T20:00:00Z',
  })
  @IsDateString()
  @IsNotEmpty()
  date: string;

  @ApiProperty({
    description:
      'Event category UUID (required). Must reference an existing category. ' +
      'Create categories first via POST /event-categories or get existing IDs via GET /event-categories',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  categoryId: string;

  @ApiProperty({
    description:
      'Venue UUID where the event will take place (required). Must reference an existing venue. ' +
      'Create venues first via POST /venues or get existing IDs via GET /venues',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsUUID()
  @IsNotEmpty()
  venueId: string;
}

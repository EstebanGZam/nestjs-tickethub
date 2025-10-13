import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class ResponseVenueDto {
  @ApiProperty({
    description: 'Venue unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  id: string;

  @ApiProperty({
    description: 'Venue name',
    example: 'Madison Square Garden',
  })
  @Expose()
  name: string;

  @ApiProperty({
    description: 'Venue address',
    example: '4 Pennsylvania Plaza, New York, NY 10001',
  })
  @Expose()
  address: string;

  @ApiProperty({
    description: 'City where the venue is located',
    example: 'New York',
  })
  @Expose()
  city: string;

  @ApiProperty({
    description: 'Maximum capacity of the venue',
    example: 20000,
  })
  @Expose()
  maxCapacity: number;

  @ApiProperty({
    description: 'Date when the venue was created',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the venue was last updated',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  updatedAt: Date;
}

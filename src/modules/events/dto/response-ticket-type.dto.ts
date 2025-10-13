import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class ResponseTicketTypeDto {
  @ApiProperty({
    description: 'Ticket type unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  id: string;

  @ApiProperty({
    description: 'Ticket type name',
    example: 'VIP',
  })
  @Expose()
  name: string;

  @ApiProperty({
    description: 'Ticket type description',
    example: 'VIP access with backstage pass',
    required: false,
  })
  @Expose()
  description?: string;

  @ApiProperty({
    description: 'Ticket price',
    example: 150.0,
  })
  @Expose()
  price: number;

  @ApiProperty({
    description: 'Available quantity of tickets',
    example: 100,
  })
  @Expose()
  quantity: number;

  @ApiProperty({
    description: 'Date when the ticket type was created',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the ticket type was last updated',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  updatedAt: Date;
}

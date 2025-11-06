import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class EventStatisticsDto {
  @ApiProperty({
    description: 'Event ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  eventId: string;

  @ApiProperty({
    description: 'Total number of tickets sold',
    example: 150,
  })
  @Expose()
  ticketsSold: number;

  @ApiProperty({
    description: 'Total revenue generated from ticket sales',
    example: 15000.0,
  })
  @Expose()
  totalRevenue: number;

  @ApiProperty({
    description: 'Number of redeemed tickets',
    example: 120,
  })
  @Expose()
  ticketsRedeemed: number;

  @ApiProperty({
    description: 'Number of pending refund tickets',
    example: 5,
  })
  @Expose()
  ticketsPendingRefund: number;

  @ApiProperty({
    description: 'Number of refunded tickets',
    example: 3,
  })
  @Expose()
  ticketsRefunded: number;
}

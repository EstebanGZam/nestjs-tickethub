import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive, IsUUID } from 'class-validator';

/**
 * DTO for adding an item to the cart.
 */
export class AddToCartDto {
  /**
   * The unique identifier of the event.
   */
  @ApiProperty({
    description: 'The UUID of the event.',
    example: 'a9e52c8a-3d7c-4a2b-8b9a-4e2b8f3d9a1b',
  })
  @IsUUID()
  eventId: string;

  /**
   * The unique identifier of the ticket type.
   */
  @ApiProperty({
    description: 'The UUID of the ticket type.',
    example: 'b1d6f2c8-3e9a-4c1d-8a4a-5f3c9e1b7a2c',
  })
  @IsUUID()
  ticketTypeId: string;

  /**
   * The quantity of tickets to add.
   */
  @ApiProperty({
    description: 'The number of tickets to add to the cart.',
    example: 2,
    minimum: 1,
  })
  @IsInt()
  @IsPositive()
  quantity: number;
}

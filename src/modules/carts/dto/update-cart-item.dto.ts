import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

/**
 * DTO for updating the quantity of a cart item.
 */
export class UpdateCartItemDto {
  /**
   * The new quantity for the cart item.
   */
  @ApiProperty({
    description: 'The new quantity for the cart item.',
    example: 3,
    minimum: 1,
  })
  @IsInt()
  @IsPositive()
  quantity: number;
}

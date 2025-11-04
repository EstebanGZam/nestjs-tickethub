import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for ticket type information in cart item response.
 */
@Exclude()
export class ResponseTicketTypeDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description?: string;

  @ApiProperty()
  @Expose()
  price: number;
}

/**
 * DTO for cart item response.
 */
@Exclude()
export class ResponseCartItemDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty({ type: () => ResponseTicketTypeDto })
  @Expose()
  @Type(() => ResponseTicketTypeDto)
  ticketType: ResponseTicketTypeDto;

  @ApiProperty()
  @Expose()
  quantity: number;

  @ApiProperty()
  @Expose()
  unitPrice: number;

  @ApiProperty({
    description: 'Subtotal for this item (quantity * unitPrice)',
  })
  @Expose()
  get subtotal(): number {
    return this.quantity * this.unitPrice;
  }

  @ApiProperty()
  @Expose()
  addedAt: Date;
}

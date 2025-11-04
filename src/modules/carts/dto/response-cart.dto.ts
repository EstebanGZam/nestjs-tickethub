import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ResponseCartItemDto } from './response-cart-item.dto';
import { ResponseEventDto } from '../../events/dto/response-event.dto';

/**
 * DTO for cart response.
 */
@Exclude()
export class ResponseCartDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty({ type: () => ResponseEventDto })
  @Expose()
  @Type(() => ResponseEventDto)
  event: ResponseEventDto;

  @ApiProperty({ type: [ResponseCartItemDto] })
  @Expose()
  @Type(() => ResponseCartItemDto)
  items: ResponseCartItemDto[];

  @ApiProperty({
    description: 'Total amount for all items in the cart',
  })
  @Expose()
  get totalAmount(): number {
    if (!this.items || this.items.length === 0) {
      return 0;
    }
    return this.items.reduce((sum, item) => sum + item.subtotal, 0);
  }

  @ApiProperty()
  @Expose()
  expiresAt: Date;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

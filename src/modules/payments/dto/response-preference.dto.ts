import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

/**
 * DTO for payment preference response (Wompi Payment Link).
 */
@Exclude()
export class ResponsePreferenceDto {
  @ApiProperty({
    description: 'Payment link ID from payment provider',
    example: '12345-abc-def-ghi',
  })
  @Expose()
  paymentLinkId: string;

  @ApiProperty({
    description: 'Checkout URL where customer completes payment',
    example: 'https://checkout.wompi.co/l/12345-abc-def-ghi',
  })
  @Expose()
  checkoutUrl: string;

  @ApiProperty({
    description: 'Cart ID associated with this payment',
    example: 'uuid-cart-id',
  })
  @Expose()
  cartId: string;

  @ApiProperty({
    description: 'Payment provider used',
    example: 'wompi',
  })
  @Expose()
  provider: string;
}

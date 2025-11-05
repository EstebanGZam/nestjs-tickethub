import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

/**
 * DTO for payment preference response.
 */
@Exclude()
export class ResponsePreferenceDto {
  @ApiProperty({
    description: 'MercadoPago preference ID',
    example: 'abc123-def456-ghi789',
  })
  @Expose()
  preferenceId: string;

  @ApiProperty({
    description: 'Checkout URL for production',
    example: 'https://www.mercadopago.com/mla/checkout/start?pref_id=abc123',
  })
  @Expose()
  initPoint: string;

  @ApiProperty({
    description: 'Checkout URL for sandbox/testing',
    example:
      'https://sandbox.mercadopago.com/mla/checkout/start?pref_id=abc123',
  })
  @Expose()
  sandboxInitPoint: string;

  @ApiProperty({
    description: 'Cart ID associated with this payment',
    example: 'uuid-cart-id',
  })
  @Expose()
  cartId: string;
}

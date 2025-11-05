import { plainToInstance } from 'class-transformer';
import { Cart } from '../entities/cart.entity';
import { ResponseCartDto } from '../dto/response-cart.dto';

/**
 * Mapper for transforming Cart entities to DTOs.
 */
export class CartMapper {
  /**
   * Transforms a Cart entity to a ResponseCartDto.
   * @param cart - The cart entity to transform.
   * @returns The transformed response DTO.
   */
  static toResponseDto(cart: Cart): ResponseCartDto {
    return plainToInstance(ResponseCartDto, cart, {
      excludeExtraneousValues: true,
    });
  }

  /**
   * Transforms an array of Cart entities to ResponseCartDto array.
   * @param carts - The cart entities to transform.
   * @returns The transformed response DTOs.
   */
  static toResponseDtoList(carts: Cart[]): ResponseCartDto[] {
    return carts.map((cart) => this.toResponseDto(cart));
  }
}

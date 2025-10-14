import { plainToInstance } from 'class-transformer';
import { Purchase } from '../entities/purchase.entity';
import { ResponsePurchaseDto } from '../dto/response-purchase.dto';

export class PurchaseMapper {
  static toResponseDto(purchase: Purchase): ResponsePurchaseDto {
    return plainToInstance(ResponsePurchaseDto, purchase, {
      excludeExtraneousValues: true,
    });
  }
}

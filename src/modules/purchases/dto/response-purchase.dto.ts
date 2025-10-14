import { Exclude, Expose, Type } from 'class-transformer';
import { ResponseTicketDto } from '../../tickets/dto/response-ticket.dto';

@Exclude()
export class ResponsePurchaseDto {
  @Expose()
  id: string;

  @Expose()
  totalAmount: number;

  @Expose()
  status: string;

  @Expose()
  purchaseDate: Date;

  @Expose()
  @Type(() => ResponseTicketDto)
  tickets: ResponseTicketDto[];
}

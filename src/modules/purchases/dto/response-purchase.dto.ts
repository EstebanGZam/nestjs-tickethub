import { Exclude, Expose, Type } from 'class-transformer';
import { ResponseTicketDto } from '../../tickets/dto/response-ticket.dto';
import { ResponseEventDto } from 'src/modules/events/dto/response-event.dto';   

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
  @Type(() => ResponseEventDto)
  event: ResponseEventDto;

  @Expose()
  @Type(() => ResponseTicketDto)
  tickets: ResponseTicketDto[];
}

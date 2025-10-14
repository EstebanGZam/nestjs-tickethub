import { Exclude, Expose, Type } from 'class-transformer';
import { ResponseTicketDto } from '../../tickets/dto/response-ticket.dto';
import { ResponseEventDto } from 'src/modules/events/dto/response-event.dto';
import { ApiProperty } from '@nestjs/swagger';

@Exclude()
export class ResponsePurchaseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  totalAmount: number;

  @ApiProperty()
  @Expose()
  status: string;

  @ApiProperty()
  @Expose()
  purchaseDate: Date;
  
  @ApiProperty({ type: () => ResponseEventDto })
  @Expose()
  @Type(() => ResponseEventDto)
  event: ResponseEventDto;

  @ApiProperty({ type: [ResponseTicketDto] })
  @Expose()
  @Type(() => ResponseTicketDto)
  tickets: ResponseTicketDto[]; 
}

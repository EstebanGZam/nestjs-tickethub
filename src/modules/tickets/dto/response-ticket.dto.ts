import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class ResponseTicketDto {
  @Expose()
  id: string;

  @Expose()
  ticketCode: string;

  @Expose()
  price: number;

  @Expose()
  seat: string;

  @Expose()
  isValidated: boolean;
}

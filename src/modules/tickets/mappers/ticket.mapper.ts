import { plainToInstance } from 'class-transformer';
import { Ticket } from '../entities/ticket.entity';
import { ResponseTicketDto } from '../dto/response-ticket.dto';

export class TicketMapper {
  static toResponseDto(ticket: Ticket): ResponseTicketDto {
    return plainToInstance(ResponseTicketDto, ticket, {
      excludeExtraneousValues: true,
    });
  }

  static toResponseDtoList(tickets: Ticket[]): ResponseTicketDto[] {
    return tickets.map((ticket) => this.toResponseDto(ticket));
  }
}

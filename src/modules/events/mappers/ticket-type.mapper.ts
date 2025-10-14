import { plainToInstance } from 'class-transformer';
import { TicketType } from '../entities/ticket-type.entity';
import { ResponseTicketTypeDto } from '../dto/response-ticket-type.dto';

export class TicketTypeMapper {
  static toResponseDto(ticketType: TicketType): ResponseTicketTypeDto {
    return plainToInstance(
      ResponseTicketTypeDto,
      {
        id: ticketType.id,
        name: ticketType.name,
        description: ticketType.description,
        price: ticketType.price,
        quantity: ticketType.quantity,
        createdAt: ticketType.createdAt,
        updatedAt: ticketType.updatedAt,
      },
      { excludeExtraneousValues: true },
    );
  }

  static toResponseDtoList(ticketTypes: TicketType[]): ResponseTicketTypeDto[] {
    return ticketTypes.map((ticketType) => this.toResponseDto(ticketType));
  }
}

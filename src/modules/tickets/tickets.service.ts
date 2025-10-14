import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket } from './entities/ticket.entity';
import { TicketMapper } from './mappers/ticket.mapper';
import { ResponseTicketDto } from './dto/response-ticket.dto';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepo: Repository<Ticket>,
  ) {}

  /**
   * Validates a ticket by its code and marks it as used.
   * @param ticketCode - The unique code of the ticket to validate.
   * @returns The updated ticket.
   */
  async validateTicketByCode(ticketCode: string): Promise<ResponseTicketDto> {
    const ticket = await this.ticketRepo.findOneBy({ ticketCode });

    if (!ticket) {
      throw new NotFoundException(`Ticket with code ${ticketCode} not found.`);
    }

    if (ticket.isValidated) {
      throw new BadRequestException('This ticket has already been validated.');
    }

    ticket.isValidated = true;
    const savedTicket = await this.ticketRepo.save(ticket);
    return TicketMapper.toResponseDto(savedTicket);
  }
}

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Ticket } from './entities/ticket.entity';
import { Event } from '../events/entities/event.entity';
import { TicketMapper } from './mappers/ticket.mapper';
import { ResponseTicketDto } from './dto/response-ticket.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { BulkUpdateTicketStatusDto } from './dto/bulk-update-ticket-status.dto';
import { TicketStatus } from './enums/ticket-status.enum';
import { EventStatus } from '../events/enums/event-status.enum';

interface AuthUser {
  id: string;
  permissions: string[];
}

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketRepo: Repository<Ticket>,
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
  ) {}

  /**
   * Redeems a ticket by its code.
   * Tickets can only be redeemed when event is ACTIVE or IN_PROGRESS.
   * @param ticketCode - The unique code of the ticket to redeem.
   * @returns The updated ticket.
   */
  async validateTicketByCode(ticketCode: string): Promise<ResponseTicketDto> {
    const ticket = await this.ticketRepo.findOne({
      where: { ticketCode },
      relations: ['ticketType', 'ticketType.event'],
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket with code ${ticketCode} not found.`);
    }

    // Check ticket status
    if (ticket.status === TicketStatus.REDEEMED) {
      throw new BadRequestException('This ticket has already been redeemed.');
    }

    if (
      ticket.status === TicketStatus.PENDING_REFUND ||
      ticket.status === TicketStatus.REFUNDED
    ) {
      throw new BadRequestException(
        `This ticket cannot be redeemed. Status: ${ticket.status}`,
      );
    }

    // Check event status - tickets can only be redeemed when event is ACTIVE or IN_PROGRESS
    const event = ticket.ticketType.event;
    if (
      event.status !== EventStatus.ACTIVE &&
      event.status !== EventStatus.IN_PROGRESS
    ) {
      throw new BadRequestException(
        `Tickets can only be redeemed when the event is ACTIVE or IN_PROGRESS. Current event status: ${event.status}`,
      );
    }

    ticket.status = TicketStatus.REDEEMED;
    const savedTicket = await this.ticketRepo.save(ticket);
    return TicketMapper.toResponseDto(savedTicket);
  }

  /**
   * Updates the status of a single ticket.
   * Business rules:
   * - Cannot change status if ticket is REFUNDED (final state)
   * - Cannot change status if ticket is REDEEMED and event is FINISHED
   * - Buyer can request refund (NOT_REDEEMED/REDEEMED -> PENDING_REFUND) when event is SUSPENDED/CANCELLED
   * - Organizer can mark tickets as PENDING_REFUND when event is SUSPENDED/CANCELLED
   * - Admin can process refunds (PENDING_REFUND -> REFUNDED)
   */
  async updateTicketStatus(
    ticketId: string,
    dto: UpdateTicketStatusDto,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    user: AuthUser,
  ): Promise<ResponseTicketDto> {
    const ticket = await this.ticketRepo.findOne({
      where: { id: ticketId },
      relations: [
        'ticketType',
        'ticketType.event',
        'ticketType.event.organizer',
        'purchase',
        'purchase.user',
      ],
    });

    if (!ticket) {
      throw new NotFoundException(`Ticket with ID ${ticketId} not found`);
    }

    const event = ticket.ticketType.event;

    // Validate the status transition
    this.validateTicketStatusTransition(ticket, dto.status, event);

    ticket.status = dto.status;
    const updatedTicket = await this.ticketRepo.save(ticket);

    return TicketMapper.toResponseDto(updatedTicket);
  }

  /**
   * Bulk updates the status of multiple tickets.
   * Used by organizers to mark multiple tickets for refund when event is SUSPENDED/CANCELLED.
   */
  async bulkUpdateTicketStatus(
    eventId: string,
    dto: BulkUpdateTicketStatusDto,
    user: AuthUser,
  ): Promise<{ updated: number; tickets: ResponseTicketDto[] }> {
    const event = await this.eventRepo.findOne({
      where: { id: eventId },
      relations: ['organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    // Check if user is organizer or admin
    const isOwner = event.organizerId === user.id;
    // TODO: Check admin permissions when needed

    if (!isOwner) {
      throw new ForbiddenException(
        'Only the event organizer can bulk update ticket statuses',
      );
    }

    // Verify event is in a state where bulk updates make sense (SUSPENDED or CANCELLED)
    if (
      event.status !== EventStatus.SUSPENDED &&
      event.status !== EventStatus.CANCELLED
    ) {
      throw new BadRequestException(
        `Bulk ticket updates are only allowed when event is SUSPENDED or CANCELLED. Current status: ${event.status}`,
      );
    }

    // Get the tickets
    const tickets = await this.ticketRepo.find({
      where: { id: In(dto.ticketIds) },
      relations: ['ticketType', 'ticketType.event'],
    });

    if (tickets.length === 0) {
      throw new NotFoundException('No tickets found with the provided IDs');
    }

    // Verify all tickets belong to this event
    const invalidTickets = tickets.filter(
      (t) => t.ticketType.event.id !== eventId,
    );
    if (invalidTickets.length > 0) {
      throw new BadRequestException(
        'Some tickets do not belong to the specified event',
      );
    }

    // Update tickets
    for (const ticket of tickets) {
      // Can only bulk update to PENDING_REFUND for now
      if (dto.status !== TicketStatus.PENDING_REFUND) {
        throw new BadRequestException(
          'Bulk updates currently only support transitioning to PENDING_REFUND status',
        );
      }

      // Skip tickets that are already REFUNDED or PENDING_REFUND
      if (
        ticket.status === TicketStatus.REFUNDED ||
        ticket.status === TicketStatus.PENDING_REFUND
      ) {
        continue;
      }

      ticket.status = dto.status;
    }

    const updatedTickets = await this.ticketRepo.save(tickets);

    return {
      updated: updatedTickets.length,
      tickets: TicketMapper.toResponseDtoList(updatedTickets),
    };
  }

  /**
   * Validates ticket status transitions based on business rules.
   */
  private validateTicketStatusTransition(
    ticket: Ticket,
    newStatus: TicketStatus,
    event: Event,
  ): void {
    const currentStatus = ticket.status;

    // Cannot change status if ticket is REFUNDED (final state)
    if (currentStatus === TicketStatus.REFUNDED) {
      throw new BadRequestException(
        'Cannot change status of REFUNDED ticket (final state)',
      );
    }

    // Cannot change status if ticket is REDEEMED and event is FINISHED
    if (
      currentStatus === TicketStatus.REDEEMED &&
      event.status === EventStatus.FINISHED
    ) {
      throw new BadRequestException(
        'Cannot change status of REDEEMED ticket when event is FINISHED',
      );
    }

    // Validate specific transitions
    switch (newStatus) {
      case TicketStatus.REDEEMED:
        // Can only redeem if event is ACTIVE or IN_PROGRESS
        if (
          event.status !== EventStatus.ACTIVE &&
          event.status !== EventStatus.IN_PROGRESS
        ) {
          throw new BadRequestException(
            'Tickets can only be redeemed when event is ACTIVE or IN_PROGRESS',
          );
        }
        if (currentStatus !== TicketStatus.NOT_REDEEMED) {
          throw new BadRequestException(
            'Can only redeem tickets that are NOT_REDEEMED',
          );
        }
        break;

      case TicketStatus.PENDING_REFUND:
        // Can request refund when event is SUSPENDED or CANCELLED
        if (
          event.status !== EventStatus.SUSPENDED &&
          event.status !== EventStatus.CANCELLED
        ) {
          throw new BadRequestException(
            'Can only request refund when event is SUSPENDED or CANCELLED',
          );
        }
        break;

      case TicketStatus.REFUNDED:
        // Only admin can mark as REFUNDED
        // TODO: Add admin permission check
        if (currentStatus !== TicketStatus.PENDING_REFUND) {
          throw new BadRequestException(
            'Can only refund tickets that are PENDING_REFUND',
          );
        }
        break;

      case TicketStatus.NOT_REDEEMED:
        // Can go back to NOT_REDEEMED when event goes from SUSPENDED back to ACTIVE
        if (event.status !== EventStatus.ACTIVE) {
          throw new BadRequestException(
            'Can only reset to NOT_REDEEMED when event becomes ACTIVE again',
          );
        }
        break;

      default:
        throw new BadRequestException(
          `Invalid ticket status: ${newStatus as string}`,
        );
    }
  }
}

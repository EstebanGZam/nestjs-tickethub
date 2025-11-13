// src/modules/events/events.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { User } from '../users/entities/user.entity';
import { Ticket } from '../tickets/entities/ticket.entity';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { ResponseEventDto } from './dto/response-event.dto';
import { ResponseTicketTypeDto } from './dto/response-ticket-type.dto';
import { UpdateEventStatusDto } from './dto/update-event-status.dto';
import { EventStatisticsDto } from './dto/event-statistics.dto';
import { PaginatedEventsResponseDto } from './dto/paginated-events-response.dto';
import { EventMapper } from './mappers/event.mapper';
import { TicketTypeMapper } from './mappers/ticket-type.mapper';
import { EventStatus } from './enums/event-status.enum';
import { TicketStatus } from '../tickets/enums/ticket-status.enum';
import { PermissionEnum } from '../auth/enums/permissions.enum';
import { QueryEventsDto } from './dto/query-events.dto';

interface AuthUser {
  id: string;
  permissions: string[];
}

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly eventRepository: Repository<Event>,
    @InjectRepository(TicketType)
    private readonly ticketTypeRepository: Repository<TicketType>,
    @InjectRepository(EventCategory)
    private readonly eventCategoryRepository: Repository<EventCategory>,
    @InjectRepository(Venue)
    private readonly venueRepository: Repository<Venue>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Ticket)
    private readonly ticketRepository: Repository<Ticket>,
  ) {}

  // ========== EVENT CRUD ==========

  async create(dto: CreateEventDto, userId: string): Promise<ResponseEventDto> {
    // Verify that category and venue exist
    const category = await this.eventCategoryRepository.findOne({
      where: { id: dto.categoryId },
    });
    if (!category) {
      throw new NotFoundException(
        `Event category with ID ${dto.categoryId} not found`,
      );
    }

    const venue = await this.venueRepository.findOne({
      where: { id: dto.venueId },
    });
    if (!venue) {
      throw new NotFoundException(`Venue with ID ${dto.venueId} not found`);
    }

    // Verify user exists
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const event = this.eventRepository.create({
      title: dto.title,
      description: dto.description,
      date: new Date(dto.date),
      category,
      venue,
      organizer: user,
      organizerId: userId,
      status: EventStatus.DRAFT, // Always starts as DRAFT
    });

    const savedEvent = await this.eventRepository.save(event);

    // Reload with relations to return complete data
    const eventWithRelations = await this.eventRepository.findOne({
      where: { id: savedEvent.id },
      relations: ['category', 'venue', 'organizer'],
    });

    return EventMapper.toResponseDto(eventWithRelations!);
  }

  async findAll(
    user: AuthUser | undefined,
    query: QueryEventsDto,
  ): Promise<PaginatedEventsResponseDto> {
    const { page = 1, limit = 10 } = query;

    const qb = this.eventRepository
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.category', 'category')
      .leftJoinAndSelect('event.venue', 'venue')
      .leftJoinAndSelect('event.ticketTypes', 'ticketTypes')
      .leftJoinAndSelect('event.organizer', 'organizer');

    // Role-based access control
    if (!user) {
      // Public access: only active events
      qb.where('event.status = :status', { status: EventStatus.ACTIVE });
    } else {
      const isAdmin = user.permissions.includes(
        PermissionEnum.VIEW_PENDING_EVENTS,
      );
      const isOrganizer = user.permissions.includes(
        PermissionEnum.CREATE_EVENT,
      );

      if (isOrganizer && !isAdmin) {
        // Organizer sees their own events
        qb.where('event.organizerId = :userId', { userId: user.id });
      } else if (!isAdmin) {
        // Regular users/buyers only see active and in-progress events
        qb.where('event.status IN (:...statuses)', {
          statuses: [EventStatus.ACTIVE, EventStatus.IN_PROGRESS],
        });
      }
      // Admin sees all events, so no initial where clause is added
    }

    // Apply filters from query DTO
    if (query.search) {
      qb.andWhere(
        new Brackets((subQuery) => {
          subQuery
            .where('event.title ILIKE :search', {
              search: `%${query.search}%`,
            })
            .orWhere('event.description ILIKE :search', {
              search: `%${query.search}%`,
            });
        }),
      );
    }

    if (query.status) {
      qb.andWhere('event.status = :status', { status: query.status });
    }

    if (query.categoryId) {
      qb.andWhere('event.category = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.venueId) {
      qb.andWhere('event.venue = :venueId', { venueId: query.venueId });
    }

    if (query.dateFrom) {
      qb.andWhere('event.date >= :dateFrom', { dateFrom: query.dateFrom });
    }

    if (query.dateTo) {
      qb.andWhere('event.date <= :dateTo', { dateTo: query.dateTo });
    }

    // Ordering
    qb.orderBy('event.date', 'ASC');

    // Get total count before pagination
    const totalItems = await qb.getCount();

    // Apply pagination
    qb.skip((page - 1) * limit).take(limit);

    const events = await qb.getMany();

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalItems / limit);

    return {
      data: EventMapper.toResponseDtoList(events),
      meta: {
        currentPage: page,
        itemsPerPage: limit,
        totalItems,
        totalPages,
      },
    };
  }

  async findOne(id: string, user?: AuthUser): Promise<ResponseEventDto> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue', 'ticketTypes', 'organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // If no user (public access), only allow ACTIVE events
    if (!user) {
      if (event.status !== EventStatus.ACTIVE) {
        throw new NotFoundException(`Event with ID ${id} not found`);
      }
      return EventMapper.toResponseDto(event);
    }

    // Check access permissions for authenticated users
    this.validateEventAccess(event, user);

    return EventMapper.toResponseDto(event);
  }

  async update(
    id: string,
    dto: UpdateEventDto,
    user: AuthUser,
  ): Promise<ResponseEventDto> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue', 'organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Check ownership or admin
    this.validateEventOwnership(event, user);

    // Events can only be modified in DRAFT or SUSPENDED states
    if (
      event.status !== EventStatus.DRAFT &&
      event.status !== EventStatus.SUSPENDED
    ) {
      throw new BadRequestException(
        `Events can only be modified when in DRAFT or SUSPENDED status. Current status: ${event.status}`,
      );
    }

    // If updating category, verify it exists
    if (dto.categoryId) {
      const category = await this.eventCategoryRepository.findOne({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException(
          `Event category with ID ${dto.categoryId} not found`,
        );
      }
      event.category = category;
    }

    // If updating venue, verify it exists
    if (dto.venueId) {
      const venue = await this.venueRepository.findOne({
        where: { id: dto.venueId },
      });
      if (!venue) {
        throw new NotFoundException(`Venue with ID ${dto.venueId} not found`);
      }
      event.venue = venue;
    }

    // Update other fields
    if (dto.title !== undefined) event.title = dto.title;
    if (dto.description !== undefined) event.description = dto.description;
    if (dto.date !== undefined) event.date = new Date(dto.date);

    const updatedEvent = await this.eventRepository.save(event);

    // Reload with relations
    const eventWithRelations = await this.eventRepository.findOne({
      where: { id: updatedEvent.id },
      relations: ['category', 'venue', 'organizer'],
    });

    return EventMapper.toResponseDto(eventWithRelations!);
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: [
        'purchases',
        'purchases.tickets',
        'ticketTypes',
        'ticketTypes.tickets',
        'organizer',
      ],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Check ownership or admin
    const isAdmin = user.permissions.includes(
      PermissionEnum.VIEW_ALL_PURCHASES,
    );
    const isOwner = event.organizerId === user.id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException('You cannot delete this event');
    }

    // ORGANIZER cannot delete if has purchases
    if (!isAdmin && event.purchases && event.purchases.length > 0) {
      throw new BadRequestException(
        'Cannot delete event with existing purchases',
      );
    }

    // ADMIN can delete events with purchases
    // We need to use cascade deletion through the entity
    // The cascade: true in the Event entity should handle related deletions
    await this.eventRepository.remove(event);
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdateEventStatusDto,
    user: AuthUser,
  ): Promise<ResponseEventDto> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue', 'ticketTypes', 'organizer', 'purchases'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Check ownership or admin
    this.validateEventOwnership(event, user);

    const isAdmin = user.permissions.includes(
      PermissionEnum.VIEW_PENDING_EVENTS,
    );

    // Validate status transition and permissions
    this.validateStatusTransition(
      event,
      updateStatusDto.status,
      isAdmin,
      updateStatusDto.comment,
    );

    event.status = updateStatusDto.status;

    // Add status log for anomalous states (REJECTED, SUSPENDED, CANCELLED)
    const anomalousStates = [
      EventStatus.REJECTED,
      EventStatus.SUSPENDED,
      EventStatus.CANCELLED,
    ];

    if (anomalousStates.includes(updateStatusDto.status)) {
      const timestamp = new Date().toISOString();
      const logEntry = `[${timestamp}]+${updateStatusDto.status}+${user.id}: ${updateStatusDto.comment || 'No comment provided'}`;

      if (event.statusLogs) {
        event.statusLogs += '\n' + logEntry;
      } else {
        event.statusLogs = logEntry;
      }
    }

    // Handle automatic ticket status changes when event is CANCELLED
    if (updateStatusDto.status === EventStatus.CANCELLED) {
      await this.handleEventCancellation(id);
    }

    const updatedEvent = await this.eventRepository.save(event);

    // Reload with relations
    const eventWithRelations = await this.eventRepository.findOne({
      where: { id: updatedEvent.id },
      relations: ['category', 'venue', 'organizer', 'ticketTypes'],
    });

    return EventMapper.toResponseDto(eventWithRelations!);
  }

  private validateStatusTransition(
    event: Event,
    newStatus: EventStatus,
    isAdmin: boolean,
    comment?: string,
  ): void {
    const currentStatus = event.status;

    // FINAL STATES: Cannot change status of FINISHED or CANCELLED events
    if (
      currentStatus === EventStatus.FINISHED ||
      currentStatus === EventStatus.CANCELLED
    ) {
      throw new BadRequestException(
        `Cannot change status of ${currentStatus} event (final state)`,
      );
    }

    // Require comment for anomalous states
    const anomalousStates = [
      EventStatus.REJECTED,
      EventStatus.SUSPENDED,
      EventStatus.CANCELLED,
    ];
    if (anomalousStates.includes(newStatus) && !comment) {
      throw new BadRequestException(
        `A comment is required when transitioning to ${newStatus} status`,
      );
    }

    // Validate specific transitions based on current status
    switch (currentStatus) {
      case EventStatus.DRAFT:
        // From DRAFT, can only go to PENDING_APPROVAL
        if (newStatus !== EventStatus.PENDING_APPROVAL) {
          throw new BadRequestException(
            'From DRAFT status, can only transition to PENDING_APPROVAL',
          );
        }
        // Must have at least 1 ticket type to submit for approval
        if (!event.ticketTypes || event.ticketTypes.length === 0) {
          throw new BadRequestException(
            'Cannot submit for approval without ticket types. Create at least one ticket type first.',
          );
        }
        break;

      case EventStatus.PENDING_APPROVAL:
        // Only ADMIN can approve or reject
        if (!isAdmin) {
          throw new ForbiddenException(
            'Only administrators can approve or reject events',
          );
        }
        // Can only go to ACTIVE or REJECTED
        if (
          newStatus !== EventStatus.ACTIVE &&
          newStatus !== EventStatus.REJECTED
        ) {
          throw new BadRequestException(
            'From PENDING_APPROVAL status, can only transition to ACTIVE or REJECTED',
          );
        }
        break;

      case EventStatus.REJECTED:
        // From REJECTED, can go back to DRAFT or to CANCELLED
        if (
          newStatus !== EventStatus.DRAFT &&
          newStatus !== EventStatus.CANCELLED
        ) {
          throw new BadRequestException(
            'From REJECTED status, can only transition to DRAFT or CANCELLED',
          );
        }
        break;

      case EventStatus.ACTIVE:
        // From ACTIVE, can go to IN_PROGRESS (automatic), SUSPENDED, or CANCELLED
        if (
          newStatus !== EventStatus.IN_PROGRESS &&
          newStatus !== EventStatus.SUSPENDED &&
          newStatus !== EventStatus.CANCELLED
        ) {
          throw new BadRequestException(
            'From ACTIVE status, can only transition to IN_PROGRESS, SUSPENDED, or CANCELLED',
          );
        }
        break;

      case EventStatus.IN_PROGRESS:
        // From IN_PROGRESS, can go to FINISHED (automatic/manual), SUSPENDED, or CANCELLED
        if (
          newStatus !== EventStatus.FINISHED &&
          newStatus !== EventStatus.SUSPENDED &&
          newStatus !== EventStatus.CANCELLED
        ) {
          throw new BadRequestException(
            'From IN_PROGRESS status, can only transition to FINISHED, SUSPENDED, or CANCELLED',
          );
        }
        break;

      case EventStatus.SUSPENDED:
        // From SUSPENDED, can go back to PENDING_APPROVAL (after modifications)
        if (newStatus !== EventStatus.PENDING_APPROVAL) {
          throw new BadRequestException(
            'From SUSPENDED status, can only transition to PENDING_APPROVAL after making necessary modifications',
          );
        }
        break;

      default:
        throw new BadRequestException(
          `Invalid current status: ${currentStatus as string}`,
        );
    }
  }

  // ========== TICKET TYPES ==========

  async listTicketTypes(
    eventId: string,
    user?: AuthUser,
  ): Promise<ResponseTicketTypeDto[]> {
    // Verify event exists
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
      relations: ['organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    // If no user (public access), only allow ACTIVE events
    if (!user) {
      if (event.status !== EventStatus.ACTIVE) {
        throw new NotFoundException(`Event with ID ${eventId} not found`);
      }
    } else {
      // Check access permissions for authenticated users
      this.validateEventAccess(event, user);
    }

    const ticketTypes = await this.ticketTypeRepository.find({
      where: { event: { id: eventId } },
      order: { price: 'ASC' },
    });

    return TicketTypeMapper.toResponseDtoList(ticketTypes);
  }

  async createTicketType(
    eventId: string,
    dto: CreateTicketTypeDto,
    user: AuthUser,
  ): Promise<ResponseTicketTypeDto> {
    // Verify event exists
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
      relations: ['organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    // Check ownership or admin
    this.validateEventOwnership(event, user);

    const ticketType = this.ticketTypeRepository.create({
      name: String(dto.name),
      description: String(dto.description),
      price: Number(dto.price),
      quantity: Number(dto.quantity),
      event,
    });

    const savedTicketType = await this.ticketTypeRepository.save(ticketType);
    return TicketTypeMapper.toResponseDto(savedTicketType);
  }

  async updateTicketType(
    typeId: string,
    dto: UpdateTicketTypeDto,
    user: AuthUser,
  ): Promise<ResponseTicketTypeDto> {
    const ticketType = await this.ticketTypeRepository.findOne({
      where: { id: typeId },
      relations: ['event', 'event.organizer'],
    });

    if (!ticketType) {
      throw new NotFoundException(`Ticket type with ID ${typeId} not found`);
    }

    // Check ownership or admin
    this.validateEventOwnership(ticketType.event, user);

    // Update fields
    if (dto.name !== undefined) ticketType.name = String(dto.name);
    if (dto.description !== undefined)
      ticketType.description = String(dto.description);
    if (dto.price !== undefined) ticketType.price = Number(dto.price);
    if (dto.quantity !== undefined) ticketType.quantity = Number(dto.quantity);

    const updatedTicketType = await this.ticketTypeRepository.save(ticketType);
    return TicketTypeMapper.toResponseDto(updatedTicketType);
  }

  async deleteTicketType(typeId: string, user: AuthUser): Promise<void> {
    const ticketType = await this.ticketTypeRepository.findOne({
      where: { id: typeId },
      relations: ['event', 'event.organizer'],
    });

    if (!ticketType) {
      throw new NotFoundException(`Ticket type with ID ${typeId} not found`);
    }

    // Check ownership or admin
    this.validateEventOwnership(ticketType.event, user);

    await this.ticketTypeRepository.remove(ticketType);
  }

  // ========== EVENT STATISTICS ==========

  async getEventStatistics(
    eventId: string,
    user: AuthUser,
  ): Promise<EventStatisticsDto> {
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
      relations: ['organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    // Check access permissions
    this.validateEventOwnership(event, user);

    // Get all tickets for this event
    const tickets = await this.ticketRepository
      .createQueryBuilder('ticket')
      .innerJoin('ticket.ticketType', 'ticketType')
      .innerJoin('ticketType.event', 'event')
      .where('event.id = :eventId', { eventId })
      .getMany();

    const statistics: EventStatisticsDto = {
      eventId,
      ticketsSold: tickets.length,
      totalRevenue: tickets.reduce(
        (sum, ticket) => sum + Number(ticket.price),
        0,
      ),
      ticketsRedeemed: tickets.filter((t) => t.status === TicketStatus.REDEEMED)
        .length,
      ticketsPendingRefund: tickets.filter(
        (t) => t.status === TicketStatus.PENDING_REFUND,
      ).length,
      ticketsRefunded: tickets.filter((t) => t.status === TicketStatus.REFUNDED)
        .length,
    };

    return statistics;
  }

  // ========== STOCK MANAGEMENT ==========

  async decrementStock(
    typeId: string,
    qty: number,
    user: AuthUser,
  ): Promise<void> {
    if (qty <= 0) {
      throw new BadRequestException('Quantity must be greater than 0');
    }

    const ticketType = await this.ticketTypeRepository.findOne({
      where: { id: typeId },
      relations: ['event', 'event.organizer'],
    });

    if (!ticketType) {
      throw new NotFoundException(`Ticket type with ID ${typeId} not found`);
    }

    // Check ownership or admin
    this.validateEventOwnership(ticketType.event, user);

    if (ticketType.quantity < qty) {
      throw new BadRequestException(
        `Not enough stock. Available: ${ticketType.quantity}, Requested: ${qty}`,
      );
    }

    ticketType.quantity -= qty;
    await this.ticketTypeRepository.save(ticketType);
  }

  // ========== HELPER METHODS ==========

  /**
   * Handles automatic ticket status changes when an event is cancelled.
   * All REDEEMED tickets are automatically set to PENDING_REFUND.
   */
  private async handleEventCancellation(eventId: string): Promise<void> {
    const tickets = await this.ticketRepository
      .createQueryBuilder('ticket')
      .innerJoin('ticket.ticketType', 'ticketType')
      .innerJoin('ticketType.event', 'event')
      .where('event.id = :eventId', { eventId })
      .andWhere('ticket.status = :status', { status: TicketStatus.REDEEMED })
      .getMany();

    if (tickets.length > 0) {
      for (const ticket of tickets) {
        ticket.status = TicketStatus.PENDING_REFUND;
      }
      await this.ticketRepository.save(tickets);
    }
  }

  /**
   * Validates if user can access an event
   * - ADMIN: can access all events
   * - ORGANIZER: can access own events
   * - BUYER: can access only ACTIVE or IN_PROGRESS events
   */
  private validateEventAccess(event: Event, user: AuthUser): void {
    const isAdmin = user.permissions.includes(
      PermissionEnum.VIEW_PENDING_EVENTS,
    );
    const isOwner = event.organizerId === user.id;
    const isPublicEvent =
      event.status === EventStatus.ACTIVE ||
      event.status === EventStatus.IN_PROGRESS;

    if (isAdmin || isOwner || isPublicEvent) {
      return; // Access granted
    }

    throw new ForbiddenException(
      'You do not have access to this event. Only approved events are visible to buyers.',
    );
  }

  /**
   * Validates if user can modify an event
   * - ADMIN: can modify all events
   * - ORGANIZER: can modify only own events
   */
  private validateEventOwnership(event: Event, user: AuthUser): void {
    const isAdmin = user.permissions.includes(
      PermissionEnum.VIEW_PENDING_EVENTS,
    );
    const isOwner = event.organizerId === user.id;

    if (isAdmin || isOwner) {
      return; // Access granted
    }

    throw new ForbiddenException(
      'You can only modify your own events. This event belongs to another organizer.',
    );
  }
}

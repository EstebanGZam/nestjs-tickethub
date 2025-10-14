// src/modules/events/events.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { User } from '../users/entities/user.entity';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { ResponseEventDto } from './dto/response-event.dto';
import { ResponseTicketTypeDto } from './dto/response-ticket-type.dto';
import { UpdateEventStatusDto } from './dto/update-event-status.dto';
import { EventMapper } from './mappers/event.mapper';
import { TicketTypeMapper } from './mappers/ticket-type.mapper';
import { EventStatus } from './enums/event-status.enum';
import { PermissionEnum } from '../auth/enums/permissions.enum';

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

  async findAll(user: AuthUser): Promise<ResponseEventDto[]> {
    const isAdmin = user.permissions.includes(
      PermissionEnum.VIEW_PENDING_EVENTS,
    );
    const isOrganizer = user.permissions.includes(PermissionEnum.CREATE_EVENT);

    let events: Event[];

    if (isAdmin) {
      // ADMIN: sees all events
      events = await this.eventRepository.find({
        relations: ['category', 'venue', 'ticketTypes', 'organizer'],
        order: { date: 'ASC' },
      });
    } else if (isOrganizer) {
      // ORGANIZER: sees only their own events
      events = await this.eventRepository.find({
        where: { organizerId: user.id },
        relations: ['category', 'venue', 'ticketTypes', 'organizer'],
        order: { date: 'ASC' },
      });
    } else {
      // BUYER: sees only approved/active events
      events = await this.eventRepository.find({
        where: { status: EventStatus.ACTIVE },
        relations: ['category', 'venue', 'ticketTypes', 'organizer'],
        order: { date: 'ASC' },
      });
    }

    return EventMapper.toResponseDtoList(events);
  }

  async findOne(id: string, user: AuthUser): Promise<ResponseEventDto> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue', 'ticketTypes', 'organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Check access permissions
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
      relations: ['category', 'venue', 'ticketTypes', 'organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Check ownership or admin
    this.validateEventOwnership(event, user);

    // Only ADMIN can approve events (set status to ACTIVE)
    const isAdmin = user.permissions.includes(
      PermissionEnum.VIEW_PENDING_EVENTS,
    );
    if (
      updateStatusDto.status === EventStatus.ACTIVE &&
      event.status !== EventStatus.ACTIVE &&
      !isAdmin
    ) {
      throw new ForbiddenException(
        'Only administrators can approve and activate events',
      );
    }

    // Validate status transition
    this.validateStatusTransition(event, updateStatusDto.status);

    event.status = updateStatusDto.status;
    const updatedEvent = await this.eventRepository.save(event);

    // Reload with relations
    const eventWithRelations = await this.eventRepository.findOne({
      where: { id: updatedEvent.id },
      relations: ['category', 'venue', 'organizer'],
    });

    return EventMapper.toResponseDto(eventWithRelations!);
  }

  private validateStatusTransition(event: Event, newStatus: EventStatus): void {
    // Can't change status of FINISHED or CANCELLED events
    if (
      event.status === EventStatus.FINISHED ||
      event.status === EventStatus.CANCELLED
    ) {
      throw new BadRequestException(
        `Cannot change status of ${event.status} event`,
      );
    }

    // To activate (PRE_SALE or ACTIVE), must have at least 1 ticket type
    if (
      (newStatus === EventStatus.PRE_SALE ||
        newStatus === EventStatus.ACTIVE) &&
      (!event.ticketTypes || event.ticketTypes.length === 0)
    ) {
      throw new BadRequestException(
        'Cannot activate event without ticket types. Create at least one ticket type first.',
      );
    }

    // Can't go back to DRAFT from other statuses
    if (newStatus === EventStatus.DRAFT && event.status !== EventStatus.DRAFT) {
      throw new BadRequestException('Cannot revert event back to DRAFT status');
    }
  }

  // ========== TICKET TYPES ==========

  async listTicketTypes(
    eventId: string,
    user: AuthUser,
  ): Promise<ResponseTicketTypeDto[]> {
    // Verify event exists
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
      relations: ['organizer'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

    // Check access permissions
    this.validateEventAccess(event, user);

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
   * Validates if user can access an event
   * - ADMIN: can access all events
   * - ORGANIZER: can access own events
   * - BUYER: can access only ACTIVE events
   */
  private validateEventAccess(event: Event, user: AuthUser): void {
    const isAdmin = user.permissions.includes(
      PermissionEnum.VIEW_PENDING_EVENTS,
    );
    const isOwner = event.organizerId === user.id;
    const isActiveEvent = event.status === EventStatus.ACTIVE;

    if (isAdmin || isOwner || isActiveEvent) {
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

// src/modules/events/events.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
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
  ) {}

  // ========== EVENT CRUD ==========

  async create(dto: CreateEventDto): Promise<ResponseEventDto> {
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

    const event = this.eventRepository.create({
      title: dto.title,
      description: dto.description,
      date: new Date(dto.date),
      category,
      venue,
    });

    const savedEvent = await this.eventRepository.save(event);

    // Reload with relations to return complete data
    const eventWithRelations = await this.eventRepository.findOne({
      where: { id: savedEvent.id },
      relations: ['category', 'venue'],
    });

    return EventMapper.toResponseDto(eventWithRelations!);
  }

  async findAll(): Promise<ResponseEventDto[]> {
    const events = await this.eventRepository.find({
      relations: ['category', 'venue', 'ticketTypes'],
      order: { date: 'ASC' },
    });
    return EventMapper.toResponseDtoList(events);
  }

  async findOne(id: string): Promise<ResponseEventDto> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue', 'ticketTypes'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    return EventMapper.toResponseDto(event);
  }

  async update(id: string, dto: UpdateEventDto): Promise<ResponseEventDto> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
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
      relations: ['category', 'venue'],
    });

    return EventMapper.toResponseDto(eventWithRelations!);
  }

  async remove(id: string): Promise<void> {
    const event = await this.eventRepository.findOne({
      where: { id },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    await this.eventRepository.remove(event);
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdateEventStatusDto,
  ): Promise<ResponseEventDto> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue', 'ticketTypes'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    // Validate status transition
    this.validateStatusTransition(event, updateStatusDto.status);

    event.status = updateStatusDto.status;
    const updatedEvent = await this.eventRepository.save(event);

    // Reload with relations
    const eventWithRelations = await this.eventRepository.findOne({
      where: { id: updatedEvent.id },
      relations: ['category', 'venue'],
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

  async listTicketTypes(eventId: string): Promise<ResponseTicketTypeDto[]> {
    // Verify event exists
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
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
  ): Promise<ResponseTicketTypeDto> {
    // Verify event exists
    const event = await this.eventRepository.findOne({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${eventId} not found`);
    }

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
  ): Promise<ResponseTicketTypeDto> {
    const ticketType = await this.ticketTypeRepository.findOne({
      where: { id: typeId },
      relations: ['event'],
    });

    if (!ticketType) {
      throw new NotFoundException(`Ticket type with ID ${typeId} not found`);
    }

    // Update fields
    if (dto.name !== undefined) ticketType.name = String(dto.name);
    if (dto.description !== undefined)
      ticketType.description = String(dto.description);
    if (dto.price !== undefined) ticketType.price = Number(dto.price);
    if (dto.quantity !== undefined) ticketType.quantity = Number(dto.quantity);

    const updatedTicketType = await this.ticketTypeRepository.save(ticketType);
    return TicketTypeMapper.toResponseDto(updatedTicketType);
  }

  async deleteTicketType(typeId: string): Promise<void> {
    const ticketType = await this.ticketTypeRepository.findOne({
      where: { id: typeId },
    });

    if (!ticketType) {
      throw new NotFoundException(`Ticket type with ID ${typeId} not found`);
    }

    await this.ticketTypeRepository.remove(ticketType);
  }

  // ========== STOCK MANAGEMENT ==========

  async decrementStock(typeId: string, qty: number): Promise<void> {
    if (qty <= 0) {
      throw new BadRequestException('Quantity must be greater than 0');
    }

    const ticketType = await this.ticketTypeRepository.findOne({
      where: { id: typeId },
    });

    if (!ticketType) {
      throw new NotFoundException(`Ticket type with ID ${typeId} not found`);
    }

    if (ticketType.quantity < qty) {
      throw new BadRequestException(
        `Not enough stock. Available: ${ticketType.quantity}, Requested: ${qty}`,
      );
    }

    ticketType.quantity -= qty;
    await this.ticketTypeRepository.save(ticketType);
  }
}

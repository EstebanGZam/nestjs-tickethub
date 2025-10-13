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
import { EventCategory } from './entities/event-category.event';
import { Venue } from './entities/venue.entity';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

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

  async create(dto: CreateEventDto): Promise<Event> {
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

    return this.eventRepository.save(event);
  }

  async findAll(): Promise<Event[]> {
    return this.eventRepository.find({
      relations: ['category', 'venue', 'ticketTypes'],
      order: { date: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Event> {
    const event = await this.eventRepository.findOne({
      where: { id },
      relations: ['category', 'venue', 'ticketTypes'],
    });

    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    return event;
  }

  async update(id: string, dto: UpdateEventDto): Promise<Event> {
    const event = await this.findOne(id);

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

    return this.eventRepository.save(event);
  }

  async remove(id: string): Promise<void> {
    const event = await this.findOne(id);
    await this.eventRepository.remove(event);
  }

  // ========== TICKET TYPES ==========

  async listTicketTypes(eventId: string): Promise<TicketType[]> {
    // Verify event exists
    await this.findOne(eventId);

    return this.ticketTypeRepository.find({
      where: { event: { id: eventId } },
      order: { price: 'ASC' },
    });
  }

  async createTicketType(
    eventId: string,
    dto: CreateTicketTypeDto,
  ): Promise<TicketType> {
    // Verify event exists
    const event = await this.findOne(eventId);

    const ticketType = this.ticketTypeRepository.create({
      name: String(dto.name),
      description: String(dto.description),
      price: Number(dto.price),
      quantity: Number(dto.quantity),
      event,
    });

    return this.ticketTypeRepository.save(ticketType);
  }

  async updateTicketType(
    typeId: string,
    dto: UpdateTicketTypeDto,
  ): Promise<TicketType> {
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

    return this.ticketTypeRepository.save(ticketType);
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

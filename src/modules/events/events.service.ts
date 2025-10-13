// src/modules/events/events.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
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
    ) { }

    // ----- Events CRUD -----

    async create(dto: CreateEventDto): Promise<Event> {
        const newEvent = this.eventRepository.create(dto);
        return this.eventRepository.save(newEvent);
    }

    async findAll(): Promise<Event[]> {
        return this.eventRepository.find({
            order: {
                date: 'ASC',
                createdAt: 'DESC',
            },
        });
    }

    async findOne(id: string): Promise<Event> {
        const event = await this.eventRepository.findOneBy({ id });
        if (!event) {
            throw new NotFoundException(`Event with ID "${id}" not found`);
        }
        return event;
    }

    async update(id: string, dto: UpdateEventDto): Promise<Event> {
        const event = await this.eventRepository.preload({ id, ...dto });
        if (!event) {
            throw new NotFoundException(`Event with ID "${id}" not found`);
        }
        return this.eventRepository.save(event);
    }

    // 👇 CORREGIDO: Retorna Promise<void>
    async remove(id: string): Promise<void> {
        const result = await this.eventRepository.delete(id);

        // Si `result.affected` es 0, null, o undefined, lanza error.
        if (!result.affected) {
            throw new NotFoundException(`Event with ID "${id}" not found`);
        }
    }

    // ----- Ticket Types -----

    async listTicketTypes(eventId: string): Promise<TicketType[]> {
        const event = await this.findOne(eventId);
        return event.ticketTypes ?? [];
    }

    async createTicketType(eventId: string, dto: CreateTicketTypeDto): Promise<TicketType> {
        const event = await this.findOne(eventId);
        const newTicketType = this.ticketTypeRepository.create({
            ...dto,
            isPublic: dto.isPublic ?? true,
            event: event,
        });
        return this.ticketTypeRepository.save(newTicketType);
    }

    async updateTicketType(typeId: string, dto: UpdateTicketTypeDto): Promise<TicketType> {
        const ticketType = await this.ticketTypeRepository.preload({
            id: typeId,
            ...dto,
        });
        if (!ticketType) {
            throw new NotFoundException(`TicketType with ID "${typeId}" not found`);
        }
        return this.ticketTypeRepository.save(ticketType);
    }

    // 👇 CORREGIDO: Retorna Promise<void>
    async deleteTicketType(typeId: string): Promise<void> {
        const result = await this.ticketTypeRepository.delete(typeId);
        if (!result.affected) {
            throw new NotFoundException(`TicketType with ID "${typeId}" not found`);
        }
    }

    // ----- Stock -----

    // 👇 CORREGIDO: Retorna Promise<void> para consistencia
    async decrementStock(typeId: string, qty: number = 1): Promise<void> {
        if (qty <= 0) {
            throw new BadRequestException('Quantity (qty) must be greater than 0');
        }

        const result = await this.ticketTypeRepository
            .createQueryBuilder()
            .update(TicketType)
            .set({ stock: () => `stock - ${qty}` })
            .where("id = :id AND stock >= :qty", { id: typeId, qty })
            .execute();

        if (result.affected === 0) {
            throw new BadRequestException('Not enough stock or ticket type not found');
        }
    }
}
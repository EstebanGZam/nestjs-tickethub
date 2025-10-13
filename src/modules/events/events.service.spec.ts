// src/modules/events/events.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventsService } from './events.service';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

type MockRepository<T = any> = {
    findOneBy: jest.Mock;
    find: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    delete: jest.Mock;
    preload: jest.Mock;
    createQueryBuilder: jest.Mock;
};

const createMockRepository = <T = any>(): MockRepository<T> => ({
    findOneBy: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    preload: jest.fn(),
    createQueryBuilder: jest.fn(), // Se configurará en las pruebas de `decrementStock`
});

describe('EventsService', () => {
    let service: EventsService;
    let eventRepository: MockRepository<Event>;
    let ticketTypeRepository: MockRepository<TicketType>;

    const now = new Date('2025-12-12T20:00:00.000Z');

    const baseEvent = {
        id: 'a-uuid-string',
        title: 'Rock Festival 2025',
        description: 'Two-day live music event',
        date: now,
        location: 'Main Stadium',
        isPublic: true,
        ticketTypes: [],
        createdAt: now,
        updatedAt: now,
    } as Event;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                EventsService,
                { provide: getRepositoryToken(Event), useFactory: createMockRepository },
                { provide: getRepositoryToken(TicketType), useFactory: createMockRepository },
            ],
        }).compile();

        service = module.get<EventsService>(EventsService);
        eventRepository = module.get(getRepositoryToken(Event));
        ticketTypeRepository = module.get(getRepositoryToken(TicketType));
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // ---- Events CRUD ----

    it('create: should insert and return a new event', async () => {
        const createDto: CreateEventDto = {
            title: baseEvent.title,
            date: baseEvent.date,
            location: baseEvent.location,
        };
        eventRepository.create.mockReturnValue(baseEvent);
        eventRepository.save.mockResolvedValue(baseEvent);

        const result = await service.create(createDto);
        expect(eventRepository.create).toHaveBeenCalledWith(createDto);
        expect(eventRepository.save).toHaveBeenCalledWith(baseEvent);
        expect(result).toEqual(baseEvent);
    });

    it('findAll: should return a sorted list of events', async () => {
        eventRepository.find.mockResolvedValue([baseEvent]);
        const list = await service.findAll();

        expect(eventRepository.find).toHaveBeenCalledWith({
            order: { date: 'ASC', createdAt: 'DESC' },
        });
        expect(Array.isArray(list)).toBe(true);
        expect(list[0].id).toBe(baseEvent.id);
    });

    it('findOne: should find an event on success and throw on not found', async () => {
        eventRepository.findOneBy.mockResolvedValue(baseEvent);
        const ev = await service.findOne(baseEvent.id);
        expect(ev.id).toBe(baseEvent.id);

        eventRepository.findOneBy.mockResolvedValue(null);
        await expect(service.findOne('unknown-id')).rejects.toThrow(NotFoundException);
    });

    it('update: should return updated event or throw if not found', async () => {
        const updateDto: UpdateEventDto = { title: 'Updated Title' };
        const updatedEvent = { ...baseEvent, ...updateDto };

        eventRepository.preload.mockResolvedValue(updatedEvent);
        eventRepository.save.mockResolvedValue(updatedEvent);
        const result = await service.update(baseEvent.id, updateDto);
        expect(result.title).toBe('Updated Title');

        eventRepository.preload.mockResolvedValue(null);
        await expect(service.update('missing-id', updateDto)).rejects.toThrow(NotFoundException);
    });

    it('remove: should resolve on success or throw if not found', async () => {
        eventRepository.delete.mockResolvedValue({ affected: 1, raw: [] });
        await expect(service.remove(baseEvent.id)).resolves.toBeUndefined();

        eventRepository.delete.mockResolvedValue({ affected: 0, raw: [] });
        await expect(service.remove('missing-id')).rejects.toThrow(NotFoundException);
    });

    // ---- Ticket Types ----

    describe('listTicketTypes', () => {
        it('should return ticket types for an event', async () => {
            const eventWithTickets = { ...baseEvent, ticketTypes: [{ id: 'tt1' }] } as unknown as Event;
            jest.spyOn(service, 'findOne').mockResolvedValue(eventWithTickets);

            const list = await service.listTicketTypes(baseEvent.id);
            expect(list).toHaveLength(1);
        });

        it('should return an empty array if event has no ticket types', async () => {
            const eventWithoutTickets = { ...baseEvent, ticketTypes: undefined } as unknown as Event;
            jest.spyOn(service, 'findOne').mockResolvedValue(eventWithoutTickets);

            const list = await service.listTicketTypes(baseEvent.id);
            expect(list).toEqual([]);
        });
    });

    describe('createTicketType', () => {
        const createDto: CreateTicketTypeDto = { category: 'VIP', price: 100, stock: 50 };
        const newTicketType = { id: 'tt-new-id', ...createDto } as TicketType;

        beforeEach(() => {
            jest.spyOn(service, 'findOne').mockResolvedValue(baseEvent);
            ticketTypeRepository.create.mockReturnValue(newTicketType);
            ticketTypeRepository.save.mockResolvedValue(newTicketType);
        });

        it('should create a new ticket type with isPublic defaulting to true', async () => {
            await service.createTicketType(baseEvent.id, createDto);
            expect(ticketTypeRepository.create).toHaveBeenCalledWith({ ...createDto, isPublic: true, event: baseEvent });
        });

        it('should create a new ticket type with isPublic set to false', async () => {
            const dtoWithPublicFalse = { ...createDto, isPublic: false };
            await service.createTicketType(baseEvent.id, dtoWithPublicFalse);
            expect(ticketTypeRepository.create).toHaveBeenCalledWith({ ...dtoWithPublicFalse, event: baseEvent });
        });
    });

    it('updateTicketType: should update a ticket type or throw if not found', async () => {
        const updateDto: UpdateTicketTypeDto = { category: 'New Category' };
        const updatedTicketType = { id: 'tt1', ...updateDto } as TicketType;

        ticketTypeRepository.preload.mockResolvedValue(updatedTicketType);
        ticketTypeRepository.save.mockResolvedValue(updatedTicketType);

        const result = await service.updateTicketType('tt1', updateDto);
        expect(result.category).toBe('New Category');

        ticketTypeRepository.preload.mockResolvedValue(null);
        await expect(service.updateTicketType('missing-tt-id', updateDto)).rejects.toThrow(NotFoundException);
    });

    it('deleteTicketType: should delete a ticket type or throw if not found', async () => {
        ticketTypeRepository.delete.mockResolvedValue({ affected: 1, raw: [] });
        await expect(service.deleteTicketType('tt1')).resolves.toBeUndefined();

        ticketTypeRepository.delete.mockResolvedValue({ affected: 0, raw: [] });
        await expect(service.deleteTicketType('missing-tt-id')).rejects.toThrow(NotFoundException);
    });

    // ---- Stock ----

    describe('decrementStock', () => {
        const mockQueryBuilder = {
            update: jest.fn().mockReturnThis(),
            set: jest.fn().mockReturnThis(),
            where: jest.fn().mockReturnThis(),
            execute: jest.fn(),
        };

        beforeEach(() => {
            ticketTypeRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
        });

        afterEach(() => {
            // Limpia los mocks internos del queryBuilder después de cada prueba
            (mockQueryBuilder.execute as jest.Mock).mockClear();
        });

        it('should decrement stock successfully when sufficient', async () => {
            mockQueryBuilder.execute.mockResolvedValue({ affected: 1 });

            await service.decrementStock('tt1', 2);

            expect(mockQueryBuilder.update).toHaveBeenCalledWith(TicketType);
            expect(mockQueryBuilder.set).toHaveBeenCalledWith({ stock: expect.any(Function) });
            expect(mockQueryBuilder.where).toHaveBeenCalledWith("id = :id AND stock >= :qty", { id: 'tt1', qty: 2 });
        });

        it('should throw BadRequestException for insufficient stock', async () => {
            mockQueryBuilder.execute.mockResolvedValue({ affected: 0 });

            await expect(service.decrementStock('tt1', 3)).rejects.toThrow(BadRequestException);
            await expect(service.decrementStock('tt1', 3)).rejects.toThrow('Not enough stock or ticket type not found');
        });

        it('should throw BadRequestException if qty is 0 or less', async () => {
            await expect(service.decrementStock('tt1', 0)).rejects.toThrow('Quantity (qty) must be greater than 0');
            await expect(service.decrementStock('tt1', -1)).rejects.toThrow('Quantity (qty) must be greater than 0');
        });
    });
});
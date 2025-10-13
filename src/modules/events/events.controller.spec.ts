// src/modules/events/events.controller.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';

describe('EventsController', () => {
  let controller: EventsController;

  const mockEventsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    listTicketTypes: jest.fn(),
    createTicketType: jest.fn(),
    updateTicketType: jest.fn(),
    deleteTicketType: jest.fn(),
    decrementStock: jest.fn(),
  };

  const mockEvent = { id: 'some-event-id', title: 'Test Event' } as Event;
  const mockTicketType = { id: 'some-type-id', category: 'VIP' } as TicketType;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        {
          provide: EventsService,
          useValue: mockEventsService,
        },
      ],
    }).compile();

    controller = module.get<EventsController>(EventsController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // --- Pruebas para Eventos ---

  it('create -> should create a new event', async () => {
    const dto = { title: 'New Event' } as CreateEventDto;
    mockEventsService.create.mockResolvedValue(mockEvent);

    const result = await controller.create(dto);
    expect(mockEventsService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(mockEvent);
  });

  it('findAll -> should return an array of events', async () => {
    mockEventsService.findAll.mockResolvedValue([mockEvent]);

    const result = await controller.findAll();
    expect(mockEventsService.findAll).toHaveBeenCalled();
    expect(result).toEqual([mockEvent]);
  });

  it('findOne -> should return a single event', async () => {
    mockEventsService.findOne.mockResolvedValue(mockEvent);

    const result = await controller.findOne(mockEvent.id);
    expect(mockEventsService.findOne).toHaveBeenCalledWith(mockEvent.id);
    expect(result).toEqual(mockEvent);
  });

  it('update -> should update an event', async () => {
    const dto = { title: 'Updated Title' } as UpdateEventDto;
    mockEventsService.update.mockResolvedValue({ ...mockEvent, ...dto });

    const result = await controller.update(mockEvent.id, dto);
    expect(mockEventsService.update).toHaveBeenCalledWith(mockEvent.id, dto);
    expect(result.title).toBe('Updated Title');
  });

  it('remove -> should remove an event', async () => {
    mockEventsService.remove.mockResolvedValue(undefined);

    await controller.remove(mockEvent.id);
    expect(mockEventsService.remove).toHaveBeenCalledWith(mockEvent.id);
  });

  // --- Pruebas para Tipos de Boletos ---

  it('listTicketTypes -> should list ticket types for an event', async () => {
    mockEventsService.listTicketTypes.mockResolvedValue([mockTicketType]);

    const result = await controller.listTicketTypes(mockEvent.id);
    expect(mockEventsService.listTicketTypes).toHaveBeenCalledWith(mockEvent.id);
    expect(result).toEqual([mockTicketType]);
  });

  it('createTicketType -> should create a ticket type for an event', async () => {
    const dto = { category: 'General' } as CreateTicketTypeDto;
    mockEventsService.createTicketType.mockResolvedValue(mockTicketType);

    const result = await controller.createTicketType(mockEvent.id, dto);
    expect(mockEventsService.createTicketType).toHaveBeenCalledWith(mockEvent.id, dto);
    expect(result).toEqual(mockTicketType);
  });

  it('updateTicketType -> should update a ticket type', async () => {
    const dto = { price: 150 } as UpdateTicketTypeDto;
    mockEventsService.updateTicketType.mockResolvedValue({ ...mockTicketType, ...dto });

    const result = await controller.updateTicketType(mockTicketType.id, dto);
    expect(mockEventsService.updateTicketType).toHaveBeenCalledWith(mockTicketType.id, dto);
    expect(result.price).toBe(150);
  });

  it('deleteTicketType -> should delete a ticket type', async () => {
    mockEventsService.deleteTicketType.mockResolvedValue(undefined);

    await controller.deleteTicketType(mockTicketType.id);
    expect(mockEventsService.deleteTicketType).toHaveBeenCalledWith(mockTicketType.id);
  });

  // --- Pruebas para Stock ---

  describe('decrementStock', () => {
    it('should call service with provided qty', async () => {
      const qty = '2';
      mockEventsService.decrementStock.mockResolvedValue(undefined);

      await controller.decrementStock(mockTicketType.id, qty);
      expect(mockEventsService.decrementStock).toHaveBeenCalledWith(mockTicketType.id, 2);
    });

    it('should call service with default qty of 1', async () => {
      mockEventsService.decrementStock.mockResolvedValue(undefined);

      // Se llama con `undefined` para simular que el query param no fue provisto
      await controller.decrementStock(mockTicketType.id, undefined);
      expect(mockEventsService.decrementStock).toHaveBeenCalledWith(mockTicketType.id, 1);
    });
  });
});
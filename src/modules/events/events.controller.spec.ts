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

  // Mock del servicio con todas sus funciones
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
    jest.clearAllMocks(); // Limpia los mocks después de cada prueba
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('create -> should call service.create with correct data', async () => {
    const dto = { title: 'New Event' } as CreateEventDto;
    const event = { id: '1', ...dto } as Event;
    mockEventsService.create.mockResolvedValue(event);

    const result = await controller.create(dto);
    expect(mockEventsService.create).toHaveBeenCalledWith(dto);
    expect(result).toEqual(event);
  });

  it('remove -> should call service.remove and return void', async () => {
    const eventId = 'some-id';
    mockEventsService.remove.mockResolvedValue(undefined); // Simula una promesa que resuelve a void

    await controller.remove(eventId);
    expect(mockEventsService.remove).toHaveBeenCalledWith(eventId);
  });

  it('updateTicketType -> should call service.updateTicketType with correct data', async () => {
    const typeId = 'type-123';
    const dto = { price: 150 } as UpdateTicketTypeDto;
    const ticketType = { id: typeId, price: 150 } as TicketType;
    mockEventsService.updateTicketType.mockResolvedValue(ticketType);

    const result = await controller.updateTicketType(typeId, dto);
    // Verifica que se llama al servicio sin el eventId
    expect(mockEventsService.updateTicketType).toHaveBeenCalledWith(typeId, dto);
    expect(result.price).toBe(150);
  });
});
import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { UpdateEventStatusDto } from './dto/update-event-status.dto';
import { EventStatus } from './enums/event-status.enum';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

// Interfaz para un objeto Request simulado
interface MockRequest {
  user: {
    id: string;
    permissions: string[];
  };
}

const mockEventsService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  updateStatus: jest.fn(),
  remove: jest.fn(),
  listTicketTypes: jest.fn(),
  createTicketType: jest.fn(),
  updateTicketType: jest.fn(),
  deleteTicketType: jest.fn(),
  decrementStock: jest.fn(),
};

describe('EventsController', () => {
  let controller: EventsController;

  const mockUser = { id: 'user-uuid', permissions: ['VIEW_EVENTS'] };
  const mockRequest: MockRequest = { user: mockUser };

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

  it('create -> should call service.create', async () => {
    const dto = {} as CreateEventDto;
    await controller.create(dto, mockRequest);
    expect(mockEventsService.create).toHaveBeenCalledWith(dto, mockUser.id);
  });

  it('findAll -> should call service.findAll', async () => {
    const query = { page: 1, limit: 10 };
    await controller.findAll(mockRequest, query);
    expect(mockEventsService.findAll).toHaveBeenCalledWith(mockUser, query);
  });

  it('findOne -> should call service.findOne', async () => {
    const id = 'event-id';
    await controller.findOne(id, mockRequest);
    expect(mockEventsService.findOne).toHaveBeenCalledWith(id, mockUser);
  });

  it('update -> should call service.update', async () => {
    const id = 'event-id';
    const dto = {} as UpdateEventDto;
    await controller.update(id, dto, mockRequest);
    expect(mockEventsService.update).toHaveBeenCalledWith(id, dto, mockUser);
  });

  it('updateStatus -> should call service.updateStatus', async () => {
    const id = 'event-id';
    const dto: UpdateEventStatusDto = { status: EventStatus.ACTIVE };
    await controller.updateStatus(id, dto, mockRequest);
    expect(mockEventsService.updateStatus).toHaveBeenCalledWith(
      id,
      dto,
      mockUser,
    );
  });

  it('remove -> should call service.remove', async () => {
    const id = 'event-id';
    await controller.remove(id, mockRequest);
    expect(mockEventsService.remove).toHaveBeenCalledWith(id, mockUser);
  });

  it('listTicketTypes -> should call service.listTicketTypes', async () => {
    const eventId = 'event-id';
    await controller.listTicketTypes(eventId, mockRequest);
    expect(mockEventsService.listTicketTypes).toHaveBeenCalledWith(
      eventId,
      mockUser,
    );
  });

  it('createTicketType -> should call service.createTicketType', async () => {
    const eventId = 'event-id';
    const dto = {} as CreateTicketTypeDto;
    await controller.createTicketType(eventId, dto, mockRequest);
    expect(mockEventsService.createTicketType).toHaveBeenCalledWith(
      eventId,
      dto,
      mockUser,
    );
  });

  it('updateTicketType -> should call service.updateTicketType', async () => {
    const eventId = 'event-id';
    const typeId = 'type-id';
    const dto = {} as UpdateTicketTypeDto;
    await controller.updateTicketType(eventId, typeId, dto, mockRequest);
    expect(mockEventsService.updateTicketType).toHaveBeenCalledWith(
      typeId,
      dto,
      mockUser,
    );
  });

  it('deleteTicketType -> should call service.deleteTicketType', async () => {
    const eventId = 'event-id';
    const typeId = 'type-id';
    await controller.deleteTicketType(eventId, typeId, mockRequest);
    expect(mockEventsService.deleteTicketType).toHaveBeenCalledWith(
      typeId,
      mockUser,
    );
  });

  it('decrementStock -> should call service.decrementStock', async () => {
    const typeId = 'type-id';
    await controller.decrementStock(typeId, '5', mockRequest);
    expect(mockEventsService.decrementStock).toHaveBeenCalledWith(
      typeId,
      5,
      mockUser,
    );
  });
});

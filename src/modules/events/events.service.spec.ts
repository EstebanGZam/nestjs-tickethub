import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, ObjectLiteral } from 'typeorm';
import { EventsService } from './events.service';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { User } from '../users/entities/user.entity';
import { Ticket } from '../tickets/entities/ticket.entity';
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
// Omitimos UpdateEventDto ya que no se usa directamente en una instancia
// import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { UpdateEventStatusDto } from './dto/update-event-status.dto';
import { EventStatus } from './enums/event-status.enum';
import { PermissionEnum } from '../auth/enums/permissions.enum';
import { Purchase } from '../purchases/entities/purchase.entity';

// Definición estricta para el MockRepository
type MockRepository<T extends ObjectLiteral> = {
  [K in keyof Repository<T>]: jest.Mock;
};

// Factory para crear los mocks con todos los métodos necesarios
const createMockRepository = <T extends ObjectLiteral>(): MockRepository<T> =>
  ({
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  }) as unknown as MockRepository<T>;

describe('EventsService', () => {
  let service: EventsService;
  let eventRepository: MockRepository<Event>;
  let ticketTypeRepository: MockRepository<TicketType>;
  let eventCategoryRepository: MockRepository<EventCategory>;
  let venueRepository: MockRepository<Venue>;
  let userRepository: MockRepository<User>;

  // --- Mocks de Datos ---
  const organizerId = 'organizer-uuid';
  const otherOrganizerId = 'other-organizer-uuid';

  const adminUser = {
    id: 'admin-uuid',
    permissions: [
      PermissionEnum.VIEW_PENDING_EVENTS,
      PermissionEnum.VIEW_ALL_PURCHASES,
      PermissionEnum.CREATE_EVENT,
    ],
  };
  const organizerUser = {
    id: organizerId,
    permissions: [PermissionEnum.CREATE_EVENT],
  };
  const buyerUser = {
    id: 'buyer-uuid',
    permissions: [PermissionEnum.VIEW_EVENTS],
  };

  const mockCategory = {
    id: 'category-uuid',
    name: 'Concert',
  } as EventCategory;
  const mockVenue = { id: 'venue-uuid', name: 'Stadium' } as Venue;
  const mockOrganizer = { id: organizerId } as User;

  const mockEvent: Event = {
    id: 'event-uuid',
    title: 'Test Event',
    status: EventStatus.DRAFT,
    organizerId: organizerId,
    organizer: mockOrganizer,
    category: mockCategory,
    venue: mockVenue,
    ticketTypes: [],
    purchases: [],
    date: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Event;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: getRepositoryToken(Event),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(TicketType),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(EventCategory),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(Venue),
          useFactory: createMockRepository,
        },
        { provide: getRepositoryToken(User), useFactory: createMockRepository },
        {
          provide: getRepositoryToken(Ticket),
          useFactory: createMockRepository,
        },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
    eventRepository = module.get(getRepositoryToken(Event));
    ticketTypeRepository = module.get(getRepositoryToken(TicketType));
    eventCategoryRepository = module.get(getRepositoryToken(EventCategory));
    venueRepository = module.get(getRepositoryToken(Venue));
    userRepository = module.get(getRepositoryToken(User));
  });

  afterEach(() => jest.clearAllMocks());

  it('debería estar definido', () => {
    expect(service).toBeDefined();
  });

  // ========== EVENT CRUD ==========

  describe('create', () => {
    const createDto: CreateEventDto = {
      title: 'New Event',
      date: new Date().toISOString(),
      categoryId: 'cat-id',
      venueId: 'venue-id',
    };

    it('debería crear y retornar un evento', async () => {
      eventCategoryRepository.findOne.mockResolvedValue(mockCategory);
      venueRepository.findOne.mockResolvedValue(mockVenue);
      userRepository.findOne.mockResolvedValue(mockOrganizer);
      eventRepository.create.mockReturnValue({} as Event);
      eventRepository.save.mockResolvedValue({ id: 'new-id' } as Event);
      eventRepository.findOne.mockResolvedValue({ ...mockEvent, id: 'new-id' });

      const result = await service.create(createDto, organizerId);
      expect(result.id).toEqual('new-id');
    });

    it('debería lanzar NotFoundException si la categoría no existe', async () => {
      eventCategoryRepository.findOne.mockResolvedValue(null);
      await expect(service.create(createDto, organizerId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('debería lanzar NotFoundException si el venue no existe', async () => {
      eventCategoryRepository.findOne.mockResolvedValue(mockCategory);
      venueRepository.findOne.mockResolvedValue(null);
      await expect(service.create(createDto, organizerId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('debería lanzar NotFoundException si el usuario no existe', async () => {
      eventCategoryRepository.findOne.mockResolvedValue(mockCategory);
      venueRepository.findOne.mockResolvedValue(mockVenue);
      userRepository.findOne.mockResolvedValue(null);
      await expect(service.create(createDto, organizerId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    const mockQuery = { page: 1, limit: 10 };

    const createMockQueryBuilder = (results: any[]) => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(results.length),
      getMany: jest.fn().mockResolvedValue(results),
      getManyAndCount: jest.fn().mockResolvedValue([results, results.length]),
    });

    it('Admin debería poder ver todos los eventos', async () => {
      const mockQb = createMockQueryBuilder([mockEvent]);
      eventRepository.createQueryBuilder = jest.fn().mockReturnValue(mockQb);

      const result = await service.findAll(adminUser, mockQuery);

      expect(eventRepository.createQueryBuilder).toHaveBeenCalledWith('event');
      expect(result.data).toBeDefined();
    });

    it('Organizador debería ver solo sus eventos', async () => {
      const mockQb = createMockQueryBuilder([mockEvent]);
      eventRepository.createQueryBuilder = jest.fn().mockReturnValue(mockQb);

      await service.findAll(organizerUser, mockQuery);

      expect(eventRepository.createQueryBuilder).toHaveBeenCalledWith('event');
      expect(mockQb.where).toHaveBeenCalled();
    });

    it('Comprador debería ver solo eventos activos', async () => {
      const mockQb = createMockQueryBuilder([]);
      eventRepository.createQueryBuilder = jest.fn().mockReturnValue(mockQb);

      await service.findAll(buyerUser, mockQuery);

      expect(eventRepository.createQueryBuilder).toHaveBeenCalledWith('event');
      expect(mockQb.where).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('Admin debería poder ver un evento en borrador', async () => {
      eventRepository.findOne.mockResolvedValue(mockEvent);
      const result = await service.findOne(mockEvent.id, adminUser);
      expect(result).toBeDefined();
    });

    it('Organizador debería poder ver su propio evento en borrador', async () => {
      eventRepository.findOne.mockResolvedValue(mockEvent);
      const result = await service.findOne(mockEvent.id, organizerUser);
      expect(result).toBeDefined();
    });

    it('Comprador no debería poder ver un evento en borrador', async () => {
      eventRepository.findOne.mockResolvedValue(mockEvent);
      await expect(service.findOne(mockEvent.id, buyerUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('Comprador debería poder ver un evento activo', async () => {
      const activeEvent = { ...mockEvent, status: EventStatus.ACTIVE };
      eventRepository.findOne.mockResolvedValue(activeEvent);
      const result = await service.findOne(activeEvent.id, buyerUser);
      expect(result).toBeDefined();
    });

    it('debería lanzar NotFoundException si el evento no existe', async () => {
      eventRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne('wrong-id', adminUser)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('Organizador debería poder eliminar un evento propio sin compras', async () => {
      eventRepository.findOne.mockResolvedValue(mockEvent);
      await service.remove(mockEvent.id, organizerUser);
      expect(eventRepository.remove).toHaveBeenCalledWith(mockEvent);
    });

    it('Admin debería poder eliminar un evento con compras', async () => {
      const eventWithPurchases = {
        ...mockEvent,
        purchases: [{ id: 'purchase-1' }] as Purchase[],
      };
      eventRepository.findOne.mockResolvedValue(eventWithPurchases);
      await service.remove(mockEvent.id, adminUser);
      expect(eventRepository.remove).toHaveBeenCalledWith(eventWithPurchases);
    });

    it('debería lanzar NotFoundException si el evento no existe', async () => {
      eventRepository.findOne.mockResolvedValue(null);
      await expect(service.remove('wrong-id', adminUser)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateStatus', () => {
    it('debería actualizar el estado de un evento de DRAFT a PENDING_APPROVAL', async () => {
      const eventWithTickets = { ...mockEvent, ticketTypes: [{ id: 'tt-1' }] };
      const statusDto: UpdateEventStatusDto = {
        status: EventStatus.PENDING_APPROVAL,
      };

      // Primera llamada: devuelve el evento con status DRAFT
      eventRepository.findOne.mockResolvedValueOnce(eventWithTickets as any);

      eventRepository.save.mockResolvedValue({
        ...eventWithTickets,
        ...statusDto,
      });

      // Segunda llamada: devuelve el evento con status PENDING_APPROVAL
      eventRepository.findOne.mockResolvedValueOnce({
        ...eventWithTickets,
        ...statusDto,
      });

      const result = await service.updateStatus(
        mockEvent.id,
        statusDto,
        organizerUser,
      );
      expect(result.status).toEqual(EventStatus.PENDING_APPROVAL);
    });
  });

  describe('Ticket Types', () => {
    const createTicketDto: CreateTicketTypeDto = {
      name: 'VIP',
      price: 100,
      quantity: 50,
      description: '',
    };
    const mockTicketType = {
      id: 'tt-id',
      event: mockEvent,
      ...createTicketDto,
    } as TicketType;

    it('listTicketTypes debería retornar los ticket types', async () => {
      eventRepository.findOne.mockResolvedValue(mockEvent);
      ticketTypeRepository.find.mockResolvedValue([mockTicketType]);
      const result = await service.listTicketTypes(mockEvent.id, organizerUser);
      expect(result).toHaveLength(1);
      expect(ticketTypeRepository.find).toHaveBeenCalled();
    });

    it('createTicketType debería lanzar ForbiddenException para un no-propietario', async () => {
      const otherEvent = { ...mockEvent, organizerId: otherOrganizerId };
      eventRepository.findOne.mockResolvedValue(otherEvent);
      await expect(
        service.createTicketType(otherEvent.id, createTicketDto, organizerUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('updateTicketType debería actualizar campos', async () => {
      const updateTicketDto: UpdateTicketTypeDto = {
        price: 150,
        description: 'Updated',
      };
      const updatedTicketType = { ...mockTicketType, ...updateTicketDto };
      ticketTypeRepository.findOne.mockResolvedValue(mockTicketType);
      ticketTypeRepository.save.mockResolvedValue(updatedTicketType);

      const result = await service.updateTicketType(
        mockTicketType.id,
        updateTicketDto,
        organizerUser,
      );
      expect(result.price).toBe(150);
      expect(result.description).toBe('Updated');
    });

    it('deleteTicketType debería lanzar NotFoundException si el ticket no existe', async () => {
      ticketTypeRepository.findOne.mockResolvedValue(null);
      await expect(
        service.deleteTicketType('wrong-id', organizerUser),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('decrementStock', () => {
    it('debería lanzar BadRequestException si la cantidad es 0 o menor', async () => {
      await expect(
        service.decrementStock('type-id', 0, adminUser),
      ).rejects.toThrow(BadRequestException);
    });

    it('debería lanzar NotFoundException si ticket type no existe', async () => {
      ticketTypeRepository.findOne.mockResolvedValue(null);
      await expect(
        service.decrementStock('wrong-id', 1, adminUser),
      ).rejects.toThrow(NotFoundException);
    });

    it('debería lanzar ForbiddenException si el usuario no es propietario', async () => {
      const otherEvent = { ...mockEvent, organizerId: otherOrganizerId };
      const ticketType = {
        id: 'tt-id',
        quantity: 10,
        event: otherEvent,
      } as TicketType;
      ticketTypeRepository.findOne.mockResolvedValue(ticketType);
      await expect(
        service.decrementStock('tt-id', 1, organizerUser),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});

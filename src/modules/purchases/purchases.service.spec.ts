import { Test, TestingModule } from '@nestjs/testing';
import { PurchasesService } from './purchases.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Purchase, PurchaseStatus } from './entities/purchase.entity';
import { Event } from '../events/entities/event.entity';
import { TicketType } from '../events/entities/ticket-type.entity';
import { User } from '../users/entities/user.entity';
import { EventStatus } from '../events/enums/event-status.enum';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ResponsePurchaseDto } from './dto/response-purchase.dto';

// Mocks for repositories
const mockPurchaseRepo = {
  find: jest.fn(),
};

const mockEventRepo = {};
const mockTicketTypeRepo = {};

// Mock for DataSource and QueryRunner to simulate transactions
const mockQueryRunner = {
  connect: jest.fn(),
  startTransaction: jest.fn(),
  commitTransaction: jest.fn(),
  rollbackTransaction: jest.fn(),
  release: jest.fn(),
  manager: {
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  },
};

const mockDataSource = {
  createQueryRunner: jest.fn(() => mockQueryRunner),
};

describe('PurchasesService', () => {
  let service: PurchasesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PurchasesService,
        {
          provide: getRepositoryToken(Purchase),
          useValue: mockPurchaseRepo,
        },
        {
          provide: getRepositoryToken(Event),
          useValue: mockEventRepo,
        },
        {
          provide: getRepositoryToken(TicketType),
          useValue: mockTicketTypeRepo,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<PurchasesService>(PurchasesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto: CreatePurchaseDto = {
      eventId: 'event-uuid',
      ticketTypeId: 'ticket-type-uuid',
      quantity: 2,
    };
    const mockUser = { id: 'user-uuid' } as User;
    const mockEvent = {
      id: 'event-uuid',
      status: EventStatus.ACTIVE,
    } as Event;
    const mockTicketType = {
      id: 'ticket-type-uuid',
      quantity: 10,
      price: 100,
    } as TicketType;

    it('should throw NotFoundException if event not found', async () => {
      mockQueryRunner.manager.findOneBy.mockResolvedValue(null);

      await expect(service.create(createDto, mockUser)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException if event is not active or presale', async () => {
      const draftEvent = { ...mockEvent, status: EventStatus.DRAFT };
      mockQueryRunner.manager.findOneBy.mockResolvedValue(draftEvent);

      await expect(service.create(createDto, mockUser)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should throw NotFoundException if ticket type not found', async () => {
      mockQueryRunner.manager.findOneBy.mockResolvedValue(mockEvent);
      mockQueryRunner.manager.findOne.mockResolvedValue(null);

      await expect(service.create(createDto, mockUser)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException if not enough tickets available', async () => {
      const lowStockTicketType = { ...mockTicketType, quantity: 1 };
      mockQueryRunner.manager.findOneBy.mockResolvedValue(mockEvent);
      mockQueryRunner.manager.findOne.mockResolvedValue(lowStockTicketType);

      await expect(service.create(createDto, mockUser)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });
  });

  describe('findUserPurchases', () => {
    it('should return a list of user purchases', async () => {
      const userId = 'user-uuid';
      const mockPurchases = [
        { id: 'p1', totalAmount: 100 },
        { id: 'p2', totalAmount: 200 },
      ];
      mockPurchaseRepo.find.mockResolvedValue(mockPurchases);

      const result = await service.findUserPurchases(userId);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('p1');
      expect(mockPurchaseRepo.find).toHaveBeenCalledWith({
        where: { user: { id: userId } },
        relations: ['event', 'tickets', 'tickets.ticketType'],
        order: { purchaseDate: 'DESC' },
      });
    });

    it('should return an empty array if user has no purchases', async () => {
      const userId = 'user-uuid';
      mockPurchaseRepo.find.mockResolvedValue([]);

      const result = await service.findUserPurchases(userId);
      expect(result).toEqual([]);
    });
  });
});

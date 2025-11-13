import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketsService } from './tickets.service';
import { Ticket } from './entities/ticket.entity';
import { Event } from '../events/entities/event.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { TicketMapper } from './mappers/ticket.mapper';
import { ResponseTicketDto } from './dto/response-ticket.dto';
import { TicketStatus } from './enums/ticket-status.enum';

type MockTicketRepository = Pick<
  Repository<Ticket>,
  'findOneBy' | 'findOne' | 'save'
>;
type MockEventRepository = Pick<Repository<Event>, 'findOne'>;

const createMockRepository = (): MockTicketRepository => ({
  findOneBy: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
});

const createMockEventRepository = (): MockEventRepository => ({
  findOne: jest.fn(),
});

describe('TicketsService', () => {
  let service: TicketsService;
  let repository: MockTicketRepository;

  const mockTicket: Ticket = {
    id: 'a-valid-uuid',
    ticketCode: 'VALID123',
    qrCodeHash: 'a-qr-code-hash',
    price: 100,
    status: TicketStatus.NOT_REDEEMED,
    seat: 'A1',
    purchase: {} as any,
    ticketType: {} as any,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        {
          provide: getRepositoryToken(Ticket),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(Event),
          useFactory: createMockEventRepository,
        },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
    repository = module.get<MockTicketRepository>(getRepositoryToken(Ticket));
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateTicketByCode', () => {
    it('should successfully validate a valid and unused ticket', async () => {
      const unusedTicket = {
        ...mockTicket,
        status: TicketStatus.NOT_REDEEMED,
        ticketType: {
          id: 'ticket-type-1',
          event: {
            id: 'event-1',
            status: 'ACTIVE',
          },
        },
      };
      const savedTicket = { ...unusedTicket, status: TicketStatus.REDEEMED };

      jest.spyOn(repository, 'findOne').mockResolvedValue(unusedTicket as any);
      jest.spyOn(repository, 'save').mockResolvedValue(savedTicket as any);

      const result = await service.validateTicketByCode(
        unusedTicket.ticketCode,
      );

      expect(repository.findOne).toHaveBeenCalled();
      expect(repository.save).toHaveBeenCalled();

      expect(result).toEqual(TicketMapper.toResponseDto(savedTicket as any));
      expect(result.status).toBe(TicketStatus.REDEEMED);
    });

    it('should throw NotFoundException if the ticket code does not exist', async () => {
      const nonExistentCode = 'NONEXISTENT';
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);

      await expect(
        service.validateTicketByCode(nonExistentCode),
      ).rejects.toThrow(
        new NotFoundException(`Ticket with code ${nonExistentCode} not found.`),
      );

      expect(repository.findOne).toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if the ticket has already been redeemed', async () => {
      const alreadyRedeemedTicket = {
        ...mockTicket,
        status: TicketStatus.REDEEMED,
        ticketType: {
          id: 'ticket-type-1',
          event: {
            id: 'event-1',
            status: 'ACTIVE',
          },
        },
      };
      jest
        .spyOn(repository, 'findOne')
        .mockResolvedValue(alreadyRedeemedTicket as any);

      await expect(
        service.validateTicketByCode(alreadyRedeemedTicket.ticketCode),
      ).rejects.toThrow(BadRequestException);

      expect(repository.findOne).toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should correctly map the validated ticket to a ResponseTicketDto', async () => {
      const ticketToValidate = {
        ...mockTicket,
        status: TicketStatus.NOT_REDEEMED,
        ticketType: {
          id: 'ticket-type-1',
          event: {
            id: 'event-1',
            status: 'ACTIVE',
          },
        },
      };
      const expectedSavedTicket = {
        ...ticketToValidate,
        status: TicketStatus.REDEEMED,
      };
      jest
        .spyOn(repository, 'findOne')
        .mockResolvedValue(ticketToValidate as any);
      jest
        .spyOn(repository, 'save')
        .mockResolvedValue(expectedSavedTicket as any);

      const result = await service.validateTicketByCode(
        ticketToValidate.ticketCode,
      );

      expect(result).toBeInstanceOf(ResponseTicketDto);
      expect(result).toEqual({
        id: expectedSavedTicket.id,
        ticketCode: expectedSavedTicket.ticketCode,
        price: expectedSavedTicket.price,
        seat: expectedSavedTicket.seat,
        status: TicketStatus.REDEEMED,
      });

      expect(result).not.toHaveProperty('qrCodeHash');
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketsService } from './tickets.service';
import { Ticket } from './entities/ticket.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { TicketMapper } from './mappers/ticket.mapper';
import { ResponseTicketDto } from './dto/response-ticket.dto';

type MockTicketRepository = Pick<Repository<Ticket>, 'findOneBy' | 'save'>;

const createMockRepository = (): MockTicketRepository => ({
  findOneBy: jest.fn(),
  save: jest.fn(),
});

describe('TicketsService', () => {
  let service: TicketsService;
  let repository: MockTicketRepository;

  const mockTicket: Ticket = {
    id: 'a-valid-uuid',
    ticketCode: 'VALID123',
    qrCodeHash: 'a-qr-code-hash',
    price: 100,
    isValidated: false,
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
      const unusedTicket = { ...mockTicket, isValidated: false };
      const savedTicket = { ...unusedTicket, isValidated: true };

      jest.spyOn(repository, 'findOneBy').mockResolvedValue(unusedTicket);
      jest.spyOn(repository, 'save').mockResolvedValue(savedTicket);

      const result = await service.validateTicketByCode(
        unusedTicket.ticketCode,
      );

      expect(repository.findOneBy).toHaveBeenCalledWith({
        ticketCode: unusedTicket.ticketCode,
      });
      expect(repository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          ...unusedTicket,
          isValidated: true,
        }),
      );

      expect(result).toEqual(TicketMapper.toResponseDto(savedTicket));
      expect(result.isValidated).toBe(true);
    });

    it('should throw NotFoundException if the ticket code does not exist', async () => {
      const nonExistentCode = 'NONEXISTENT';
      jest.spyOn(repository, 'findOneBy').mockResolvedValue(null);

      await expect(
        service.validateTicketByCode(nonExistentCode),
      ).rejects.toThrow(
        new NotFoundException(`Ticket with code ${nonExistentCode} not found.`),
      );

      expect(repository.findOneBy).toHaveBeenCalledWith({
        ticketCode: nonExistentCode,
      });
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if the ticket has already been validated', async () => {
      const alreadyValidatedTicket = { ...mockTicket, isValidated: true };
      jest
        .spyOn(repository, 'findOneBy')
        .mockResolvedValue(alreadyValidatedTicket);

      await expect(
        service.validateTicketByCode(alreadyValidatedTicket.ticketCode),
      ).rejects.toThrow(
        new BadRequestException('This ticket has already been validated.'),
      );

      expect(repository.findOneBy).toHaveBeenCalledWith({
        ticketCode: alreadyValidatedTicket.ticketCode,
      });
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should correctly map the validated ticket to a ResponseTicketDto', async () => {
      const ticketToValidate = { ...mockTicket };
      const expectedSavedTicket = { ...mockTicket, isValidated: true };
      jest.spyOn(repository, 'findOneBy').mockResolvedValue(ticketToValidate);
      jest.spyOn(repository, 'save').mockResolvedValue(expectedSavedTicket);

      const result = await service.validateTicketByCode(
        ticketToValidate.ticketCode,
      );

      expect(result).toBeInstanceOf(ResponseTicketDto);
      expect(result).toEqual({
        id: expectedSavedTicket.id,
        ticketCode: expectedSavedTicket.ticketCode,
        price: expectedSavedTicket.price,
        seat: expectedSavedTicket.seat,
        isValidated: true,
      });

      expect(result).not.toHaveProperty('qrCodeHash');
    });
  });
});

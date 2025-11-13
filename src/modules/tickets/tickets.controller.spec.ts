import { Test, TestingModule } from '@nestjs/testing';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { ResponseTicketDto } from './dto/response-ticket.dto';

describe('TicketsController', () => {
  let controller: TicketsController;

  const mockTicketsService = {
    validateTicketByCode: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TicketsController],
      providers: [
        {
          provide: TicketsService,
          useValue: mockTicketsService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<TicketsController>(TicketsController);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('validate', () => {
    it('should call the service to validate a ticket', async () => {
      const ticketCode = 'VALIDATE123';
      const expectedResponse: ResponseTicketDto = {
        id: 'ticket-id',
        ticketCode,
        price: 100,
        seat: 'A1',
        status: 'REDEEMED' as any,
      };

      mockTicketsService.validateTicketByCode.mockResolvedValue(
        expectedResponse,
      );

      const result = await controller.validate(ticketCode);

      expect(mockTicketsService.validateTicketByCode).toHaveBeenCalledWith(
        ticketCode,
      );
      expect(result).toEqual(expectedResponse);
    });
  });
});

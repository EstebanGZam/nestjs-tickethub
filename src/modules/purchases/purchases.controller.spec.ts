import { Test, TestingModule } from '@nestjs/testing';
import { PurchasesController } from './purchases.controller';
import { PurchasesService } from './purchases.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { User } from '../users/entities/user.entity';

const mockPurchasesService = {
  create: jest.fn(),
  findUserPurchases: jest.fn(),
};

describe('PurchasesController', () => {
  let controller: PurchasesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PurchasesController],
      providers: [
        {
          provide: PurchasesService,
          useValue: mockPurchasesService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<PurchasesController>(PurchasesController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call the service create method with correct DTO and user', async () => {
      const createDto: CreatePurchaseDto = {
        eventId: 'event-uuid',
        ticketTypeId: 'ticket-type-uuid',
        quantity: 2,
      };
      const mockUser = { id: 'user-uuid' } as User;
      const mockRequest = { user: mockUser };
      const expectedResult = { id: 'new-purchase-uuid', ...createDto };

      mockPurchasesService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(createDto, mockRequest as any);

      expect(mockPurchasesService.create).toHaveBeenCalledWith(
        createDto,
        mockUser,
      );
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findMyPurchases', () => {
    it("should call the service findUserPurchases with the logged-in user's ID", async () => {
      const mockUser = { id: 'user-uuid' } as User;
      const mockRequest = { user: mockUser };
      const expectedPurchases = [{ id: 'purchase-1' }, { id: 'purchase-2' }];

      mockPurchasesService.findUserPurchases.mockResolvedValue(
        expectedPurchases,
      );

      const result = await controller.findMyPurchases(mockRequest as any);

      expect(mockPurchasesService.findUserPurchases).toHaveBeenCalledWith(
        mockUser.id,
      );
      expect(result).toEqual(expectedPurchases);
    });
  });
});

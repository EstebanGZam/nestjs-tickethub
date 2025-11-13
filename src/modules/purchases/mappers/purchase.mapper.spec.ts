import { PurchaseMapper } from './purchase.mapper';
import { Purchase } from '../entities/purchase.entity';
import { ResponsePurchaseDto } from '../dto/response-purchase.dto';
import { Event } from '../../events/entities/event.entity';

describe('PurchaseMapper', () => {
  it('should map a Purchase entity to a ResponsePurchaseDto', () => {
    // 1. Arrange
    const purchaseEntity: Purchase = {
      id: 'uuid-purchase-1',
      totalAmount: 200,
      status: 'COMPLETED' as any,
      purchaseDate: new Date(),
      user: {} as any, // Mock user if needed for more detailed tests
      event: { id: 'uuid-event-1', title: 'Test Event' } as Event,
      tickets: [
        { id: 'uuid-ticket-1', ticketCode: 'T1' },
        { id: 'uuid-ticket-2', ticketCode: 'T2' },
      ] as any[],
      payment: {} as any,
    };

    // 2. Act
    const dto = PurchaseMapper.toResponseDto(purchaseEntity);

    // 3. Assert
    expect(dto).toBeInstanceOf(ResponsePurchaseDto);
    expect(dto.id).toEqual(purchaseEntity.id);
    expect(dto.totalAmount).toEqual(purchaseEntity.totalAmount);
    expect(dto.status).toEqual(purchaseEntity.status);
    expect(dto.event).toBeDefined();
    expect(dto.tickets).toBeDefined();
    // Ensure extraneous values are excluded
    expect(dto).not.toHaveProperty('user');
  });
});

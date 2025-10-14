import { Purchase, PurchaseStatus } from './purchase.entity';
import { User } from '../../users/entities/user.entity';
import { Event } from '../../events/entities/event.entity';
import { Ticket } from '../../tickets/entities/ticket.entity';

describe('PurchaseEntity', () => {
  it('should create an instance of Purchase', () => {
    const purchase = new Purchase();
    expect(purchase).toBeDefined();
  });

  it('should assign properties correctly', () => {
    const purchase = new Purchase();
    const now = new Date();
    purchase.id = 'purchase-uuid';
    purchase.totalAmount = 250.5;
    purchase.status = PurchaseStatus.COMPLETED;
    purchase.purchaseDate = now;
    purchase.user = new User();
    purchase.event = new Event();
    purchase.tickets = [new Ticket()];

    expect(purchase.id).toBe('purchase-uuid');
    expect(purchase.totalAmount).toBe(250.5);
    expect(purchase.status).toBe(PurchaseStatus.COMPLETED);
    expect(purchase.user).toBeInstanceOf(User);
    expect(purchase.event).toBeInstanceOf(Event);
    expect(purchase.tickets).toBeInstanceOf(Array);
  });
});

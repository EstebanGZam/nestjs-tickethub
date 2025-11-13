import { Ticket } from './ticket.entity';
import { Purchase } from '../../purchases/entities/purchase.entity';
import { TicketType } from '../../events/entities/ticket-type.entity';
import { TicketStatus } from '../enums/ticket-status.enum';

describe('TicketEntity', () => {
  it('should create an instance of a Ticket', () => {
    const ticket = new Ticket();
    expect(ticket).toBeDefined();
  });

  it('should assign properties correctly', () => {
    const ticket = new Ticket();
    ticket.id = 'test-id';
    ticket.ticketCode = 'TESTCODE';
    ticket.qrCodeHash = 'QR_HASH_123';
    ticket.price = 150.75;
    ticket.status = TicketStatus.NOT_REDEEMED;
    ticket.seat = 'B2';
    ticket.purchase = new Purchase();
    ticket.ticketType = new TicketType();

    expect(ticket.id).toBe('test-id');
    expect(ticket.ticketCode).toBe('TESTCODE');
    expect(ticket.qrCodeHash).toBe('QR_HASH_123');
    expect(ticket.price).toBe(150.75);
    expect(ticket.status).toBe(TicketStatus.NOT_REDEEMED);
    expect(ticket.seat).toBe('B2');
    expect(ticket.purchase).toBeInstanceOf(Purchase);
    expect(ticket.ticketType).toBeInstanceOf(TicketType);
  });
});

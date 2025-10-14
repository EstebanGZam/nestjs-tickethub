import { Ticket } from './ticket.entity';
import { Purchase } from '../../purchases/entities/purchase.entity';
import { TicketType } from '../../events/entities/ticket-type.entity';

describe('TicketEntity', () => {
  it('should create an instance of a Ticket', () => {
    const ticket = new Ticket();
    expect(ticket).toBeDefined();
  });

  it('should assign properties correctly', () => {
    const ticket = new Ticket();
    ticket.id = 'test-id';
    ticket.ticketCode = 'TESTCODE';
    ticket.price = 150.75;
    ticket.isValidated = false;
    ticket.seat = 'B2';
    ticket.purchase = new Purchase();
    ticket.ticketType = new TicketType();

    expect(ticket.id).toBe('test-id');
    expect(ticket.ticketCode).toBe('TESTCODE');
    expect(ticket.price).toBe(150.75);
    expect(ticket.isValidated).toBe(false);
    expect(ticket.seat).toBe('B2');
    expect(ticket.purchase).toBeInstanceOf(Purchase);
    expect(ticket.ticketType).toBeInstanceOf(TicketType);
  });
});

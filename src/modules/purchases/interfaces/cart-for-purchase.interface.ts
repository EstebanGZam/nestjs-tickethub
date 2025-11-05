import { Event } from '../../events/entities/event.entity';
import { TicketType } from '../../events/entities/ticket-type.entity';

/**
 * Interface for cart data when creating a purchase
 */
export interface CartForPurchase {
  id: string;
  event: Event;
  items: Array<{
    ticketType: TicketType;
    quantity: number;
    unitPrice: number;
  }>;
}

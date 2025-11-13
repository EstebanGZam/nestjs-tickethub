import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Purchase } from '../../purchases/entities/purchase.entity';
import { TicketType } from '../../events/entities/ticket-type.entity';
import { TicketStatus } from '../enums/ticket-status.enum';

@Entity('tickets')
export class Ticket {
  /**
   * The unique identifier for the ticket.
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * A unique, human-readable code for the ticket.
   * Used for manual check-ins or references.
   */
  @Column({ type: 'varchar', length: 16, unique: true, name: 'ticket_code' })
  ticketCode: string;

  /**
   * A unique hash representing the QR code for secure validation.
   */
  @Column({ type: 'varchar', length: 255, unique: true, name: 'qr_code_hash' })
  qrCodeHash: string;

  /**
   * The price of the ticket at the time of purchase.
   */
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  /**
   * The current status of the ticket.
   */
  @Column({
    type: 'enum',
    enum: TicketStatus,
    default: TicketStatus.NOT_REDEEMED,
  })
  status: TicketStatus;

  /**
   * The assigned seat for the ticket or a general access description.
   * This field is mandatory.
   */
  @Column({ type: 'varchar', length: 50, nullable: false })
  seat: string;

  /**
   * The purchase that this ticket belongs to.
   * The user who owns the ticket can be found through this relationship.
   */
  @ManyToOne(() => Purchase, (purchase) => purchase.tickets, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'purchase_id' })
  purchase: Purchase;

  /**
   * The ticket type (e.g., VIP, General) this ticket is based on.
   */
  @ManyToOne(() => TicketType, (ticketType) => ticketType.tickets, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ticket_type_id' })
  ticketType: TicketType;
}

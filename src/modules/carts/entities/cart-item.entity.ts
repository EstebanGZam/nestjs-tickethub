import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Cart } from './cart.entity';
import { TicketType } from '../../events/entities/ticket-type.entity';

/**
 * Entity representing an item in a shopping cart.
 * Each item corresponds to a specific ticket type and quantity.
 */
@Entity('cart_items')
export class CartItem {
  /**
   * The unique identifier for the cart item.
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * The cart this item belongs to.
   */
  @ManyToOne(() => Cart, (cart) => cart.items, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'cart_id' })
  cart: Cart;

  /**
   * The ticket type for this cart item.
   */
  @ManyToOne(() => TicketType, { nullable: false, eager: true })
  @JoinColumn({ name: 'ticket_type_id' })
  ticketType: TicketType;

  /**
   * The quantity of tickets for this type.
   */
  @Column({ type: 'int' })
  quantity: number;

  /**
   * The unit price at the time the item was added to the cart.
   * This is a snapshot to handle price changes during cart lifetime.
   */
  @Column({ type: 'decimal', precision: 10, scale: 2, name: 'unit_price' })
  unitPrice: number;

  /**
   * Timestamp when the item was added to the cart.
   */
  @CreateDateColumn({ name: 'added_at' })
  addedAt: Date;

  /**
   * Timestamp when the item was last updated.
   */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

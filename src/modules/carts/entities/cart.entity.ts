import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Event } from '../../events/entities/event.entity';
import { CartItem } from './cart-item.entity';

/**
 * Entity representing a shopping cart for a specific event.
 * Each user can have one active cart per event.
 */
@Entity('carts')
@Unique(['user', 'event'])
export class Cart {
  /**
   * The unique identifier for the cart.
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * The user who owns this cart.
   */
  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  /**
   * The event this cart is associated with.
   */
  @ManyToOne(() => Event, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event: Event;

  /**
   * The items in this cart.
   */
  @OneToMany(() => CartItem, (cartItem) => cartItem.cart, {
    cascade: ['remove'],
    eager: true,
  })
  items: CartItem[];

  /**
   * Timestamp when the cart expires.
   */
  @Column({ type: 'timestamp', name: 'expires_at' })
  expiresAt: Date;

  /**
   * Timestamp when the cart was created.
   */
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  /**
   * Timestamp when the cart was last updated.
   */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

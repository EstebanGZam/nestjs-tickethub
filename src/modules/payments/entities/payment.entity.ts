import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Purchase } from '../../purchases/entities/purchase.entity';

/**
 * Enum for payment status.
 */
export enum PaymentStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  IN_PROCESS = 'in_process',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

/**
 * Entity representing a payment transaction.
 * Supports multiple payment providers (Stripe, Wompi, etc).
 */
@Entity('payments')
export class Payment {
  /**
   * The unique identifier for the payment.
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * The purchase associated with this payment.
   */
  @OneToOne(() => Purchase, (purchase) => purchase.payment, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'purchase_id' })
  purchase: Purchase;

  /**
   * Payment provider identifier (e.g., Stripe session ID, Wompi transaction ID).
   */
  @Column({ name: 'payment_provider_id', nullable: true })
  paymentProviderId: string;

  /**
   * Preference/Checkout ID from the payment provider.
   */
  @Column({ name: 'preference_id', nullable: true })
  preferenceId: string;

  /**
   * Merchant order ID from the payment provider.
   */
  @Column({ name: 'merchant_order_id', nullable: true })
  merchantOrderId: string;

  /**
   * Payment provider name (stripe, wompi, etc).
   */
  @Column({ name: 'payment_provider', nullable: true })
  paymentProvider: string;

  /**
   * Payment amount.
   */
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  /**
   * Payment status.
   */
  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  status: PaymentStatus;

  /**
   * Payment method used (e.g., credit_card, debit_card, card).
   */
  @Column({ name: 'payment_method', nullable: true })
  paymentMethod: string;

  /**
   * Payment type (e.g., Visa, Mastercard, checkout_session).
   */
  @Column({ name: 'payment_type', nullable: true })
  paymentType: string;

  /**
   * Additional status details from the payment provider.
   */
  @Column({ name: 'status_detail', nullable: true, type: 'text' })
  statusDetail: string;

  /**
   * Timestamp when the payment was created.
   */
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  /**
   * Timestamp when the payment was last updated.
   */
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

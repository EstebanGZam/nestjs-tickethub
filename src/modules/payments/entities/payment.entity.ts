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
 * Enum for payment status from MercadoPago.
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
 * Entity representing a payment transaction via MercadoPago.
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
   * MercadoPago payment ID.
   */
  @Column({ name: 'mp_payment_id', nullable: true })
  mpPaymentId: string;

  /**
   * MercadoPago preference ID.
   */
  @Column({ name: 'mp_preference_id', nullable: true })
  mpPreferenceId: string;

  /**
   * MercadoPago merchant order ID.
   */
  @Column({ name: 'mp_merchant_order_id', nullable: true })
  mpMerchantOrderId: string;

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
   * Payment method used (e.g., credit_card, debit_card).
   */
  @Column({ name: 'payment_method', nullable: true })
  paymentMethod: string;

  /**
   * Payment type (e.g., Visa, Mastercard).
   */
  @Column({ name: 'payment_type', nullable: true })
  paymentType: string;

  /**
   * Additional status details from MercadoPago.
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

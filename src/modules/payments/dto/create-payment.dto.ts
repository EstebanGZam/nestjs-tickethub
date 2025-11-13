import { PaymentStatus } from '../entities/payment.entity';

/**
 * DTO for creating a payment record.
 */
export class CreatePaymentDto {
  purchaseId: string;
  paymentProviderId: string;
  preferenceId?: string;
  merchantOrderId?: string;
  paymentProvider?: string;
  amount: number;
  status: PaymentStatus;
  paymentMethod?: string;
  paymentType?: string;
  statusDetail?: string;
}

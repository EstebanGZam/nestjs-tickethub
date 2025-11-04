import { PaymentStatus } from '../entities/payment.entity';

/**
 * DTO for creating a payment record.
 */
export class CreatePaymentDto {
  purchaseId: string;
  mpPaymentId: string;
  mpPreferenceId?: string;
  mpMerchantOrderId?: string;
  amount: number;
  status: PaymentStatus;
  paymentMethod?: string;
  paymentType?: string;
  statusDetail?: string;
}

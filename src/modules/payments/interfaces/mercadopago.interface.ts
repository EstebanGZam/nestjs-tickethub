/**
 * MercadoPago webhook and API response interfaces
 */

export interface MercadoPagoWebhookBody {
  data?: {
    id?: string;
  };
}

export interface MercadoPagoOrderInfo {
  payments?: Array<{
    id: number | string;
  }>;
}

export interface MercadoPagoPaymentInfo {
  id: number | string;
  status: string;
  status_detail?: string;
  transaction_amount: number;
  payment_method_id?: string;
  payment_type_id?: string;
  external_reference?: string;
  order?: {
    id?: number | string;
  };
  metadata?: {
    user_id?: string;
    preference_id?: string;
    cart_id?: string;
    event_id?: string;
    event_name?: string;
  };
}

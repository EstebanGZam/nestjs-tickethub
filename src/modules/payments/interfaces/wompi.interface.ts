/**
 * Wompi Payment API interfaces
 */

/**
 * Request to create a Wompi payment link
 */
export interface WompiPaymentLinkRequest {
  /** Payment link identifier */
  name: string;
  /** Details about the payment */
  description: string;
  /** Whether the link can only be used once */
  single_use: boolean;
  /** Amount in cents (e.g., 150000 = 1500.00 COP) */
  amount_in_cents?: number;
  /** Currency code (e.g., COP, USD) */
  currency?: string;
  /** URL to redirect after payment */
  redirect_url?: string;
  /** Expiration date in ISO format */
  expires_at?: string;
  /** Whether to collect shipping information */
  collect_shipping?: boolean;
  /** Customer legal ID or reference (used as reference in transactions) */
  customer_data?: {
    legal_id?: string;
    legal_id_type?: string;
  };
}

/**
 * Response from creating a Wompi payment link
 */
export interface WompiPaymentLinkResponse {
  /** Wompi payment link data */
  data: {
    /** Unique payment link ID */
    id: string;
    /** Timestamp when created */
    created_at: string;
    /** Amount in cents */
    amount_in_cents: number;
    /** Currency code */
    currency: string;
    /** Payment link name */
    name: string;
    /** Payment description */
    description: string;
    /** Whether single use */
    single_use: boolean;
    /** Shareable checkout URL */
    url?: string;
  };
}

/**
 * Wompi transaction response
 */
export interface WompiTransactionResponse {
  /** Transaction data */
  data: {
    /** Transaction ID */
    id: string;
    /** Transaction status: APPROVED, DECLINED, PENDING, VOIDED, ERROR */
    status: 'APPROVED' | 'DECLINED' | 'PENDING' | 'VOIDED' | 'ERROR';
    /** Amount in cents */
    amount_in_cents: number;
    /** Currency code */
    currency: string;
    /** Reference from your system */
    reference?: string;
    /** Payment method used */
    payment_method_type?: string;
    /** Payment method details */
    payment_method?: {
      type: string;
      extra?: Record<string, unknown>;
    };
    /** Customer email */
    customer_email?: string;
    /** Timestamp when created */
    created_at: string;
    /** Timestamp when finalized */
    finalized_at?: string;
    /** Payment link ID if applicable */
    payment_link_id?: string;
  };
}

/**
 * Wompi webhook event
 */
export interface WompiWebhookEvent {
  /** Event type */
  event: string;
  /** Event data */
  data: {
    /** Transaction data */
    transaction: WompiTransactionResponse['data'];
  };
  /** Timestamp of event */
  sent_at: number;
  /** Signature for validation */
  signature?: {
    /** Checksum to validate */
    checksum: string;
    /** Properties used in checksum */
    properties: string[];
  };
  /** Event environment */
  environment: 'production' | 'test';
}

/**
 * Wompi error response
 */
export interface WompiErrorResponse {
  error: {
    type: string;
    messages?: Record<string, string[]>;
    reason?: string;
  };
}

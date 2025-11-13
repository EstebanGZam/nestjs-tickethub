/**
 * Stripe Payment API interfaces
 * These are simplified interfaces for the Stripe types we use.
 * Full types are available from the 'stripe' package.
 */

/**
 * Stripe Checkout Session creation parameters
 */
export interface StripeCheckoutSessionParams {
  line_items: Array<{
    price_data: {
      currency: string;
      product_data: {
        name: string;
        description?: string;
      };
      unit_amount: number; // Amount in cents
    };
    quantity: number;
  }>;
  mode: 'payment';
  success_url: string;
  cancel_url: string;
  metadata?: Record<string, string>;
  customer_email?: string;
  expires_at?: number; // Unix timestamp
}

/**
 * Stripe webhook event
 */
export interface StripeWebhookEvent {
  id: string;
  object: 'event';
  type: string;
  data: {
    object: StripeCheckoutSession | StripePaymentIntent;
  };
  created: number;
}

/**
 * Stripe Checkout Session
 */
export interface StripeCheckoutSession {
  id: string;
  object: 'checkout.session';
  amount_total: number | null;
  currency: string | null;
  customer_email: string | null;
  metadata: Record<string, string>;
  payment_status: 'paid' | 'unpaid' | 'no_payment_required';
  status: 'open' | 'complete' | 'expired';
  url: string | null;
  payment_intent?: string;
}

/**
 * Stripe Payment Intent
 */
export interface StripePaymentIntent {
  id: string;
  object: 'payment_intent';
  amount: number;
  currency: string;
  status:
    | 'requires_payment_method'
    | 'requires_confirmation'
    | 'requires_action'
    | 'processing'
    | 'requires_capture'
    | 'canceled'
    | 'succeeded';
  metadata: Record<string, string>;
  payment_method?: string;
}

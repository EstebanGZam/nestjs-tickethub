import {
  Controller,
  Post,
  Body,
  Logger,
  HttpCode,
  HttpStatus,
  Headers,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from 'express';
import Stripe from 'stripe';
import { ConfigService } from '@nestjs/config';

import { PaymentsService } from './payments.service';
import { PurchasesService } from '../purchases/purchases.service';
import { CartsService } from '../carts/carts.service';
import { Cart } from '../carts/entities/cart.entity';
import { PaymentStatus } from './entities/payment.entity';
import { PurchaseStatus } from '../purchases/entities/purchase.entity';

@ApiTags('Webhooks')
@Controller('webhooks')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);
  private stripe: Stripe;

  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly purchasesService: PurchasesService,
    private readonly cartsService: CartsService,
    private readonly configService: ConfigService,
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is not configured');
    }
    this.stripe = new Stripe(secretKey, {
      apiVersion: '2025-10-29.clover',
      typescript: true,
    });
  }

  /**
   * Webhook endpoint for Stripe payment notifications.
   * Stripe sends POST requests to this endpoint when checkout session completes.
   */
  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Stripe webhook for payment notifications',
    description:
      'This endpoint receives payment notifications from Stripe and processes them.',
  })
  @ApiResponse({
    status: 200,
    description: 'Notification processed successfully',
  })
  async handleStripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    this.logger.log('Stripe webhook received');

    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );

    if (!webhookSecret) {
      this.logger.warn(
        'STRIPE_WEBHOOK_SECRET not configured - skipping signature verification',
      );
    }

    let event: Stripe.Event;

    try {
      // Verify webhook signature (if secret is configured)
      if (webhookSecret && signature && req.rawBody) {
        event = this.stripe.webhooks.constructEvent(
          req.rawBody,
          signature,
          webhookSecret,
        );
        this.logger.log(`✓ Webhook signature verified`);
      } else {
        // For testing without signature verification
        event = req.body as Stripe.Event;
        this.logger.warn('⚠️  Webhook signature not verified');
      }

      this.logger.log(`Event type: ${event.type}`);
      this.logger.debug(`Event data: ${JSON.stringify(event.data, null, 2)}`);

      // Handle checkout.session.completed event
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        return this.processCheckoutSession(session);
      }

      // Ignore other event types
      this.logger.log(`Ignoring event type: ${event.type}`);
      return {
        status: 'ignored',
        reason: 'not a checkout.session.completed event',
      };
    } catch (error) {
      const err = error as Error;
      this.logger.error(
        `Webhook signature verification failed: ${err.message}`,
      );
      return { status: 'error', message: 'Invalid signature' };
    }
  }

  /**
   * Process Stripe Checkout Session completion
   */
  private async processCheckoutSession(session: Stripe.Checkout.Session) {
    try {
      const sessionId = session.id;

      // Check if we already processed this session (idempotency)
      const existingPayment =
        await this.paymentsService.findByPaymentProviderId(sessionId);

      if (existingPayment) {
        this.logger.log(
          `Session ${sessionId} already processed. Status: ${existingPayment.status}`,
        );
        return { status: 'already_processed' };
      }

      this.logger.log(
        `Processing checkout session: ${sessionId} - Status: ${session.payment_status}`,
      );

      // Extract cart ID from session metadata
      const cartId = session.metadata?.cart_id;
      const userId = session.metadata?.user_id;

      if (!cartId || !userId) {
        this.logger.error('Missing cart_id or user_id in session metadata');
        return {
          status: 'error',
          reason: 'missing cart_id or user_id in metadata',
        };
      }

      this.logger.log(`Cart ID: ${cartId}, User ID: ${userId}`);

      // Map Stripe payment status to our PaymentStatus
      const paymentStatus = this.mapStripePaymentStatus(session.payment_status);
      const purchaseStatus = this.mapStripeToPurchaseStatus(
        session.payment_status,
      );

      // Only process paid sessions
      if (paymentStatus === PaymentStatus.APPROVED) {
        // Get cart with full relations
        const cart = await this.cartsService.getCartForCheckout(cartId, userId);

        // Create purchase
        const purchase = await this.purchasesService.createFromCart(
          cart,
          cart.user,
          purchaseStatus,
        );

        // Create payment record
        await this.paymentsService.createPaymentRecord({
          purchaseId: purchase.id,
          paymentProviderId: sessionId,
          preferenceId: sessionId, // Use session ID as preference ID
          merchantOrderId: session.payment_intent as string | undefined,
          paymentProvider: 'stripe',
          amount: (session.amount_total || 0) / 100, // Convert cents to currency
          status: paymentStatus,
          paymentMethod: session.payment_method_types?.[0] || undefined,
          paymentType: 'checkout_session',
          statusDetail: session.payment_status,
        });

        // Delete cart after successful purchase
        await this.cartsService.deleteCartAfterCheckout(cart);

        this.logger.log(
          `✓ Payment approved and purchase created: ${purchase.id}`,
        );

        return {
          status: 'success',
          purchaseId: purchase.id,
          paymentStatus: paymentStatus,
        };
      } else {
        this.logger.log(
          `Session ${sessionId} not paid. Status: ${paymentStatus}`,
        );
        return {
          status: 'processed',
          paymentStatus: paymentStatus,
          message: 'Payment not completed',
        };
      }
    } catch (error) {
      const err = error as Error;
      this.logger.error(`Error processing webhook: ${err.message}`, err.stack);

      // Always return 200 to prevent Stripe from retrying
      return {
        status: 'error',
        message: err.message,
      };
    }
  }

  /**
   * Maps Stripe payment status to our PaymentStatus enum.
   */
  private mapStripePaymentStatus(
    stripeStatus: 'paid' | 'unpaid' | 'no_payment_required' | null,
  ): PaymentStatus {
    const statusMap: Record<string, PaymentStatus> = {
      paid: PaymentStatus.APPROVED,
      unpaid: PaymentStatus.PENDING,
      no_payment_required: PaymentStatus.APPROVED,
    };

    return statusMap[stripeStatus || 'unpaid'] || PaymentStatus.PENDING;
  }

  /**
   * Maps Stripe payment status to our PurchaseStatus enum.
   */
  private mapStripeToPurchaseStatus(
    stripeStatus: 'paid' | 'unpaid' | 'no_payment_required' | null,
  ): PurchaseStatus {
    const statusMap: Record<string, PurchaseStatus> = {
      paid: PurchaseStatus.COMPLETED,
      unpaid: PurchaseStatus.PENDING,
      no_payment_required: PurchaseStatus.COMPLETED,
    };

    return statusMap[stripeStatus || 'unpaid'] || PurchaseStatus.PENDING;
  }
}

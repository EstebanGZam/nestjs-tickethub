import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Stripe from 'stripe';

import { Payment, PaymentStatus } from './entities/payment.entity';
import { Cart } from '../carts/entities/cart.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ResponsePreferenceDto } from './dto/response-preference.dto';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private stripe: Stripe;

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    private readonly configService: ConfigService,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');

    if (!secretKey) {
      this.logger.error('STRIPE_SECRET_KEY is not configured');
      throw new Error('Stripe secret key is not configured');
    }

    // Initialize Stripe client
    this.stripe = new Stripe(secretKey, {
      apiVersion: '2025-10-29.clover', // Use latest stable API version
      typescript: true,
    });

    const isTestMode = secretKey.startsWith('sk_test_');
    this.logger.log(
      `Stripe initialized in ${isTestMode ? 'TEST' : 'LIVE'} mode`,
    );
  }

  /**
   * Creates a Stripe Checkout Session from a cart.
   * @param cart - The cart to create the checkout session from.
   * @returns The checkout session details with checkout URL.
   */
  async createPreference(cart: Cart): Promise<ResponsePreferenceDto> {
    // Get frontend URL for redirect
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    if (!frontendUrl) {
      this.logger.error('FRONTEND_URL is not configured in .env file');
      throw new BadRequestException(
        'Payment system misconfigured: FRONTEND_URL is missing. Please contact support.',
      );
    }

    // Map cart items to Stripe line items
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
      cart.items.map((item) => ({
        price_data: {
          currency: 'cop', // Stripe uses lowercase currency codes
          product_data: {
            name: `${cart.event.title} - ${item.ticketType.name}`,
            description: item.ticketType.description || 'Event ticket',
          },
          // Stripe requires amount in smallest currency unit (cents for COP)
          // unitPrice is stored in COP (e.g., 1500), so multiply by 100
          unit_amount: Math.round(Number(item.unitPrice) * 100),
        },
        quantity: item.quantity,
      }));

    this.logger.log('=== Creating Stripe Checkout Session ===');
    this.logger.log(`Cart ID: ${cart.id}`);
    this.logger.log(`Event: ${cart.event.title}`);
    this.logger.log(`Items: ${cart.items.length}`);
    this.logger.log(`User Email: ${cart.user.email}`);

    // Log line items for debugging
    lineItems.forEach((item, index) => {
      const productName = item.price_data?.product_data?.name || 'Unknown';
      const unitAmount = item.price_data?.unit_amount || 0;
      const quantity = item.quantity || 0;
      const totalAmount = (unitAmount * quantity) / 100;

      this.logger.log(
        `Item ${index + 1}: ${productName} - ` +
          `${quantity}x COP ${unitAmount / 100} = COP ${totalAmount}`,
      );
    });

    try {
      // Create Stripe Checkout Session
      const session = await this.stripe.checkout.sessions.create({
        line_items: lineItems,
        mode: 'payment',
        success_url: `${frontendUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${frontendUrl}/payment/cancel`,
        customer_email: cart.user.email,
        metadata: {
          cart_id: cart.id,
          user_id: cart.user.id,
          event_id: cart.event.id,
          event_name: cart.event.title,
        },
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30 minutes from now
      });

      this.logger.log(`✓ Checkout session created: ${session.id}`);
      this.logger.log(`✓ Checkout URL: ${session.url}`);

      return {
        paymentLinkId: session.id,
        checkoutUrl: session.url || '',
        cartId: cart.id,
        provider: 'stripe',
      };
    } catch (error) {
      const err = error as Stripe.errors.StripeError;
      this.logger.error(`✗ Failed to create Stripe checkout session`);
      this.logger.error(`Error: ${err.message}`);
      this.logger.error(`Type: ${err.type}`);

      throw new BadRequestException(
        `Payment initialization failed: ${err.message}`,
      );
    }
  }

  /**
   * Gets Stripe Checkout Session information.
   * @param sessionId - The Stripe Checkout Session ID.
   * @returns The checkout session information.
   */
  async getCheckoutSession(
    sessionId: string,
  ): Promise<Stripe.Checkout.Session> {
    try {
      const session = await this.stripe.checkout.sessions.retrieve(sessionId);
      return session;
    } catch (error) {
      const err = error as Stripe.errors.StripeError;
      this.logger.error(
        `Error fetching checkout session ${sessionId}: ${err.message}`,
      );
      throw new NotFoundException(
        `Checkout session ${sessionId} not found in Stripe`,
      );
    }
  }

  /**
   * Gets Stripe Payment Intent information.
   * @param paymentIntentId - The Stripe Payment Intent ID.
   * @returns The payment intent information.
   */
  async getPaymentIntent(
    paymentIntentId: string,
  ): Promise<Stripe.PaymentIntent> {
    try {
      const paymentIntent =
        await this.stripe.paymentIntents.retrieve(paymentIntentId);
      return paymentIntent;
    } catch (error) {
      const err = error as Stripe.errors.StripeError;
      this.logger.error(
        `Error fetching payment intent ${paymentIntentId}: ${err.message}`,
      );
      throw new NotFoundException(
        `Payment intent ${paymentIntentId} not found in Stripe`,
      );
    }
  }

  /**
   * Creates a payment record in the database.
   * @param dto - The payment data.
   * @returns The created payment.
   */
  async createPaymentRecord(dto: CreatePaymentDto): Promise<Payment> {
    // Check if payment already exists (idempotency)
    if (dto.paymentProviderId) {
      const existingPayment = await this.paymentRepo.findOne({
        where: { paymentProviderId: dto.paymentProviderId },
      });

      if (existingPayment) {
        this.logger.warn(
          `Payment ${dto.paymentProviderId} already processed. Skipping.`,
        );
        return existingPayment;
      }
    }

    const payment = this.paymentRepo.create({
      purchase: { id: dto.purchaseId },
      paymentProviderId: dto.paymentProviderId,
      preferenceId: dto.preferenceId,
      merchantOrderId: dto.merchantOrderId,
      paymentProvider: dto.paymentProvider,
      amount: dto.amount,
      status: dto.status,
      paymentMethod: dto.paymentMethod,
      paymentType: dto.paymentType,
      statusDetail: dto.statusDetail,
    });

    const savedPayment = await this.paymentRepo.save(payment);
    this.logger.log(`Payment record created: ${savedPayment.id}`);
    return savedPayment;
  }

  /**
   * Updates a payment status.
   * @param paymentProviderId - The payment provider ID (e.g., Stripe session ID).
   * @param status - The new status.
   * @returns The updated payment.
   */
  async updatePaymentStatus(
    paymentProviderId: string,
    status: PaymentStatus,
  ): Promise<Payment> {
    const payment = await this.paymentRepo.findOne({
      where: { paymentProviderId },
      relations: ['purchase'],
    });

    if (!payment) {
      throw new NotFoundException(`Payment ${paymentProviderId} not found`);
    }

    payment.status = status;
    const updatedPayment = await this.paymentRepo.save(payment);
    this.logger.log(
      `Payment ${paymentProviderId} updated to status: ${status}`,
    );
    return updatedPayment;
  }

  /**
   * Finds a payment by payment provider ID.
   * @param paymentProviderId - The payment provider ID (e.g., Stripe session ID).
   * @returns The payment if found.
   */
  async findByPaymentProviderId(
    paymentProviderId: string,
  ): Promise<Payment | null> {
    return this.paymentRepo.findOne({
      where: { paymentProviderId },
      relations: ['purchase'],
    });
  }
}

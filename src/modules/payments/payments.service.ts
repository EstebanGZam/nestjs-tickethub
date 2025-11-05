import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  MercadoPagoConfig,
  Preference,
  Payment as MPPayment,
} from 'mercadopago';

import { Payment, PaymentStatus } from './entities/payment.entity';
import { Cart } from '../carts/entities/cart.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ResponsePreferenceDto } from './dto/response-preference.dto';
import type {
  MercadoPagoOrderInfo,
  MercadoPagoPaymentInfo,
} from './interfaces/mercadopago.interface';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private client: MercadoPagoConfig;
  private preferenceClient: Preference;
  private paymentClient: MPPayment;

  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    private readonly configService: ConfigService,
  ) {
    const accessToken = this.configService.get<string>('MP_ACCESS_TOKEN');

    if (!accessToken) {
      this.logger.error('MP_ACCESS_TOKEN is not configured');
      throw new Error('MercadoPago access token is not configured');
    }

    // Initialize MercadoPago client
    this.client = new MercadoPagoConfig({
      accessToken,
      options: {
        timeout: 5000,
      },
    });

    this.preferenceClient = new Preference(this.client);
    this.paymentClient = new MPPayment(this.client);
  }

  /**
   * Creates a MercadoPago payment preference from a cart.
   * @param cart - The cart to create the preference from.
   * @param userId - The ID of the user making the purchase.
   * @returns The preference details with checkout URLs.
   */
  async createPreference(
    cart: Cart,
    userId: string,
  ): Promise<ResponsePreferenceDto> {
    // Map cart items to MercadoPago items format
    const items = cart.items.map((item) => ({
      id: item.ticketType.id,
      title: `${cart.event.title} - ${item.ticketType.name}`,
      description: item.ticketType.description || 'Ticket para evento',
      category_id: 'tickets',
      quantity: item.quantity,
      unit_price: Number(item.unitPrice),
      currency_id: this.configService.get<string>('MP_CURRENCY_ID', 'COP'),
    }));

    // Calculate total amount (for validation purposes if needed)
    // const totalAmount = cart.items.reduce(
    //   (sum, item) => sum + item.quantity * Number(item.unitPrice),
    //   0,
    // );

    // Get URLs from environment
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    const backendUrl = this.configService.get<string>('BACKEND_URL');

    // Validate required URLs
    if (!frontendUrl) {
      this.logger.error('FRONTEND_URL is not configured in .env file');
      throw new BadRequestException(
        'Payment system misconfigured: FRONTEND_URL is missing. Please contact support.',
      );
    }

    if (!backendUrl) {
      this.logger.error('BACKEND_URL is not configured in .env file');
      throw new BadRequestException(
        'Payment system misconfigured: BACKEND_URL is missing. Please contact support.',
      );
    }

    this.logger.debug(`Using FRONTEND_URL: ${frontendUrl}`);
    this.logger.debug(`Using BACKEND_URL: ${backendUrl}`);

    const backUrls = {
      success: `${frontendUrl}/payment/success`,
      failure: `${frontendUrl}/payment/failure`,
      pending: `${frontendUrl}/payment/pending`,
    };

    // Check if we're in test mode (always use test payer in development)
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    const accessToken = this.configService.get<string>('MP_ACCESS_TOKEN', '');
    const isTestMode = nodeEnv !== 'production';

    // In test mode, use generic payer info to avoid mixing test and real data
    // In production, use actual user data
    const payerInfo = isTestMode
      ? {
          email: 'TESTUSER7720087096350258300@testuser.com',
          name: 'TESTUSER7720087096350258300',
          surname: 'TESTUSER7720087096350258300',
        }
      : {
          email: cart.user.email,
          name: cart.user.firstName,
          surname: cart.user.lastName,
        };

    this.logger.debug(
      `Using ${isTestMode ? 'TEST' : 'PRODUCTION'} mode for payment preference`,
    );

    // Prepare preference data
    const preferenceData = {
      items,
      back_urls: backUrls,
      auto_return: 'approved' as const,
      notification_url: `${backendUrl}/api/webhooks/mercadopago`,
      external_reference: cart.id,
      payer: payerInfo,
      metadata: {
        cart_id: cart.id,
        user_id: userId,
        event_id: cart.event.id,
        event_name: cart.event.title,
      },
      statement_descriptor: 'TICKETHUB',
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
    };

    this.logger.log('Creating MercadoPago preference with data:');
    this.logger.log(`- Items: ${items.length}`);
    this.logger.log(`- Payer email: ${payerInfo.email}`);
    this.logger.log(`- Payer name: ${payerInfo.name}`);
    this.logger.log(`- Cart ID: ${cart.id}`);
    this.logger.log(
      `- Access Token prefix: ${accessToken.substring(0, 15)}...`,
    );

    try {
      const response = await this.preferenceClient.create({
        body: preferenceData,
      });

      this.logger.log(`Preference created successfully: ${response.id}`);
      this.logger.log(`- Init Point: ${response.init_point}`);
      this.logger.log(`- Sandbox Init Point: ${response.sandbox_init_point}`);

      this.logger.log(`Preference created: ${response.id} for cart ${cart.id}`);

      return {
        preferenceId: response.id || '',
        initPoint: response.init_point || '',
        sandboxInitPoint: response.sandbox_init_point || '',
        cartId: cart.id,
      };
    } catch (error) {
      // Log clean error message
      const err = error as Error & { cause?: unknown; response?: unknown };
      const errorMessage = err.message || 'Unknown error';
      this.logger.error(
        `Failed to create MercadoPago preference for cart ${cart.id}: ${errorMessage}`,
      );

      // Only log full error details in debug mode if needed
      if (err.cause || err.response) {
        this.logger.debug('Full error details:', JSON.stringify(err, null, 2));
      }

      throw new BadRequestException(
        `Payment initialization failed: ${errorMessage}`,
      );
    }
  }

  /**
   * Gets payment information from MercadoPago.
   * @param paymentId - The MercadoPago payment ID.
   * @returns The payment information.
   */
  async getPaymentInfo(paymentId: string): Promise<MercadoPagoPaymentInfo> {
    try {
      const payment = await this.paymentClient.get({ id: paymentId });
      return payment as MercadoPagoPaymentInfo;
    } catch (error) {
      this.logger.error(`Error fetching payment ${paymentId}:`, error);
      throw new NotFoundException(
        `Payment ${paymentId} not found in MercadoPago`,
      );
    }
  }

  /**
   * Gets merchant order information from MercadoPago.
   * @param orderId - The MercadoPago merchant order ID.
   * @returns The merchant order information.
   */
  async getMerchantOrderInfo(orderId: string): Promise<MercadoPagoOrderInfo> {
    try {
      // MercadoPago SDK doesn't have a direct MerchantOrder client yet
      // We need to make a manual HTTP request
      const response = await fetch(
        `https://api.mercadopago.com/merchant_orders/${orderId}`,
        {
          headers: {
            Authorization: `Bearer ${this.configService.get<string>('MP_ACCESS_TOKEN')}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const order = (await response.json()) as MercadoPagoOrderInfo;
      return order;
    } catch (error) {
      this.logger.error(`Error fetching merchant order ${orderId}:`, error);
      throw new NotFoundException(
        `Merchant order ${orderId} not found in MercadoPago`,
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
    if (dto.mpPaymentId) {
      const existingPayment = await this.paymentRepo.findOne({
        where: { mpPaymentId: dto.mpPaymentId },
      });

      if (existingPayment) {
        this.logger.warn(
          `Payment ${dto.mpPaymentId} already processed. Skipping.`,
        );
        return existingPayment;
      }
    }

    const payment = this.paymentRepo.create({
      purchase: { id: dto.purchaseId },
      mpPaymentId: dto.mpPaymentId,
      mpPreferenceId: dto.mpPreferenceId,
      mpMerchantOrderId: dto.mpMerchantOrderId,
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
   * @param mpPaymentId - The MercadoPago payment ID.
   * @param status - The new status.
   * @returns The updated payment.
   */
  async updatePaymentStatus(
    mpPaymentId: string,
    status: PaymentStatus,
  ): Promise<Payment> {
    const payment = await this.paymentRepo.findOne({
      where: { mpPaymentId },
      relations: ['purchase'],
    });

    if (!payment) {
      throw new NotFoundException(`Payment ${mpPaymentId} not found`);
    }

    payment.status = status;
    const updatedPayment = await this.paymentRepo.save(payment);
    this.logger.log(`Payment ${mpPaymentId} updated to status: ${status}`);
    return updatedPayment;
  }

  /**
   * Finds a payment by MercadoPago payment ID.
   * @param mpPaymentId - The MercadoPago payment ID.
   * @returns The payment if found.
   */
  async findByMpPaymentId(mpPaymentId: string): Promise<Payment | null> {
    return this.paymentRepo.findOne({
      where: { mpPaymentId },
      relations: ['purchase'],
    });
  }
}

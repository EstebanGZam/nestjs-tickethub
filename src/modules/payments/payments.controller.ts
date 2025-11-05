import {
  Controller,
  Post,
  Body,
  Query,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { PaymentsService } from './payments.service';
import { PurchasesService } from '../purchases/purchases.service';
import { CartsService } from '../carts/carts.service';
import { PaymentStatus } from './entities/payment.entity';
import { PurchaseStatus } from '../purchases/entities/purchase.entity';
import type {
  MercadoPagoWebhookBody,
  MercadoPagoOrderInfo,
  MercadoPagoPaymentInfo,
} from './interfaces/mercadopago.interface';

@ApiTags('Webhooks')
@Controller('webhooks')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly purchasesService: PurchasesService,
    private readonly cartsService: CartsService,
  ) {}

  /**
   * Webhook endpoint for MercadoPago payment notifications.
   * MercadoPago sends POST requests to this endpoint when payment status changes.
   */
  @Post('mercadopago')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'MercadoPago webhook for payment notifications',
    description:
      'This endpoint receives payment notifications from MercadoPago and processes them.',
  })
  @ApiResponse({
    status: 200,
    description: 'Notification processed successfully',
  })
  async handleMercadoPagoWebhook(
    @Body() body: MercadoPagoWebhookBody,
    @Query('id') id: string,
    @Query('topic') topic: string,
    @Query('type') type: string,
  ) {
    this.logger.log(
      `Webhook received - Topic: ${topic}, Type: ${type}, ID: ${id}`,
    );
    this.logger.debug(`Webhook body: ${JSON.stringify(body)}`);

    // MercadoPago can send different types of notifications
    const notificationType = topic || type;

    // Handle merchant_order notifications (extract payment from order)
    if (notificationType === 'merchant_order') {
      this.logger.log(`Processing merchant_order notification: ${id}`);

      try {
        // Fetch merchant order details
        const orderInfo: MercadoPagoOrderInfo =
          await this.paymentsService.getMerchantOrderInfo(id);

        this.logger.log(
          `Merchant order fetched: ${orderInfo.payments?.length || 0} payments found`,
        );

        // Get the first payment from the order
        if (!orderInfo.payments || orderInfo.payments.length === 0) {
          this.logger.warn('No payments found in merchant order');
          return { status: 'no_payments', message: 'No payments in order' };
        }

        const paymentId = orderInfo.payments[0].id;
        this.logger.log(
          `Extracted payment ID from merchant_order: ${paymentId}`,
        );

        // Now process as payment
        return this.processPayment(String(paymentId));
      } catch (error) {
        const err = error as Error;
        this.logger.error(`Error processing merchant_order: ${err.message}`);
        return { status: 'error', message: err.message };
      }
    }

    if (notificationType !== 'payment') {
      this.logger.log(`Ignoring notification of type: ${notificationType}`);
      return { status: 'ignored', reason: 'not a payment notification' };
    }

    // Extract payment ID from query or body
    const paymentId = id || body?.data?.id;

    if (!paymentId) {
      this.logger.error('No payment ID found in webhook');
      return { status: 'error', reason: 'missing payment id' };
    }

    return this.processPayment(paymentId);
  }

  /**
   * Process payment notification
   */
  private async processPayment(paymentId: string) {
    try {
      // Check if we already processed this payment (idempotency)
      const existingPayment =
        await this.paymentsService.findByMpPaymentId(paymentId);

      if (existingPayment) {
        this.logger.log(
          `Payment ${paymentId} already processed. Status: ${existingPayment.status}`,
        );
        return { status: 'already_processed' };
      }

      // Fetch payment details from MercadoPago
      const paymentInfo: MercadoPagoPaymentInfo =
        await this.paymentsService.getPaymentInfo(paymentId);

      this.logger.log(
        `Payment info fetched: Status=${paymentInfo.status}, Amount=${paymentInfo.transaction_amount}`,
      );

      // Extract metadata
      const cartId = paymentInfo.external_reference;
      const metadata = paymentInfo.metadata || {};
      const userId = metadata.user_id;

      if (!cartId || !userId) {
        this.logger.error('Missing cart_id or user_id in payment metadata');
        return {
          status: 'error',
          reason: 'missing cart_id or user_id in metadata',
        };
      }

      // Map MercadoPago status to our PaymentStatus
      const paymentStatus = this.mapMercadoPagoStatus(paymentInfo.status);
      const purchaseStatus = this.mapToPurchaseStatus(paymentInfo.status);

      // Only process approved payments immediately
      if (paymentStatus === PaymentStatus.APPROVED) {
        // Get cart
        const cart = await this.cartsService.getCartForCheckout(cartId, userId);

        // Create purchase
        const user = cart.user;
        const purchase = await this.purchasesService.createFromCart(
          cart,
          user,
          purchaseStatus,
        );

        // Create payment record
        await this.paymentsService.createPaymentRecord({
          purchaseId: purchase.id,
          mpPaymentId: paymentInfo.id.toString(),
          mpPreferenceId: metadata.preference_id || undefined,
          mpMerchantOrderId: paymentInfo.order?.id?.toString() || undefined,
          amount: Number(paymentInfo.transaction_amount),
          status: paymentStatus,
          paymentMethod: paymentInfo.payment_method_id || undefined,
          paymentType: paymentInfo.payment_type_id || undefined,
          statusDetail: paymentInfo.status_detail || undefined,
        });

        // Delete cart after successful purchase
        await this.cartsService.deleteCartAfterCheckout(cart);

        this.logger.log(
          `Payment approved and purchase created: ${purchase.id}`,
        );

        return {
          status: 'success',
          purchaseId: purchase.id,
          paymentStatus: paymentStatus,
        };
      } else {
        // For non-approved payments, we might want to create a pending/failed purchase
        this.logger.log(
          `Payment ${paymentId} not approved. Status: ${paymentStatus}`,
        );

        return {
          status: 'processed',
          paymentStatus: paymentStatus,
          message: 'Payment not approved',
        };
      }
    } catch (error) {
      const err = error as Error;
      this.logger.error(`Error processing webhook: ${err.message}`, err.stack);

      // Always return 200 to prevent MercadoPago from retrying
      return {
        status: 'error',
        message: err.message,
      };
    }
  }

  /**
   * Maps MercadoPago payment status to our PaymentStatus enum.
   */
  private mapMercadoPagoStatus(mpStatus: string): PaymentStatus {
    const statusMap: Record<string, PaymentStatus> = {
      approved: PaymentStatus.APPROVED,
      pending: PaymentStatus.PENDING,
      in_process: PaymentStatus.IN_PROCESS,
      rejected: PaymentStatus.REJECTED,
      cancelled: PaymentStatus.CANCELLED,
      refunded: PaymentStatus.REFUNDED,
    };

    return statusMap[mpStatus] || PaymentStatus.PENDING;
  }

  /**
   * Maps MercadoPago payment status to our PurchaseStatus enum.
   */
  private mapToPurchaseStatus(mpStatus: string): PurchaseStatus {
    const statusMap: Record<string, PurchaseStatus> = {
      approved: PurchaseStatus.COMPLETED,
      pending: PurchaseStatus.PENDING,
      in_process: PurchaseStatus.PENDING,
      rejected: PurchaseStatus.FAILED,
      cancelled: PurchaseStatus.CANCELLED,
      refunded: PurchaseStatus.CANCELLED,
    };

    return statusMap[mpStatus] || PurchaseStatus.PENDING;
  }
}

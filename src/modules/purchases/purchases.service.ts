import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as crypto from 'crypto';

import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { Purchase, PurchaseStatus } from './entities/purchase.entity';
import { Ticket } from '../tickets/entities/ticket.entity';
import { Event } from '../events/entities/event.entity';
import { TicketType } from '../events/entities/ticket-type.entity';
import { User } from '../users/entities/user.entity';
import { EventStatus } from '../events/enums/event-status.enum';
import { PurchaseMapper } from './mappers/purchase.mapper';
import { ResponsePurchaseDto } from './dto/response-purchase.dto';
import type { CartForPurchase } from './interfaces/cart-for-purchase.interface';

@Injectable()
export class PurchasesService {
  constructor(
    @InjectRepository(Purchase)
    private readonly purchaseRepo: Repository<Purchase>,
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
    @InjectRepository(TicketType)
    private readonly ticketTypeRepo: Repository<TicketType>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Creates a purchase and generates the corresponding tickets within a database transaction.
   * @param createPurchaseDto - The data needed to create the purchase.
   * @param user - The user making the purchase.
   * @returns The newly created purchase with its tickets.
   */
  async create(
    createPurchaseDto: CreatePurchaseDto,
    user: User,
  ): Promise<ResponsePurchaseDto> {
    const { eventId, ticketTypeId, quantity } = createPurchaseDto;
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const event = await queryRunner.manager.findOneBy(Event, { id: eventId });
      if (!event) {
        throw new NotFoundException(`Event with ID ${eventId} not found.`);
      }

      // Validate event status - only ACTIVE and IN_PROGRESS events can be purchased
      if (
        event.status !== EventStatus.ACTIVE &&
        event.status !== EventStatus.IN_PROGRESS
      ) {
        throw new BadRequestException(
          `Event is not available for purchase. Current status: ${event.status}. ` +
            `Only ACTIVE and IN_PROGRESS events can be purchased.`,
        );
      }

      const ticketType = await queryRunner.manager.findOne(TicketType, {
        where: { id: ticketTypeId, event: { id: eventId } },
      });
      if (!ticketType) {
        throw new NotFoundException(
          `TicketType with ID ${ticketTypeId} for the specified event not found.`,
        );
      }

      if (ticketType.quantity < quantity) {
        throw new BadRequestException(
          `Not enough tickets available. Only ${ticketType.quantity} left.`,
        );
      }

      ticketType.quantity -= quantity;
      await queryRunner.manager.save(ticketType);

      const totalAmount = ticketType.price * quantity;
      const purchase = queryRunner.manager.create(Purchase, {
        user,
        event,
        totalAmount,
        status: PurchaseStatus.COMPLETED,
      });
      const savedPurchase = await queryRunner.manager.save(purchase);

      const ticketsToCreate: Ticket[] = [];
      for (let i = 0; i < quantity; i++) {
        const ticket = queryRunner.manager.create(Ticket, {
          purchase: savedPurchase,
          ticketType,
          price: ticketType.price,
          ticketCode: this.generateTicketCode(),
          qrCodeHash: this.generateQrCodeHash(),
          seat: 'General Access',
        });
        ticketsToCreate.push(ticket);
      }
      await queryRunner.manager.save(ticketsToCreate);

      await queryRunner.commitTransaction();
      savedPurchase.tickets = ticketsToCreate;
      return PurchaseMapper.toResponseDto(savedPurchase);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Finds all purchases made by a specific user.
   * @param userId - The ID of the user whose purchases are to be retrieved.
   * @returns A list of the user's purchases with their tickets.
   */
  async findUserPurchases(userId: string): Promise<ResponsePurchaseDto[]> {
    const purchases = await this.purchaseRepo.find({
      where: { user: { id: userId } },
      relations: ['event', 'tickets', 'tickets.ticketType'],
      order: { purchaseDate: 'DESC' },
    });

    if (!purchases) {
      return [];
    }

    return purchases.map((purchase) => PurchaseMapper.toResponseDto(purchase));
  }

  /**
   * Finds a specific purchase by ID for a given user.
   * @param purchaseId - The ID of the purchase to retrieve.
   * @param userId - The ID of the user who owns the purchase.
   * @returns The purchase with its tickets.
   * @throws NotFoundException if the purchase doesn't exist or doesn't belong to the user.
   */
  async findOne(
    purchaseId: string,
    userId: string,
  ): Promise<ResponsePurchaseDto> {
    const purchase = await this.purchaseRepo.findOne({
      where: { id: purchaseId, user: { id: userId } },
      relations: [
        'event',
        'event.category',
        'event.venue',
        'tickets',
        'tickets.ticketType',
      ],
    });

    if (!purchase) {
      throw new NotFoundException(
        `Purchase with ID ${purchaseId} not found or you don't have permission to view it.`,
      );
    }

    return PurchaseMapper.toResponseDto(purchase);
  }

  /**
   * Generates a random 8-character uppercase hex string for a ticket
   */
  private generateTicketCode(): string {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }

  /**
   * Generates a secure SHA-256 hash from a UUID for the QR code.
   */
  private generateQrCodeHash(): string {
    return crypto
      .createHash('sha256')
      .update(crypto.randomUUID())
      .digest('hex');
  }

  /**
   * Creates a purchase from a shopping cart.
   * @param cart - The cart containing items to purchase.
   * @param user - The user making the purchase.
   * @param status - Optional purchase status (defaults to COMPLETED).
   * @returns The newly created purchase with its tickets.
   */
  async createFromCart(
    cart: CartForPurchase,
    user: User,
    status: PurchaseStatus = PurchaseStatus.COMPLETED,
  ): Promise<ResponsePurchaseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Validate event exists and is available
      const event = await queryRunner.manager.findOneBy(Event, {
        id: cart.event.id,
      });
      if (!event) {
        throw new NotFoundException(
          `Event with ID ${cart.event.id} not found.`,
        );
      }

      if (
        event.status !== EventStatus.ACTIVE &&
        event.status !== EventStatus.IN_PROGRESS
      ) {
        throw new BadRequestException(
          `Event is not available for purchase. Current status: ${event.status}. Only ACTIVE and IN_PROGRESS events can be purchased.`,
        );
      }

      // Validate inventory for all items and calculate total
      let totalAmount = 0;
      const itemsToProcess: Array<{
        ticketType: TicketType;
        quantity: number;
        unitPrice: number;
      }> = [];

      for (const cartItem of cart.items) {
        const ticketType = await queryRunner.manager.findOne(TicketType, {
          where: { id: cartItem.ticketType.id },
        });

        if (!ticketType) {
          throw new NotFoundException(
            `TicketType with ID ${cartItem.ticketType.id} not found.`,
          );
        }

        if (ticketType.quantity < cartItem.quantity) {
          throw new BadRequestException(
            `Not enough tickets available for ${ticketType.name}. ` +
              `Requested: ${cartItem.quantity}, Available: ${ticketType.quantity}.`,
          );
        }

        itemsToProcess.push({
          ticketType,
          quantity: cartItem.quantity,
          unitPrice: cartItem.unitPrice,
        });

        totalAmount += cartItem.quantity * cartItem.unitPrice;
      }

      // Deduct inventory for all items
      for (const item of itemsToProcess) {
        item.ticketType.quantity -= item.quantity;
        await queryRunner.manager.save(item.ticketType);
      }

      // Create purchase with provided status
      const purchase = queryRunner.manager.create(Purchase, {
        user,
        event,
        totalAmount,
        status,
      });
      const savedPurchase = await queryRunner.manager.save(purchase);

      // Generate tickets for all items
      const ticketsToCreate: Ticket[] = [];
      for (const item of itemsToProcess) {
        for (let i = 0; i < item.quantity; i++) {
          const ticket = queryRunner.manager.create(Ticket, {
            purchase: savedPurchase,
            ticketType: item.ticketType,
            price: item.unitPrice,
            ticketCode: this.generateTicketCode(),
            qrCodeHash: this.generateQrCodeHash(),
            seat: 'General Access',
          });
          ticketsToCreate.push(ticket);
        }
      }
      await queryRunner.manager.save(ticketsToCreate);

      await queryRunner.commitTransaction();
      savedPurchase.tickets = ticketsToCreate;
      return PurchaseMapper.toResponseDto(savedPurchase);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

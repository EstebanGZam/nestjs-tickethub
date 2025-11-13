import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Cron } from '@nestjs/schedule';

import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { Event } from '../events/entities/event.entity';
import { TicketType } from '../events/entities/ticket-type.entity';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { ResponseCartDto } from './dto/response-cart.dto';
import { CartMapper } from './mappers/cart.mapper';
import { EventStatus } from '../events/enums/event-status.enum';

@Injectable()
export class CartsService {
  private readonly logger = new Logger(CartsService.name);

  constructor(
    @InjectRepository(Cart)
    private readonly cartRepo: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepo: Repository<CartItem>,
    @InjectRepository(Event)
    private readonly eventRepo: Repository<Event>,
    @InjectRepository(TicketType)
    private readonly ticketTypeRepo: Repository<TicketType>,
  ) {}

  /**
   * Adds an item to the user's cart for a specific event.
   * Creates a new cart if one doesn't exist for the event.
   * Updates quantity if the item already exists in the cart.
   * @param userId - The ID of the user.
   * @param dto - The data for adding the item.
   * @returns The updated cart.
   */
  async addItem(userId: string, dto: AddToCartDto): Promise<ResponseCartDto> {
    // Validate event exists and is available
    const event = await this.eventRepo.findOne({
      where: { id: dto.eventId },
    });
    if (!event) {
      throw new NotFoundException(`Event with ID ${dto.eventId} not found.`);
    }

    if (
      event.status !== EventStatus.ACTIVE &&
      event.status !== EventStatus.IN_PROGRESS
    ) {
      throw new BadRequestException(
        `Event is not available for purchase. Current status: ${event.status}. Events must be ACTIVE or IN_PROGRESS.`,
      );
    }

    // Validate ticket type exists for this event
    const ticketType = await this.ticketTypeRepo.findOne({
      where: { id: dto.ticketTypeId, event: { id: dto.eventId } },
    });
    if (!ticketType) {
      throw new NotFoundException(
        `TicketType with ID ${dto.ticketTypeId} for the specified event not found.`,
      );
    }

    // Find or create cart for this user and event
    let cart = await this.cartRepo.findOne({
      where: {
        user: { id: userId },
        event: { id: dto.eventId },
      },
      relations: ['items', 'items.ticketType', 'event'],
    });

    if (!cart) {
      // Create new cart
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiration

      cart = this.cartRepo.create({
        user: { id: userId },
        event: { id: dto.eventId },
        expiresAt,
        items: [],
      });
      await this.cartRepo.save(cart);
    }

    // Check if this ticket type already exists in the cart
    let cartItem = cart.items.find(
      (item) => item.ticketType.id === dto.ticketTypeId,
    );

    if (cartItem) {
      // Update existing item quantity
      const newQuantity = cartItem.quantity + dto.quantity;

      // Validate inventory for new total quantity
      if (ticketType.quantity < newQuantity) {
        throw new BadRequestException(
          `Not enough tickets available. You're trying to add ${dto.quantity} more, ` +
            `but only ${ticketType.quantity} tickets are available in total. ` +
            `You already have ${cartItem.quantity} in your cart.`,
        );
      }

      cartItem.quantity = newQuantity;
      await this.cartItemRepo.save(cartItem);
    } else {
      // Validate inventory for new item
      if (ticketType.quantity < dto.quantity) {
        throw new BadRequestException(
          `Not enough tickets available. Only ${ticketType.quantity} left.`,
        );
      }

      // Create new cart item
      cartItem = this.cartItemRepo.create({
        cart: { id: cart.id },
        ticketType: { id: dto.ticketTypeId },
        quantity: dto.quantity,
        unitPrice: ticketType.price,
      });
      await this.cartItemRepo.save(cartItem);
    }

    // Reload cart with updated items
    const updatedCart = await this.cartRepo.findOne({
      where: { id: cart.id },
      relations: ['items', 'items.ticketType', 'event'],
    });

    if (!updatedCart) {
      throw new NotFoundException('Cart not found after update.');
    }

    return CartMapper.toResponseDto(updatedCart);
  }

  /**
   * Gets all active carts for a user.
   * @param userId - The ID of the user.
   * @returns List of the user's carts.
   */
  async getUserCarts(userId: string): Promise<ResponseCartDto[]> {
    const carts = await this.cartRepo.find({
      where: { user: { id: userId } },
      relations: ['items', 'items.ticketType', 'event'],
      order: { updatedAt: 'DESC' },
    });

    return CartMapper.toResponseDtoList(carts);
  }

  /**
   * Gets a specific cart by ID, validating ownership.
   * @param cartId - The ID of the cart.
   * @param userId - The ID of the user.
   * @returns The cart.
   */
  async getCartById(cartId: string, userId: string): Promise<ResponseCartDto> {
    const cart = await this.cartRepo.findOne({
      where: { id: cartId, user: { id: userId } },
      relations: ['items', 'items.ticketType', 'event'],
    });

    if (!cart) {
      throw new NotFoundException('Cart not found.');
    }

    return CartMapper.toResponseDto(cart);
  }

  /**
   * Updates the quantity of a specific cart item.
   * @param cartItemId - The ID of the cart item.
   * @param userId - The ID of the user.
   * @param dto - The update data.
   * @returns The updated cart.
   */
  async updateItemQuantity(
    cartItemId: string,
    userId: string,
    dto: UpdateCartItemDto,
  ): Promise<ResponseCartDto> {
    const cartItem = await this.cartItemRepo.findOne({
      where: { id: cartItemId },
      relations: ['cart', 'cart.user', 'ticketType'],
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found.');
    }

    if (cartItem.cart.user.id !== userId) {
      throw new BadRequestException('You do not own this cart item.');
    }

    // Validate inventory
    if (cartItem.ticketType.quantity < dto.quantity) {
      throw new BadRequestException(
        `Not enough tickets available. Only ${cartItem.ticketType.quantity} left.`,
      );
    }

    cartItem.quantity = dto.quantity;
    await this.cartItemRepo.save(cartItem);

    // Return updated cart
    return this.getCartById(cartItem.cart.id, userId);
  }

  /**
   * Removes a specific item from the cart.
   * If the cart becomes empty, it's also deleted.
   * @param cartItemId - The ID of the cart item.
   * @param userId - The ID of the user.
   */
  async removeItem(cartItemId: string, userId: string): Promise<void> {
    const cartItem = await this.cartItemRepo.findOne({
      where: { id: cartItemId },
      relations: ['cart', 'cart.user', 'cart.items'],
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found.');
    }

    if (cartItem.cart.user.id !== userId) {
      throw new BadRequestException('You do not own this cart item.');
    }

    const cartId = cartItem.cart.id;
    const itemCount = cartItem.cart.items.length;

    await this.cartItemRepo.remove(cartItem);

    // If this was the last item, delete the cart
    if (itemCount === 1) {
      await this.cartRepo.delete(cartId);
    }
  }

  /**
   * Clears all items from a cart and deletes the cart.
   * @param cartId - The ID of the cart.
   * @param userId - The ID of the user.
   */
  async clearCart(cartId: string, userId: string): Promise<void> {
    const cart = await this.cartRepo.findOne({
      where: { id: cartId, user: { id: userId } },
    });

    if (!cart) {
      throw new NotFoundException('Cart not found.');
    }

    await this.cartRepo.remove(cart);
  }

  /**
   * Gets a cart entity with all relations for checkout.
   * @param cartId - The ID of the cart.
   * @param userId - The ID of the user.
   * @returns The cart entity.
   */
  async getCartForCheckout(cartId: string, userId: string): Promise<Cart> {
    const cart = await this.cartRepo.findOne({
      where: { id: cartId, user: { id: userId } },
      relations: ['items', 'items.ticketType', 'event', 'user'],
    });

    if (!cart) {
      throw new NotFoundException('Cart not found.');
    }

    if (!cart.items || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty.');
    }

    return cart;
  }

  /**
   * Deletes a cart after successful checkout.
   * @param cart - The cart to delete.
   */
  async deleteCartAfterCheckout(cart: Cart): Promise<void> {
    await this.cartRepo.remove(cart);
  }

  /**
   * Scheduled task to clean up expired carts.
   * Runs every 10 minutes.
   */
  @Cron('*/10 * * * *')
  async cleanupExpiredCarts(): Promise<void> {
    try {
      const expiredCarts = await this.cartRepo.find({
        where: { expiresAt: LessThan(new Date()) },
      });

      if (expiredCarts.length > 0) {
        await this.cartRepo.remove(expiredCarts);
        this.logger.log(`Cleaned up ${expiredCarts.length} expired carts.`);
      }
    } catch (error) {
      this.logger.error('Error cleaning up expired carts:', error);
    }
  }
}

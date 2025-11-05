import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { Request } from 'express';

import { CartsService } from './carts.service';
import { PurchasesService } from '../purchases/purchases.service';
import { PaymentsService } from '../payments/payments.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { ResponseCartDto } from './dto/response-cart.dto';
import { ResponsePurchaseDto } from '../purchases/dto/response-purchase.dto';
import { ResponsePreferenceDto } from '../payments/dto/response-preference.dto';
import { User } from '../users/entities/user.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermission } from '../auth/decorators/permissions.decorator';
import { PermissionEnum } from '../auth/enums/permissions.enum';

interface RequestWithUser extends Request {
  user: User;
}

@ApiTags('Carts')
@ApiBearerAuth()
@Controller('carts')
export class CartsController {
  constructor(
    private readonly cartsService: CartsService,
    private readonly purchasesService: PurchasesService,
    private readonly paymentsService: PaymentsService,
  ) {}

  @Post('items')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.PURCHASE_TICKET)
  @ApiOperation({ summary: 'Add item to cart' })
  @ApiResponse({
    status: 201,
    description: 'Item added to cart successfully.',
    type: ResponseCartDto,
  })
  @ApiBadRequestResponse({
    description: 'Bad Request - Invalid data or insufficient inventory.',
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  @ApiNotFoundResponse({
    description: 'Not Found - Event or TicketType not found.',
  })
  addItem(
    @Body() addToCartDto: AddToCartDto,
    @Req() req: RequestWithUser,
  ): Promise<ResponseCartDto> {
    const userId = req.user.id;
    return this.cartsService.addItem(userId, addToCartDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_PURCHASES)
  @ApiOperation({ summary: 'Get all active carts for the logged-in user' })
  @ApiResponse({
    status: 200,
    description: 'Carts retrieved successfully.',
    type: [ResponseCartDto],
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  getUserCarts(@Req() req: RequestWithUser): Promise<ResponseCartDto[]> {
    const userId = req.user.id;
    return this.cartsService.getUserCarts(userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_PURCHASES)
  @ApiOperation({ summary: 'Get a specific cart by ID' })
  @ApiResponse({
    status: 200,
    description: 'Cart retrieved successfully.',
    type: ResponseCartDto,
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  @ApiNotFoundResponse({ description: 'Cart not found.' })
  getCartById(
    @Param('id') cartId: string,
    @Req() req: RequestWithUser,
  ): Promise<ResponseCartDto> {
    const userId = req.user.id;
    return this.cartsService.getCartById(cartId, userId);
  }

  @Patch('items/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.PURCHASE_TICKET)
  @ApiOperation({ summary: 'Update quantity of a cart item' })
  @ApiResponse({
    status: 200,
    description: 'Cart item updated successfully.',
    type: ResponseCartDto,
  })
  @ApiBadRequestResponse({
    description: 'Bad Request - Invalid quantity or insufficient inventory.',
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  @ApiNotFoundResponse({ description: 'Cart item not found.' })
  updateItemQuantity(
    @Param('id') cartItemId: string,
    @Body() updateCartItemDto: UpdateCartItemDto,
    @Req() req: RequestWithUser,
  ): Promise<ResponseCartDto> {
    const userId = req.user.id;
    return this.cartsService.updateItemQuantity(
      cartItemId,
      userId,
      updateCartItemDto,
    );
  }

  @Delete('items/:id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.PURCHASE_TICKET)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove an item from the cart' })
  @ApiResponse({
    status: 204,
    description: 'Cart item removed successfully.',
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  @ApiNotFoundResponse({ description: 'Cart item not found.' })
  async removeItem(
    @Param('id') cartItemId: string,
    @Req() req: RequestWithUser,
  ): Promise<void> {
    const userId = req.user.id;
    await this.cartsService.removeItem(cartItemId, userId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.PURCHASE_TICKET)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Clear a cart (remove all items)' })
  @ApiResponse({
    status: 204,
    description: 'Cart cleared successfully.',
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  @ApiNotFoundResponse({ description: 'Cart not found.' })
  async clearCart(
    @Param('id') cartId: string,
    @Req() req: RequestWithUser,
  ): Promise<void> {
    const userId = req.user.id;
    await this.cartsService.clearCart(cartId, userId);
  }

  @Post(':id/checkout')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.PURCHASE_TICKET)
  @ApiOperation({ summary: 'Checkout a cart and create a purchase (direct)' })
  @ApiResponse({
    status: 201,
    description: 'Purchase created successfully from cart.',
    type: ResponsePurchaseDto,
  })
  @ApiBadRequestResponse({
    description: 'Bad Request - Cart empty or insufficient inventory.',
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  @ApiNotFoundResponse({ description: 'Cart not found.' })
  async checkout(
    @Param('id') cartId: string,
    @Req() req: RequestWithUser,
  ): Promise<ResponsePurchaseDto> {
    const userId = req.user.id;
    const cart = await this.cartsService.getCartForCheckout(cartId, userId);
    const purchase = await this.purchasesService.createFromCart(cart, req.user);
    await this.cartsService.deleteCartAfterCheckout(cart);
    return purchase;
  }

  @Post(':id/checkout/mercadopago')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.PURCHASE_TICKET)
  @ApiOperation({
    summary: 'Create MercadoPago payment preference for cart checkout',
  })
  @ApiResponse({
    status: 201,
    description:
      'Payment preference created successfully. Use the checkout URL to complete payment.',
    type: ResponsePreferenceDto,
  })
  @ApiBadRequestResponse({
    description: 'Bad Request - Cart empty or invalid.',
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized.' })
  @ApiNotFoundResponse({ description: 'Cart not found.' })
  async checkoutMercadoPago(
    @Param('id') cartId: string,
    @Req() req: RequestWithUser,
  ): Promise<ResponsePreferenceDto> {
    const userId = req.user.id;
    const cart = await this.cartsService.getCartForCheckout(cartId, userId);
    const preference = await this.paymentsService.createPreference(
      cart,
      userId,
    );
    return preference;
  }
}

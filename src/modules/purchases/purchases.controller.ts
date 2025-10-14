import { Controller, Post, Body, Req, UseGuards, Get } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request } from 'express';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { User } from '../users/entities/user.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermission } from '../auth/decorators/permissions.decorator';
import { PermissionEnum } from '../auth/enums/permissions.enum';

interface RequestWithUser extends Request {
  user: User;
}

@ApiTags('Purchases')
@ApiBearerAuth()
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.PURCHASE_TICKET)
  @ApiOperation({ summary: 'Create a new purchase (BUYER only)' })
  @ApiResponse({
    status: 201,
    description: 'The purchase was created successfully.',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid data or not enough stock.',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({
    status: 404,
    description: 'Not Found - Event or TicketType not found.',
  })
  create(
    @Body() createPurchaseDto: CreatePurchaseDto,
    @Req() req: RequestWithUser,
  ) {
    const user = req.user;
    return this.purchasesService.create(createPurchaseDto, user);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_PURCHASES)
  @ApiOperation({
    summary: 'Get purchase history for the logged-in user (BUYER only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Purchase history retrieved successfully.',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  findMyPurchases(@Req() req: RequestWithUser) {
    const userId = req.user.id;
    return this.purchasesService.findUserPurchases(userId);
  }
}

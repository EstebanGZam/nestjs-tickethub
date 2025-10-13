import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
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
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../auth/decorators/role.decorator';

interface RequestWithUser extends Request {
  user: User;
}

@ApiTags('Purchases')
@ApiBearerAuth()
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Role('Comprador')
  @ApiOperation({ summary: 'Create a new purchase' })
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
}

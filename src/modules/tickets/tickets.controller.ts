import { Controller, Post, Param, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Role } from '../auth/decorators/role.decorator';

@ApiTags('Tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post('validate/:ticketCode')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Role('Organizador')
  @ApiOperation({ summary: 'Validate a ticket by its code' })
  @ApiResponse({ status: 200, description: 'Ticket validated successfully.' })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Ticket already used.',
  })
  @ApiResponse({ status: 404, description: 'Not Found - Ticket not found.' })
  validate(@Param('ticketCode') ticketCode: string) {
    return this.ticketsService.validateTicketByCode(ticketCode);
  }
}

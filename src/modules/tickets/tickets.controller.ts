import {
  Controller,
  Post,
  Param,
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
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermission } from '../auth/decorators/permissions.decorator';
import { PermissionEnum } from '../auth/enums/permissions.enum';
import { ResponseTicketDto } from './dto/response-ticket.dto';

@ApiTags('Tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post('validate/:ticketCode')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_TICKET_TYPES)
  @ApiOperation({
    summary: 'Validate a ticket by its code (ORGANIZER/ADMIN only)',
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Ticket validated successfully.',
    type: ResponseTicketDto
  })
  @ApiBadRequestResponse({ description: 'Bad Request - Ticket already used.' })
  @ApiNotFoundResponse({ description: 'Not Found - Ticket not found.' })
  validate(@Param('ticketCode') ticketCode: string) {
    return this.ticketsService.validateTicketByCode(ticketCode);
  }
}

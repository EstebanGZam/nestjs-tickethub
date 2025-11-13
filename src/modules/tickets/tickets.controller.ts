import {
  Controller,
  Post,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Body,
  Req,
  Patch,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiForbiddenResponse,
} from '@nestjs/swagger';
import { TicketsService } from './tickets.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermission } from '../auth/decorators/permissions.decorator';
import { PermissionEnum } from '../auth/enums/permissions.enum';
import { ResponseTicketDto } from './dto/response-ticket.dto';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { BulkUpdateTicketStatusDto } from './dto/bulk-update-ticket-status.dto';

@ApiTags('Tickets')
@ApiBearerAuth()
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post('validate/:ticketCode')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VALIDATE_TICKET)
  @ApiOperation({
    summary: 'Redeem a ticket by its code (STAFF/ORGANIZER/ADMIN)',
    description:
      'Redeems a ticket by changing its status from NOT_REDEEMED to REDEEMED. ' +
      'Tickets can only be redeemed when the event is ACTIVE or IN_PROGRESS. ' +
      'Once redeemed, the ticket cannot be used again.',
  })
  @ApiResponse({
    status: 200,
    description: 'Ticket redeemed successfully.',
    type: ResponseTicketDto,
  })
  @ApiBadRequestResponse({
    description:
      'Ticket already redeemed, pending refund, refunded, or event is not active/in progress.',
  })
  @ApiNotFoundResponse({ description: 'Ticket not found.' })
  validate(@Param('ticketCode') ticketCode: string) {
    return this.ticketsService.validateTicketByCode(ticketCode);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.UPDATE_TICKET_STATUS)
  @ApiOperation({
    summary: 'Update ticket status',
    description:
      'Updates the status of a ticket. Business rules apply: ' +
      '- Cannot change REFUNDED tickets (final state). ' +
      '- Cannot change REDEEMED tickets when event is FINISHED. ' +
      '- Buyers can request refund when event is SUSPENDED/CANCELLED. ' +
      '- Organizers can mark tickets for refund. ' +
      '- Admins can process refunds.',
  })
  @ApiResponse({
    status: 200,
    description: 'Ticket status updated successfully',
    type: ResponseTicketDto,
  })
  @ApiNotFoundResponse({ description: 'Ticket not found' })
  @ApiBadRequestResponse({
    description: 'Invalid status transition',
  })
  @ApiForbiddenResponse({
    description: 'User cannot update this ticket',
  })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTicketStatusDto,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<ResponseTicketDto> {
    return this.ticketsService.updateTicketStatus(id, dto, req.user);
  }

  @Post('events/:eventId/bulk-update-status')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_TICKET_TYPES)
  @ApiOperation({
    summary: 'Bulk update ticket statuses for an event',
    description:
      'Allows organizers to bulk update multiple tickets to PENDING_REFUND status. ' +
      'Only works when event is SUSPENDED or CANCELLED. ' +
      'Useful for marking multiple tickets for refund at once.',
  })
  @ApiResponse({
    status: 200,
    description: 'Tickets updated successfully',
    schema: {
      type: 'object',
      properties: {
        updated: { type: 'number', example: 10 },
        tickets: {
          type: 'array',
          items: { $ref: '#/components/schemas/ResponseTicketDto' },
        },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Event or tickets not found' })
  @ApiBadRequestResponse({
    description: 'Event not in SUSPENDED/CANCELLED state or invalid ticket IDs',
  })
  @ApiForbiddenResponse({
    description: 'Only event organizer can bulk update tickets',
  })
  async bulkUpdateStatus(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: BulkUpdateTicketStatusDto,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<{ updated: number; tickets: ResponseTicketDto[] }> {
    return this.ticketsService.bulkUpdateTicketStatus(eventId, dto, req.user);
  }
}

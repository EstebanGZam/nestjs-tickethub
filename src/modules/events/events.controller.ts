import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiNoContentResponse,
  ApiResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
} from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { ResponseEventDto } from './dto/response-event.dto';
import { ResponseTicketTypeDto } from './dto/response-ticket-type.dto';
import { UpdateEventStatusDto } from './dto/update-event-status.dto';
import { EventStatisticsDto } from './dto/event-statistics.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermission } from '../auth/decorators/permissions.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { PermissionEnum } from '../auth/enums/permissions.enum';
import { QueryEventsDto } from './dto/query-events.dto';
import { PaginatedEventsResponseDto } from './dto/paginated-events-response.dto';

@ApiTags('Events')
@ApiBearerAuth()
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // Note: Before creating events, ensure you have:
  // 1. Created at least one Event Category (POST /event-categories)
  // 2. Created at least one Venue (POST /venues)
  // Use GET endpoints to retrieve existing IDs if needed

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.CREATE_EVENT)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new event (ORGANIZER only)',
    description:
      'Creates a new event in DRAFT status. Only users with ORGANIZER role can create events. ' +
      'The event is assigned to the authenticated user as organizer. ' +
      'Prerequisites: 1) Create category via POST /event-categories, ' +
      '2) Create venue via POST /venues, ' +
      '3) Use their IDs in categoryId and venueId fields.',
  })
  @ApiResponse({
    status: 201,
    description:
      'Event created successfully with full category and venue details',
    type: ResponseEventDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid input data or malformed UUIDs',
  })
  @ApiNotFoundResponse({
    description: 'Category or Venue not found with provided IDs',
  })
  @ApiForbiddenResponse({
    description: 'User does not have CREATE_EVENT permission',
  })
  async create(
    @Body() dto: CreateEventDto,
    @Req() req: { user: { id: string } },
  ): Promise<ResponseEventDto> {
    return this.eventsService.create(dto, req.user.id);
  }

  @Public()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_EVENTS)
  @Get()
  @ApiOperation({
    summary: 'List and filter events with pagination',
    description:
      'Retrieves events based on user role: ' +
      'PUBLIC (not authenticated) sees only ACTIVE events. ' +
      'BUYER/authenticated users see only approved events. ' +
      'ORGANIZER sees only their own events. ' +
      'ADMIN sees all events. ' +
      'Results are ordered by event date (ascending).',
  })
  @ApiResponse({
    status: 200,
    description: 'A paginated list of events.',
    type: PaginatedEventsResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'User does not have VIEW_EVENTS permission',
  })
  async findAll(
    @Req() req: { user?: { id: string; permissions: string[] } },
    @Query() query: QueryEventsDto,
  ): Promise<PaginatedEventsResponseDto> {
    return this.eventsService.findAll(req.user, query);
  }

  @Public()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_EVENTS)
  @Get(':id')
  @ApiOperation({
    summary: 'Get an event by its ID',
    description:
      'Retrieves a single event. Access rules: ' +
      'PUBLIC (not authenticated) sees only ACTIVE events. ' +
      'BUYER sees only approved events. ' +
      'ORGANIZER sees only their own events. ' +
      'ADMIN sees all events.',
  })
  @ApiResponse({
    status: 200,
    description: 'Event found',
    type: ResponseEventDto,
  })
  @ApiNotFoundResponse({ description: 'Event not found' })
  @ApiForbiddenResponse({
    description: 'User cannot access this event',
  })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user?: { id: string; permissions: string[] } },
  ): Promise<ResponseEventDto> {
    return this.eventsService.findOne(id, req.user);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.UPDATE_EVENT)
  @Patch(':id')
  @ApiOperation({
    summary: 'Update an event',
    description:
      'Updates an existing event. All fields are optional. ' +
      'ORGANIZER can only update their own events. ' +
      'ADMIN can update any event. ' +
      'If updating categoryId or venueId, the referenced resources must exist.',
  })
  @ApiResponse({
    status: 200,
    description: 'Event updated successfully',
    type: ResponseEventDto,
  })
  @ApiNotFoundResponse({
    description: 'Event, Category, or Venue not found',
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiForbiddenResponse({
    description: 'User cannot update this event',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<ResponseEventDto> {
    return this.eventsService.update(id, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.CHANGE_EVENT_STATUS)
  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update event status',
    description:
      'Changes the status of an event. ' +
      'ORGANIZER can change status of their own events (except setting to ACTIVE - only ADMIN can approve). ' +
      'ADMIN can approve events (set to ACTIVE) and change any status. ' +
      'Validates that ACTIVE/PRE_SALE events have at least one ticket type. ' +
      'Cannot change status of FINISHED or CANCELLED events. ' +
      'Cannot revert to DRAFT status once published.',
  })
  @ApiResponse({
    status: 200,
    description: 'Event status updated successfully',
    type: ResponseEventDto,
  })
  @ApiNotFoundResponse({ description: 'Event not found' })
  @ApiBadRequestResponse({
    description:
      'Invalid status transition (e.g., activating without ticket types, reverting to DRAFT)',
  })
  @ApiForbiddenResponse({
    description: 'User cannot change status of this event',
  })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateStatusDto: UpdateEventStatusDto,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<ResponseEventDto> {
    return this.eventsService.updateStatus(id, updateStatusDto, req.user);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.DELETE_EVENT)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an event',
    description:
      'Deletes an event. ' +
      'ORGANIZER can delete their own events only if they have no purchases. ' +
      'ADMIN can delete any event.',
  })
  @ApiNotFoundResponse({ description: 'Event not found' })
  @ApiNoContentResponse({ description: 'Event deleted successfully' })
  @ApiBadRequestResponse({
    description: 'Cannot delete event with existing purchases',
  })
  @ApiForbiddenResponse({
    description: 'User cannot delete this event',
  })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<void> {
    await this.eventsService.remove(id, req.user);
  }

  // ---- Event Statistics ----
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_EVENTS)
  @Get(':id/statistics')
  @ApiOperation({
    summary: 'Get event sales statistics',
    description:
      'Retrieves statistics for an event including tickets sold, total revenue, ' +
      'and ticket status breakdown. ' +
      'ORGANIZER can only view statistics for their own events. ' +
      'ADMIN can view statistics for any event.',
  })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    type: EventStatisticsDto,
  })
  @ApiNotFoundResponse({ description: 'Event not found' })
  @ApiForbiddenResponse({
    description: 'User cannot access statistics for this event',
  })
  async getStatistics(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<EventStatisticsDto> {
    return this.eventsService.getEventStatistics(id, req.user);
  }

  // ---- Ticket Types ----
  @Public()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_EVENTS)
  @Get(':eventId/ticket-types')
  @ApiOperation({
    summary: 'List ticket types for a specific event',
    description:
      'Retrieves all ticket types (VIP, General, etc.) configured for an event. ' +
      'PUBLIC (not authenticated) can see ticket types only for ACTIVE events. ' +
      'Results are ordered by price (ascending).',
  })
  @ApiResponse({
    status: 200,
    description: 'Ticket types retrieved successfully',
    type: [ResponseTicketTypeDto],
  })
  @ApiNotFoundResponse({ description: 'Event not found' })
  @ApiForbiddenResponse({
    description: 'User cannot access this event',
  })
  async listTicketTypes(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Req() req: { user?: { id: string; permissions: string[] } },
  ): Promise<ResponseTicketTypeDto[]> {
    return this.eventsService.listTicketTypes(eventId, req.user);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_TICKET_TYPES)
  @Post(':eventId/ticket-types')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new ticket type for an event',
    description:
      'Creates a ticket type (e.g., VIP, General, Preferente) for an existing event. ' +
      'ORGANIZER can only create ticket types for their own events. ' +
      'ADMIN can create ticket types for any event. ' +
      'The event must exist before creating ticket types.',
  })
  @ApiResponse({
    status: 201,
    description: 'Ticket type created successfully',
    type: ResponseTicketTypeDto,
  })
  @ApiNotFoundResponse({
    description: 'Event not found. Create the event first via POST /events',
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiForbiddenResponse({
    description: 'User cannot manage ticket types for this event',
  })
  async createTicketType(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Body() dto: CreateTicketTypeDto,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<ResponseTicketTypeDto> {
    return this.eventsService.createTicketType(eventId, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_TICKET_TYPES)
  @Patch(':eventId/ticket-types/:typeId')
  @ApiOperation({
    summary: 'Update a ticket type',
    description:
      'Updates an existing ticket type. All fields are optional. ' +
      'ORGANIZER can only update ticket types for their own events. ' +
      'ADMIN can update any ticket type. ' +
      'Useful for adjusting prices, quantities, or descriptions.',
  })
  @ApiResponse({
    status: 200,
    description: 'Ticket type updated successfully',
    type: ResponseTicketTypeDto,
  })
  @ApiNotFoundResponse({ description: 'Ticket type not found' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiForbiddenResponse({
    description: 'User cannot update this ticket type',
  })
  async updateTicketType(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('typeId', ParseUUIDPipe) typeId: string,
    @Body() dto: UpdateTicketTypeDto,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<ResponseTicketTypeDto> {
    return this.eventsService.updateTicketType(typeId, dto, req.user);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_TICKET_TYPES)
  @Delete(':eventId/ticket-types/:typeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a ticket type',
    description:
      'Deletes a ticket type. ' +
      'ORGANIZER can only delete ticket types for their own events. ' +
      'ADMIN can delete any ticket type.',
  })
  @ApiNotFoundResponse({ description: 'Ticket type not found' })
  @ApiNoContentResponse({ description: 'Ticket type deleted successfully' })
  @ApiForbiddenResponse({
    description: 'User cannot delete this ticket type',
  })
  async deleteTicketType(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Param('typeId', ParseUUIDPipe) typeId: string,
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<void> {
    await this.eventsService.deleteTicketType(typeId, req.user);
  }

  // ---- Stock ----
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_TICKET_TYPES)
  @Post('ticket-types/:typeId/decrement-stock')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Decrement stock for a ticket type',
    description:
      'Reduces available ticket quantity. Used internally by the purchase system. ' +
      'Validates sufficient stock before decrementing. Quantity parameter is optional (defaults to 1).',
  })
  @ApiResponse({
    status: 200,
    description: 'Stock decremented successfully',
  })
  @ApiBadRequestResponse({
    description: 'Not enough stock available or invalid quantity (must be > 0)',
  })
  @ApiNotFoundResponse({ description: 'Ticket type not found' })
  @ApiForbiddenResponse({
    description: 'User cannot manage stock for this ticket type',
  })
  async decrementStock(
    @Param('typeId', ParseUUIDPipe) typeId: string,
    @Query('qty') qty = '1',
    @Req() req: { user: { id: string; permissions: string[] } },
  ): Promise<void> {
    await this.eventsService.decrementStock(typeId, Number(qty), req.user);
  }
}

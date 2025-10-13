import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiNoContentResponse,
  ApiResponse,
} from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';
import { ResponseEventDto } from './dto/response-event.dto';
import { ResponseTicketTypeDto } from './dto/response-ticket-type.dto';
import { UpdateEventStatusDto } from './dto/update-event-status.dto';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // Note: Before creating events, ensure you have:
  // 1. Created at least one Event Category (POST /event-categories)
  // 2. Created at least one Venue (POST /venues)
  // Use GET endpoints to retrieve existing IDs if needed

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new event',
    description:
      'Creates a new event. Requires existing Event Category and Venue. ' +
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
  async create(@Body() dto: CreateEventDto): Promise<ResponseEventDto> {
    return this.eventsService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List all events',
    description:
      'Retrieves all events with their complete category and venue information. ' +
      'Results are ordered by event date (ascending).',
  })
  @ApiResponse({
    status: 200,
    description:
      'Events retrieved successfully with embedded category and venue data',
    type: [ResponseEventDto],
  })
  async findAll(): Promise<ResponseEventDto[]> {
    return this.eventsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an event by its ID' })
  @ApiResponse({
    status: 200,
    description: 'Event found',
    type: ResponseEventDto,
  })
  @ApiNotFoundResponse({ description: 'Event not found' })
  async findOne(@Param('id') id: string): Promise<ResponseEventDto> {
    return this.eventsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update an event',
    description:
      'Updates an existing event. All fields are optional. ' +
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
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<ResponseEventDto> {
    return this.eventsService.update(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update event status',
    description:
      'Changes the status of an event. ' +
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
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateEventStatusDto,
  ): Promise<ResponseEventDto> {
    return this.eventsService.updateStatus(id, updateStatusDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an event' })
  @ApiNotFoundResponse({ description: 'Event not found' })
  @ApiNoContentResponse({ description: 'Event deleted successfully' })
  async remove(@Param('id') id: string): Promise<void> {
    await this.eventsService.remove(id);
  }

  // ---- Ticket Types ----
  @Get(':eventId/ticket-types')
  @ApiOperation({
    summary: 'List ticket types for a specific event',
    description:
      'Retrieves all ticket types (VIP, General, etc.) configured for an event. ' +
      'Results are ordered by price (ascending).',
  })
  @ApiResponse({
    status: 200,
    description: 'Ticket types retrieved successfully',
    type: [ResponseTicketTypeDto],
  })
  @ApiNotFoundResponse({ description: 'Event not found' })
  async listTicketTypes(
    @Param('eventId') eventId: string,
  ): Promise<ResponseTicketTypeDto[]> {
    return this.eventsService.listTicketTypes(eventId);
  }

  @Post(':eventId/ticket-types')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new ticket type for an event',
    description:
      'Creates a ticket type (e.g., VIP, General, Preferente) for an existing event. ' +
      'The event must exist before creating ticket types. Each event can have multiple ticket types.',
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
  async createTicketType(
    @Param('eventId') eventId: string,
    @Body() dto: CreateTicketTypeDto,
  ): Promise<ResponseTicketTypeDto> {
    return this.eventsService.createTicketType(eventId, dto);
  }

  @Patch('ticket-types/:typeId')
  @ApiOperation({
    summary: 'Update a ticket type',
    description:
      'Updates an existing ticket type. All fields are optional. ' +
      'Useful for adjusting prices, quantities, or descriptions.',
  })
  @ApiResponse({
    status: 200,
    description: 'Ticket type updated successfully',
    type: ResponseTicketTypeDto,
  })
  @ApiNotFoundResponse({ description: 'Ticket type not found' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async updateTicketType(
    @Param('typeId') typeId: string,
    @Body() dto: UpdateTicketTypeDto,
  ): Promise<ResponseTicketTypeDto> {
    return this.eventsService.updateTicketType(typeId, dto);
  }

  @Delete('ticket-types/:typeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a ticket type' })
  @ApiNotFoundResponse({ description: 'Ticket type not found' })
  @ApiNoContentResponse({ description: 'Ticket type deleted successfully' })
  async deleteTicketType(@Param('typeId') typeId: string): Promise<void> {
    await this.eventsService.deleteTicketType(typeId);
  }

  // ---- Stock ----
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
  async decrementStock(
    @Param('typeId') typeId: string,
    @Query('qty') qty = '1',
  ): Promise<void> {
    await this.eventsService.decrementStock(typeId, Number(qty));
  }
}

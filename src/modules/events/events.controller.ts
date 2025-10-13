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
} from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new event' })
  create(@Body() dto: CreateEventDto) {
    return this.eventsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all events' })
  findAll() {
    return this.eventsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an event by its ID' })
  @ApiNotFoundResponse({ description: 'Event not found' })
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an event' })
  @ApiNotFoundResponse({ description: 'Event not found' })
  update(@Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.eventsService.update(id, dto);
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
  @ApiOperation({ summary: 'List ticket types for a specific event' })
  @ApiNotFoundResponse({ description: 'Event not found' })
  listTicketTypes(@Param('eventId') eventId: string) {
    return this.eventsService.listTicketTypes(eventId);
  }

  @Post(':eventId/ticket-types')
  @ApiOperation({ summary: 'Create a new ticket type for an event' })
  @ApiNotFoundResponse({ description: 'Event not found' })
  createTicketType(
    @Param('eventId') eventId: string,
    @Body() dto: CreateTicketTypeDto,
  ) {
    return this.eventsService.createTicketType(eventId, dto);
  }

  @Patch('ticket-types/:typeId')
  @ApiOperation({ summary: 'Update a ticket type' })
  @ApiNotFoundResponse({ description: 'Ticket type not found' })
  updateTicketType(
    @Param('typeId') typeId: string,
    @Body() dto: UpdateTicketTypeDto,
  ) {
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
  @ApiOperation({ summary: 'Decrement stock for a ticket type' })
  @ApiBadRequestResponse({
    description: 'Not enough stock or invalid quantity',
  })
  @ApiNotFoundResponse({ description: 'Ticket type not found' })
  async decrementStock(
    @Param('typeId') typeId: string,
    @Query('qty') qty = '1',
  ): Promise<void> {
    await this.eventsService.decrementStock(typeId, Number(qty));
  }
}

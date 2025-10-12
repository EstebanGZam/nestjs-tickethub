import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
} from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

@ApiTags('events')
@Controller('/api/events')
export class EventsController {
    constructor(private readonly eventsService: EventsService) { }

    // @UseGuards(JwtAuthGuard) // si luego quieres proteger
    @Post()
    @ApiOperation({ summary: 'Create event' })
    create(@Body() dto: CreateEventDto) {
        return this.eventsService.create(dto);
    }

    @Get()
    @ApiOperation({ summary: 'List events' })
    findAll() {
        return this.eventsService.findAll();
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get event by id' })
    findOne(@Param('id') id: string) {
        return this.eventsService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update event' })
    update(@Param('id') id: string, @Body() dto: UpdateEventDto) {
        return this.eventsService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete event' })
    remove(@Param('id') id: string) {
        return this.eventsService.remove(id);
    }

    // ---- ticket types ----
    @Get(':id/ticket-types')
    @ApiOperation({ summary: 'List ticket types for an event' })
    listTicketTypes(@Param('id') eventId: string) {
        return this.eventsService.listTicketTypes(eventId);
    }

    @Post(':eventId/ticket-types')
    async createTicketType(
        @Param('eventId') eventId: string,
        @Body() dto: CreateTicketTypeDto,
    ) {
        return this.eventsService.createTicketType(eventId, dto);
    }


    @Patch(':id/ticket-types/:typeId')
    @ApiOperation({ summary: 'Update ticket type' })
    updateTicketType(
        @Param('id') eventId: string,
        @Param('typeId') typeId: string,
        @Body() dto: UpdateTicketTypeDto,
    ) {
        return this.eventsService.updateTicketType(eventId, typeId, dto);
    }

    @Delete(':id/ticket-types/:typeId')
    @ApiOperation({ summary: 'Delete ticket type' })
    deleteTicketType(
        @Param('id') eventId: string,
        @Param('typeId') typeId: string,
    ) {
        return this.eventsService.deleteTicketType(eventId, typeId);
    }

    // ---- stock ----
    @Post(':id/ticket-types/:typeId/decrement-stock')
    @ApiOperation({ summary: 'Decrement stock for a ticket type' })
    @ApiBadRequestResponse({ description: 'Not enough stock or invalid qty' })
    decrementStock(
        @Param('id') eventId: string,
        @Param('typeId') typeId: string,
        @Query('qty') qty = '1',
    ) {
        return this.eventsService.decrementStock(eventId, typeId, Number(qty));
    }
}

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Event, EventDocument } from './schemas/event.schema';
import { Model, Types } from 'mongoose';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';


export type TicketTypeLean = {
    _id: Types.ObjectId;
    category: string;
    price: number;
    stock: number;
    isPublic: boolean;
};



@Injectable()
export class EventsService {
    constructor(
        @InjectModel(Event.name)
        private readonly eventModel: Model<EventDocument>,
    ) { }

    // ----- Events CRUD -----
    async create(dto: CreateEventDto) {
        const doc = await this.eventModel.create(dto);
        return doc.toObject();
    }

    async findAll() {
        return this.eventModel
            .find({})
            .sort({ date: 1, createdAt: -1 })
            .lean()
            .exec();
    }

    async findOne(id: string) {
        const ev = await this.eventModel.findById(id).lean().exec();
        if (!ev) throw new NotFoundException('Event not found');
        return ev;
    }

    async update(id: string, dto: UpdateEventDto) {
        const ev = await this.eventModel
            .findByIdAndUpdate(id, dto, { new: true })
            .lean()
            .exec();
        if (!ev) throw new NotFoundException('Event not found');
        return ev;
    }

    async remove(id: string) {
        const res = await this.eventModel.deleteOne({ _id: id }).exec();
        return res.deletedCount === 1;
    }

    // ----- Ticket Types -----
    async listTicketTypes(eventId: string) {
        const ev = await this.eventModel
            .findById(eventId, { ticketTypes: 1 })
            .lean()
            .exec();
        if (!ev) throw new NotFoundException('Event not found');
        return ev.ticketTypes ?? [];
    }

    async createTicketType(
        eventId: string,
        dto: CreateTicketTypeDto, // <- recibe el DTO
    ): Promise<TicketTypeLean> {
        const payload = {
            category: dto.category,
            price: dto.price,
            stock: dto.stock,
            isPublic: dto.isPublic ?? true, // <- default si vino undefined
        };

        const res = await this.eventModel
            .findByIdAndUpdate(
                eventId,
                { $push: { ticketTypes: payload } },
                { new: true, projection: { ticketTypes: 1, _id: 0 } },
            )
            .lean<{ ticketTypes: TicketTypeLean[] }>();

        if (!res || !res.ticketTypes?.length) {
            throw new BadRequestException('No se pudo crear la categoría');
        }
        return res.ticketTypes[res.ticketTypes.length - 1];
    }


    async updateTicketType(eventId: string, typeId: string, dto: UpdateTicketTypeDto) {
        const ev = await this.eventModel
            .findOneAndUpdate(
                { _id: eventId, 'ticketTypes._id': new Types.ObjectId(typeId) },
                {
                    $set: Object.fromEntries(
                        Object.entries(dto).map(([k, v]) => [`ticketTypes.$.${k}`, v])
                    )
                },
                { new: true, projection: { 'ticketTypes.$': 1 } },
            )
            .lean()
            .exec();

        const updated = ev?.ticketTypes?.[0];
        if (!updated) throw new NotFoundException('Ticket type not found');
        return updated;
    }

    async deleteTicketType(eventId: string, typeId: string) {
        const res = await this.eventModel
            .updateOne(
                { _id: eventId },
                { $pull: { ticketTypes: { _id: new Types.ObjectId(typeId) } } },
            )
            .exec();
        if (res.modifiedCount === 0) {
            throw new NotFoundException('Ticket type not found');
        }
        return true;
    }

    // ----- Stock -----
    /**
     * Decrementa stock de una categoría. Lanza si no hay stock.
     */
    async decrementStock(eventId: string, typeId: string, qty = 1) {
        if (qty <= 0) throw new BadRequestException('qty must be > 0');

        const res = await this.eventModel
            .updateOne(
                {
                    _id: eventId,
                    ticketTypes: {
                        $elemMatch: { _id: new Types.ObjectId(typeId), stock: { $gte: qty } },
                    },
                },
                { $inc: { 'ticketTypes.$.stock': -qty } },
            )
            .exec();

        if (res.modifiedCount !== 1) {
            throw new BadRequestException('Not enough stock or ticket type not found');
        }
        return true;
    }
}

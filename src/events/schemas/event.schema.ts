import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type EventDocument = HydratedDocument<Event>;

@Schema({ _id: true, timestamps: true })
export class TicketType {
    @Prop({ required: true, trim: true })
    category: string;

    @Prop({ required: true, min: 0 })
    price: number;

    @Prop({ required: true, min: 0 })
    stock: number;

    @Prop({ default: true })
    isPublic?: boolean;
}

const TicketTypeSchema = SchemaFactory.createForClass(TicketType);

@Schema({ collection: 'events', timestamps: true })
export class Event {
    @Prop({ required: true, trim: true })
    title: string;

    @Prop({ trim: true })
    description?: string;

    @Prop({ required: true })
    date: Date;

    @Prop({ required: true, trim: true })
    location: string;

    @Prop({ default: true })
    isPublic?: boolean;

    @Prop({ type: [TicketTypeSchema], default: [] })
    ticketTypes: TicketType[];
}

export const EventSchema = SchemaFactory.createForClass(Event);

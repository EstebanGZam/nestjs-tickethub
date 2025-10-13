import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Event } from './event.entity';

@Entity('ticket_types')
export class TicketType {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    category: string;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    price: number;

    @Column({ type: 'int' })
    stock: number;

    @Column({ default: true })
    isPublic: boolean;

    // Relación: Muchos TicketType pertenecen a un Evento
    @ManyToOne(() => Event, (event) => event.ticketTypes, { onDelete: 'CASCADE' })
    event: Event;
}
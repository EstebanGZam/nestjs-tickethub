import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { TicketType } from './ticket-type.entity';

@Entity('events')
export class Event {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 120 })
    title: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'timestamp with time zone' })
    date: Date;

    @Column({ type: 'varchar', length: 160 })
    location: string;

    @Column({ default: true })
    isPublic: boolean;

    // Relación: Un Evento tiene muchos Tipos de Boletos
    @OneToMany(() => TicketType, (ticketType) => ticketType.event, { cascade: true, eager: true })
    ticketTypes: TicketType[];

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
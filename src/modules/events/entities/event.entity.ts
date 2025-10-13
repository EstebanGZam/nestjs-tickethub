import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TicketType } from './ticket-type.entity';
import { EventCategory } from './event-category.event';
import { Venue } from './venue.entity';
import { Purchase } from 'src/modules/purchases/entities/purchase.entity';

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

  @ManyToOne(() => EventCategory, (category) => category.events, {
    nullable: false,
  })
  @JoinColumn({ name: 'category_id' })
  category: EventCategory;

  @ManyToOne(() => Venue, (venue) => venue.events, { nullable: false })
  @JoinColumn({ name: 'venue_id' })
  venue: Venue;

  @OneToMany(() => TicketType, (ticketType) => ticketType.event)
  ticketTypes: TicketType[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Purchase, (purchase) => purchase.event)
  purchases: Purchase[];
}

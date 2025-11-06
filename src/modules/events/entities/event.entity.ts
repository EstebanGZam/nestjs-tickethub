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
import { EventCategory } from '../../event-categories/entities/event-category.entity';
import { Venue } from '../../venues/entities/venue.entity';
import { Purchase } from 'src/modules/purchases/entities/purchase.entity';
import { User } from 'src/modules/users/entities/user.entity';
import { EventStatus } from '../enums/event-status.enum';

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

  @Column({
    type: 'enum',
    enum: EventStatus,
    default: EventStatus.DRAFT,
  })
  status: EventStatus;

  @Column({ type: 'text', nullable: true, name: 'status_logs' })
  statusLogs?: string;

  @ManyToOne(() => EventCategory, (category) => category.events, {
    nullable: false,
  })
  @JoinColumn({ name: 'category_id' })
  category: EventCategory;

  @ManyToOne(() => Venue, (venue) => venue.events, { nullable: false })
  @JoinColumn({ name: 'venue_id' })
  venue: Venue;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'organizer_id' })
  organizer: User;

  @Column({ name: 'organizer_id' })
  organizerId: string;

  @OneToMany(() => TicketType, (ticketType) => ticketType.event, {
    cascade: ['remove'],
  })
  ticketTypes: TicketType[];

  @OneToMany(() => Purchase, (purchase) => purchase.event, {
    cascade: ['remove'],
  })
  purchases: Purchase[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

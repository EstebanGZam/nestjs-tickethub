import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { User } from '../users/entities/user.entity';
import { Ticket } from '../tickets/entities/ticket.entity';

describe('EventsModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useValue: {} },
        { provide: getRepositoryToken(TicketType), useValue: {} },
        { provide: getRepositoryToken(EventCategory), useValue: {} },
        { provide: getRepositoryToken(Venue), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: getRepositoryToken(Ticket), useValue: {} },
      ],
    }).compile();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should provide EventsController', () => {
    const controller = module.get<EventsController>(EventsController);
    expect(controller).toBeDefined();
  });

  it('should provide EventsService', () => {
    const service = module.get<EventsService>(EventsService);
    expect(service).toBeDefined();
  });
});

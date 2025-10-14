import { Test, TestingModule } from '@nestjs/testing';
import { EventsModule } from './events.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Event } from './entities/event.entity';
import { TicketType } from './entities/ticket-type.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { User } from '../users/entities/user.entity';

describe('EventsModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [EventsModule],
    })
      .overrideProvider(getRepositoryToken(Event))
      .useValue({})
      .overrideProvider(getRepositoryToken(TicketType))
      .useValue({})
      .overrideProvider(getRepositoryToken(EventCategory))
      .useValue({})
      .overrideProvider(getRepositoryToken(Venue))
      .useValue({})
      .overrideProvider(getRepositoryToken(User))
      .useValue({})
      .compile();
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

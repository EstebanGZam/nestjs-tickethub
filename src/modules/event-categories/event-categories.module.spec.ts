import { Test, TestingModule } from '@nestjs/testing';
import { EventCategoriesModule } from './event-categories.module';
import { EventCategoriesController } from './event-categories.controller';
import { EventCategoriesService } from './event-categories.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventCategory } from './entities/event-category.entity';

describe('EventCategoriesModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [EventCategoriesModule],
    })
      .overrideProvider(getRepositoryToken(EventCategory))
      .useValue({})
      .compile();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should provide EventCategoriesController', () => {
    const controller = module.get<EventCategoriesController>(
      EventCategoriesController,
    );
    expect(controller).toBeDefined();
  });

  it('should provide EventCategoriesService', () => {
    const service = module.get<EventCategoriesService>(EventCategoriesService);
    expect(service).toBeDefined();
  });
});

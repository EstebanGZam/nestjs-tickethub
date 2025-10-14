import { Test, TestingModule } from '@nestjs/testing';
import { TicketsModule } from './tickets.module';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Ticket } from './entities/ticket.entity';

describe('TicketsModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [TicketsModule],
    })
      .overrideProvider(getRepositoryToken(Ticket))
      .useValue({})
      .compile();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should provide TicketsController', () => {
    const controller = module.get<TicketsController>(TicketsController);
    expect(controller).toBeDefined();
  });

  it('should provide TicketsService', () => {
    const service = module.get<TicketsService>(TicketsService);
    expect(service).toBeDefined();
  });
});

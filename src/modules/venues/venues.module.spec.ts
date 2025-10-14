import { Test, TestingModule } from '@nestjs/testing';
import { VenuesModule } from './venues.module';
import { VenuesController } from './venues.controller';
import { VenuesService } from './venues.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Venue } from './entities/venue.entity';

describe('VenuesModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [VenuesModule],
    })
      .overrideProvider(getRepositoryToken(Venue))
      .useValue({})
      .compile();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should provide VenuesController', () => {
    const controller = module.get<VenuesController>(VenuesController);
    expect(controller).toBeDefined();
  });

  it('should provide VenuesService', () => {
    const service = module.get<VenuesService>(VenuesService);
    expect(service).toBeDefined();
  });
});

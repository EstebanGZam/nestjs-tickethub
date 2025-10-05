import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

describe('EventsController', () => {
  let controller: EventsController;
  const service = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    listTicketTypes: jest.fn(),
    createTicketType: jest.fn(),
    updateTicketType: jest.fn(),
    deleteTicketType: jest.fn(),
    decrementStock: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [{ provide: EventsService, useValue: service }],
    }).compile();

    controller = module.get<EventsController>(EventsController);
  });

  it('create -> service.create', async () => {
    service.create.mockResolvedValue({ _id: '1', title: 'A' });
    const out = await controller.create({} as any);
    expect(service.create).toHaveBeenCalled();
    expect(out._id).toBe('1');
  });

  it('findAll -> service.findAll', async () => {
    service.findAll.mockResolvedValue([{ _id: '1' }]);
    const out = await controller.findAll();
    expect(out).toHaveLength(1);
  });

  it('findOne -> service.findOne', async () => {
    service.findOne.mockResolvedValue({ _id: '1' });
    const out = await controller.findOne('1');
    expect(out._id).toBe('1');
  });

  it('update -> service.update', async () => {
    service.update.mockResolvedValue({ _id: '1', title: 'U' });
    const out = await controller.update('1', { title: 'U' } as any);
    expect(out.title).toBe('U');
  });

  it('remove -> service.remove', async () => {
    service.remove.mockResolvedValue(true);
    const out = await controller.remove('1');
    expect(out).toBe(true);
  });

  it('ticket-types list/create/update/delete', async () => {
    service.listTicketTypes.mockResolvedValue([{ _id: 'tt1' }]);
    expect((await controller.listTicketTypes('e1')).length).toBe(1);

    service.createTicketType.mockResolvedValue({ _id: 'tt2' });
    expect(await controller.createTicketType('e1', {} as any)).toEqual({ _id: 'tt2' });

    service.updateTicketType.mockResolvedValue({ _id: 'tt2', category: 'VIP' });
    expect(await controller.updateTicketType('e1', 'tt2', {} as any)).toEqual({ _id: 'tt2', category: 'VIP' });

    service.deleteTicketType.mockResolvedValue(true);
    expect(await controller.deleteTicketType('e1', 'tt2')).toBe(true);
  });

  it('decrementStock -> service.decrementStock', async () => {
    service.decrementStock.mockResolvedValue(true);
    const out = await controller.decrementStock('e1', 'tt1', '2');
    expect(out).toBe(true);
  });
});

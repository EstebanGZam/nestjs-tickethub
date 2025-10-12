import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { EventsService } from './events.service';
import { Event } from './schemas/event.schema';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types, Model } from 'mongoose';

// helpers de mocks encadenables: find().sort().lean().exec()
const chain = (value: any) => ({
  sort: jest.fn().mockReturnThis(),
  lean: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue(value),
});

const leanExec = (value: any) => ({
  lean: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue(value),
});

describe('EventsService', () => {
  let service: EventsService;

  const now = new Date('2025-12-12T20:00:00.000Z');
  const baseEvent = {
    _id: new Types.ObjectId().toHexString(),
    title: 'Rock Festival 2025',
    description: 'Two-day live music event',
    date: now,
    location: 'Main Stadium',
    isPublic: true,
    ticketTypes: [],
  };

  const modelMock = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    deleteOne: jest.fn(),
    findOneAndUpdate: jest.fn(),
    updateOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getModelToken(Event.name), useValue: modelMock },
      ],
    }).compile();

    service = module.get(EventsService);
  });

  // ---- events CRUD ----
  it('create: should insert and return event', async () => {
    modelMock.create.mockResolvedValue({
      toObject: () => baseEvent,
    });
    const out = await service.create({
      title: baseEvent.title,
      description: baseEvent.description,
      date: baseEvent.date as any,
      location: baseEvent.location,
      isPublic: true,
    });
    expect(modelMock.create).toHaveBeenCalled();
    expect(out.title).toBe('Rock Festival 2025');
  });

  it('findAll: should return sorted list', async () => {
    modelMock.find.mockReturnValue(chain([baseEvent]));
    const list = await service.findAll();
    expect(Array.isArray(list)).toBe(true);
    expect(list[0]._id).toBe(baseEvent._id);
  });

  it('findOne: ok & not found', async () => {
    modelMock.findById.mockReturnValueOnce(leanExec(baseEvent));
    const ev = await service.findOne(baseEvent._id);
    expect(ev._id).toBe(baseEvent._id);

    modelMock.findById.mockReturnValueOnce(leanExec(null));
    await expect(service.findOne('unknown')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('update: returns updated or throws', async () => {
    modelMock.findByIdAndUpdate.mockReturnValueOnce(leanExec({ ...baseEvent, title: 'Updated' }));
    const updated = await service.update(baseEvent._id, { title: 'Updated' } as any);
    expect(updated.title).toBe('Updated');

    modelMock.findByIdAndUpdate.mockReturnValueOnce(leanExec(null));
    await expect(service.update('missing', { title: 'X' } as any)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('remove: true when deleted, false otherwise', async () => {
    modelMock.deleteOne.mockReturnValueOnce({ exec: jest.fn().mockResolvedValue({ deletedCount: 1 }) });
    expect(await service.remove(baseEvent._id)).toBe(true);

    modelMock.deleteOne.mockReturnValueOnce({ exec: jest.fn().mockResolvedValue({ deletedCount: 0 }) });
    expect(await service.remove('missing')).toBe(false);
  });

  // ---- ticket types ----
  it('listTicketTypes: ok & not found', async () => {
    modelMock.findById.mockReturnValueOnce(leanExec({ ticketTypes: [{ category: 'VIP', price: 100, stock: 5 }] }));
    const list = await service.listTicketTypes(baseEvent._id);
    expect(list).toHaveLength(1);

    modelMock.findById.mockReturnValueOnce(leanExec(null));
    await expect(service.listTicketTypes('missing')).rejects.toBeInstanceOf(NotFoundException);
  });



  it('updateTicketType: ok & not found', async () => {
    modelMock.findOneAndUpdate.mockReturnValueOnce(leanExec({ ticketTypes: [{ _id: 'tt1', category: 'New' }] }));
    const tt = await service.updateTicketType(baseEvent._id, new Types.ObjectId().toHexString(), { category: 'New' });
    expect(tt.category).toBe('New');

    modelMock.findOneAndUpdate.mockReturnValueOnce(leanExec(null));
    await expect(
      service.updateTicketType(baseEvent._id, new Types.ObjectId().toHexString(), { category: 'Z' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deleteTicketType: ok & not found', async () => {
    modelMock.updateOne.mockReturnValueOnce({ exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }) });
    expect(await service.deleteTicketType(baseEvent._id, new Types.ObjectId().toHexString())).toBe(true);

    modelMock.updateOne.mockReturnValueOnce({ exec: jest.fn().mockResolvedValue({ modifiedCount: 0 }) });
    await expect(
      service.deleteTicketType(baseEvent._id, new Types.ObjectId().toHexString()),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  // ---- stock ----
  it('decrementStock: ok & not enough', async () => {
    modelMock.updateOne.mockReturnValueOnce({ exec: jest.fn().mockResolvedValue({ modifiedCount: 1 }) });
    expect(await service.decrementStock(baseEvent._id, new Types.ObjectId().toHexString(), 2)).toBe(true);

    modelMock.updateOne.mockReturnValueOnce({ exec: jest.fn().mockResolvedValue({ modifiedCount: 0 }) });
    await expect(
      service.decrementStock(baseEvent._id, new Types.ObjectId().toHexString(), 3),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('decrementStock: qty <= 0', async () => {
    await expect(
      service.decrementStock(baseEvent._id, new Types.ObjectId().toHexString(), 0),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('EventsService', () => {
  let service: EventsService;
  let model: jest.Mocked<Model<any>>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: getModelToken('Event'),
          useValue: {
            findByIdAndUpdate: jest.fn(),
          },
        },
      ],
    }).compile();

    service = moduleRef.get(EventsService);
    model = moduleRef.get(getModelToken('Event'));
  });

  it('createTicketType: returns last or throws', async () => {
    // ✅ caso OK: simular .findByIdAndUpdate().lean() => { ticketTypes: [...] }
    (model.findByIdAndUpdate as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        ticketTypes: [{ _id: 'a' }, { _id: 'b' }],
      }),
    });

    const out = await service.createTicketType('e1', {
      category: 'VIP',
      price: 100,
      stock: 10,
      isPublic: true,
    });
    expect(out._id).toBe('b');

    //  caso que debe lanzar: lean() => null
    (model.findByIdAndUpdate as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.createTicketType('e1', {
        category: 'VIP',
        price: 100,
        stock: 10,
        isPublic: true,
      }),
    ).rejects.toThrow(/no se pudo crear/i);
  });
});

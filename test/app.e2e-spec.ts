import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongooseModule } from '@nestjs/mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { EventsModule } from '../src/events/events.module';

describe('Events e2e', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    const moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri),
        EventsModule,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await mongod.stop();
  });

  it('POST /api/events -> create', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/events')
      .send({
        title: 'Rock Fest',
        description: 'Live',
        date: '2026-01-01T20:00:00.000Z',
        location: 'Stadium',
        isPublic: true,
      })
      .expect(201);

    expect(res.body._id).toBeDefined();
  });

  it('GET /api/events -> list, then add ticket type and decrement stock', async () => {
    // list
    const list = await request(app.getHttpServer()).get('/api/events').expect(200);
    expect(Array.isArray(list.body)).toBe(true);
    const eventId = list.body[0]._id as string;

    // add ticket type
    const add = await request(app.getHttpServer())
      .post(`/api/events/${eventId}/ticket-types`)
      .send({ category: 'VIP', price: 150, stock: 2, isPublic: true })
      .expect(201);
    const typeId = add.body._id as string;

    // decrement ok
    await request(app.getHttpServer())
      .post(`/api/events/${eventId}/ticket-types/${typeId}/decrement-stock?qty=1`)
      .expect(201);

    // decrement fail (excede stock)
    await request(app.getHttpServer())
      .post(`/api/events/${eventId}/ticket-types/${typeId}/decrement-stock?qty=5`)
      .expect(400);
  });

  it('GET /api/events/:id -> 200 & 404', async () => {
    const list = await request(app.getHttpServer()).get('/api/events').expect(200);
    const id = list.body[0]._id as string;

    await request(app.getHttpServer()).get(`/api/events/${id}`).expect(200);
    await request(app.getHttpServer()).get(`/api/events/66f5e2b2f0f0f0f0f0f0f0f0`).expect(404);
  });
});

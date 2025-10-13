/*
// test/app.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../src/app.module';
import { EventsService } from '../src/modules/events/events.service';

describe('EventsController (e2e)', () => {
  let app: INestApplication;
  let eventsService: EventsService;

  // Almacenaremos los IDs creados para limpiarlos después
  const createdEventIds: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Es importante aplicar los mismos pipes globales que en main.ts
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    // Obtenemos una instancia del servicio para limpiar la base de datos
    eventsService = moduleFixture.get<EventsService>(EventsService);
  });

  afterAll(async () => {
    // Limpieza: elimina todos los eventos creados durante las pruebas
    for (const id of createdEventIds) {
      try {
        await eventsService.remove(id);
      } catch (error) {
        // Ignora si el evento ya fue eliminado en alguna prueba
      }
    }
    await app.close();
  });

  describe('/events (POST)', () => {
    it('should create a new event', async () => {
      const createEventDto = {
        title: 'E2E Test Concert',
        description: 'A concert for testing purposes',
        date: '2028-10-10T20:00:00.000Z',
        location: 'Test Stadium',
      };

      const response = await request(app.getHttpServer())
        .post('/api/events')
        .send(createEventDto)
        .expect(201);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          title: 'E2E Test Concert',
          isPublic: true, // Verifica el valor por defecto
        }),
      );

      // Guarda el ID para la limpieza posterior
      createdEventIds.push(response.body.id);
    });

    it('should fail if title is missing', () => {
      return request(app.getHttpServer())
        .post('/api/events')
        .send({
          date: '2028-10-10T20:00:00.000Z',
          location: 'Test Stadium',
        })
        .expect(400); // Bad Request por la validación del DTO
    });
  });

  describe('/events (GET)', () => {
    it('should return an array of events', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/events')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });
  });

  describe('/events/:id (GET, PATCH, DELETE)', () => {
    let eventId: string;

    // Antes de las pruebas de este bloque, crea un evento para usarlo
    beforeAll(async () => {
      const createEventDto = {
        title: 'Event to be modified',
        date: '2029-11-11T20:00:00.000Z',
        location: 'Another Stadium',
      };
      const response = await request(app.getHttpServer())
        .post('/api/events')
        .send(createEventDto);

      eventId = response.body.id;
      createdEventIds.push(eventId);
    });

    it('should get a single event by id', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/events/${eventId}`)
        .expect(200);

      expect(response.body.id).toBe(eventId);
      expect(response.body.title).toBe('Event to be modified');
    });

    it('should update an event', async () => {
      const updateDto = { title: 'Updated Event Title' };
      const response = await request(app.getHttpServer())
        .patch(`/api/events/${eventId}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.title).toBe('Updated Event Title');
    });

    it('should delete an event', async () => {
      await request(app.getHttpServer())
        .delete(`/api/events/${eventId}`)
        .expect(204); // No Content

      // Verifica que el evento ya no existe
      await request(app.getHttpServer())
        .get(`/api/events/${eventId}`)
        .expect(404); // Not Found
    });
  });
});
*/

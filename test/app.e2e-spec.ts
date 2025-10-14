import { Test, TestingModule } from '@nestjs/testing';
import {
  INestApplication,
  ValidationPipe,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource } from 'typeorm';
import { SeedService } from '../src/modules/seed/seed.service';
import { EventStatus } from '../src/modules/events/enums/event-status.enum';
import { CreateUserDto } from 'src/modules/users/dtos/create-user.dto';

async function cleanDatabase(dataSource: DataSource) {
  const entities = dataSource.entityMetadatas;
  const queryRunner = dataSource.createQueryRunner();

  await queryRunner.connect();
  await queryRunner.startTransaction();
  try {
    for (const entity of entities) {
      await queryRunner.query(
        `TRUNCATE TABLE "${entity.tableName}" RESTART IDENTITY CASCADE;`,
      );
    }
    await queryRunner.commitTransaction();
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
  }
}

describe('App E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let httpServer: any;

  const tokens = {
    admin: '',
    organizer: '',
    organizer2: '',
    buyer: '',
  };

  const testData = {
    permissionId: '',
    roleId: '',
    userId: '',
    venueId: '',
    categoryId: '',
    eventId: '',
    ticketTypeId: '',
    purchaseId: '',
    ticketCode: '',
    organizer2EventId: '',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    );
    app.useGlobalInterceptors(
      new ClassSerializerInterceptor(app.get(Reflector)),
    );

    await app.init();
    dataSource = app.get(DataSource);
    httpServer = app.getHttpServer();

    await cleanDatabase(dataSource);

    const seedService = app.get(SeedService);
    await seedService.seed();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Authentication Module', () => {
    it('should login Admin', () =>
      request(httpServer)
        .post('/api/auth/login')
        .send({ email: 'admin@tickethub.com', password: 'Password123!' })
        .expect(200)
        .then((res) => {
          expect(res.body.access_token).toBeDefined();
          tokens.admin = res.body.access_token;
        }));

    it('should login Organizer 1', () =>
      request(httpServer)
        .post('/api/auth/login')
        .send({ email: 'organizer@tickethub.com', password: 'Password123!' })
        .expect(200)
        .then((res) => {
          expect(res.body.access_token).toBeDefined();
          tokens.organizer = res.body.access_token;
        }));

    it('should login Organizer 2', () =>
      request(httpServer)
        .post('/api/auth/login')
        .send({ email: 'maria.events@tickethub.com', password: 'Password123!' })
        .expect(200)
        .then((res) => {
          expect(res.body.access_token).toBeDefined();
          tokens.organizer2 = res.body.access_token;
        }));

    it('should login Buyer', () =>
      request(httpServer)
        .post('/api/auth/login')
        .send({ email: 'buyer@tickethub.com', password: 'Password123!' })
        .expect(200)
        .then((res) => {
          expect(res.body.access_token).toBeDefined();
          tokens.buyer = res.body.access_token;
        }));

    it('should fail to login with wrong password', () =>
      request(httpServer)
        .post('/api/auth/login')
        .send({ email: 'admin@tickethub.com', password: 'WrongPassword!' })
        .expect(400));
  });

  describe('2. Admin-Only Management (Permissions, Roles, Users)', () => {
    it('should forbid Buyer from accessing Permissions', () =>
      request(httpServer)
        .get('/api/permissions')
        .set('Authorization', `Bearer ${tokens.buyer}`)
        .expect(403));

    it('Admin should create a new Permission', () =>
      request(httpServer)
        .post('/api/permissions')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ name: 'E2E_TEST_PERMISSION', description: 'Test permission' })
        .expect(201)
        .then((res) => {
          expect(res.body.name).toBe('E2E_TEST_PERMISSION');
          testData.permissionId = res.body.id;
        }));

    it('Admin should get the new Permission by ID', () =>
      request(httpServer)
        .get(`/api/permissions/${testData.permissionId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(200)
        .then((res) => {
          expect(res.body.name).toBe('E2E_TEST_PERMISSION');
        }));

    it('Admin should fail to create a Permission with a duplicate name', () =>
      request(httpServer)
        .post('/api/permissions')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ name: 'E2E_TEST_PERMISSION' })
        .expect(409));

    it('Admin should create a new Role with the new Permission', () =>
      request(httpServer)
        .post('/api/roles')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({
          name: 'E2E_TEST_ROLE',
          description: 'Test role',
          permissionIds: [testData.permissionId],
        })
        .expect(201)
        .then((res) => {
          expect(res.body.name).toBe('E2E_TEST_ROLE');
          expect(res.body.permissionIds).toContain(testData.permissionId);
          testData.roleId = res.body.id;
        }));

    it('Admin should create a new User with the new Role', () => {
      const newUser: CreateUserDto = {
        firstName: 'E2E',
        lastName: 'User',
        email: 'e2e.user@test.com',
        password: 'Password123!',
        roleIds: [testData.roleId],
      };
      return request(httpServer)
        .post('/api/users')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send(newUser)
        .expect(201)
        .then((res) => {
          expect(res.body.email).toBe('e2e.user@test.com');
          expect(res.body.roleIds).toContain(testData.roleId);
          testData.userId = res.body.id;
        });
    });

    it('Admin should update the user', () =>
      request(httpServer)
        .patch(`/api/users/${testData.userId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ firstName: 'UpdatedE2E' })
        .expect(200)
        .then((res) => {
          expect(res.body.firstName).toBe('UpdatedE2E');
        }));

    it('Admin should fail to delete a Role that is in use', () =>
      request(httpServer)
        .delete(`/api/roles/${testData.roleId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(409));

    it('Admin should delete the new User', () =>
      request(httpServer)
        .delete(`/api/users/${testData.userId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(204));

    it('Admin should now be able to delete the Role', () =>
      request(httpServer)
        .delete(`/api/roles/${testData.roleId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(204));

    it('Admin should delete the new Permission', () =>
      request(httpServer)
        .delete(`/api/permissions/${testData.permissionId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(204));
  });

  describe('3. Venues and Categories Management', () => {
    it('Organizer should be forbidden from creating a Venue', () =>
      request(httpServer)
        .post('/api/venues')
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .send({
          name: 'Forbidden Venue',
          address: '123 No St',
          city: 'No City',
          maxCapacity: 100,
        })
        .expect(403));

    it('Admin should create a Venue', () =>
      request(httpServer)
        .post('/api/venues')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({
          name: 'E2E Test Venue',
          address: '123 E2E Street',
          city: 'Test City',
          maxCapacity: 100,
        })
        .expect(201)
        .then((res) => {
          testData.venueId = res.body.id;
        }));

    it('Admin should create an Event Category', () =>
      request(httpServer)
        .post('/api/event-categories')
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ name: 'E2E Test Category', description: 'For E2E testing' })
        .expect(201)
        .then((res) => {
          testData.categoryId = res.body.id;
        }));
  });

  describe('4. Full Event Lifecycle and Purchase Flow', () => {
    it('Organizer 1 should create an Event', () =>
      request(httpServer)
        .post('/api/events')
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .send({
          title: 'E2E Grand Finale',
          date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          categoryId: testData.categoryId,
          venueId: testData.venueId,
        })
        .expect(201)
        .then((res) => {
          expect(res.body.status).toBe(EventStatus.DRAFT);
          testData.eventId = res.body.id;
        }));

    it('Buyer should NOT see the DRAFT event', () =>
      request(httpServer)
        .get(`/api/events/${testData.eventId}`)
        .set('Authorization', `Bearer ${tokens.buyer}`)
        .expect(403));

    it('Organizer 1 should add a Ticket Type to their event', () =>
      request(httpServer)
        .post(`/api/events/${testData.eventId}/ticket-types`)
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .send({ name: 'E2E General', price: 25, quantity: 5 })
        .expect(201)
        .then((res) => {
          testData.ticketTypeId = res.body.id;
        }));

    it('Organizer 2 should be forbidden from adding a ticket type to Organizer 1s event', () =>
      request(httpServer)
        .post(`/api/events/${testData.eventId}/ticket-types`)
        .set('Authorization', `Bearer ${tokens.organizer2}`)
        .send({ name: 'Intruder Ticket', price: 99, quantity: 10 })
        .expect(403));

    it('Organizer 1 should FAIL to approve their own event', () =>
      request(httpServer)
        .patch(`/api/events/${testData.eventId}/status`)
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .send({ status: EventStatus.ACTIVE })
        .expect(403));

    it('Admin should approve the event', () =>
      request(httpServer)
        .patch(`/api/events/${testData.eventId}/status`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .send({ status: EventStatus.ACTIVE })
        .expect(200)
        .then((res) => {
          expect(res.body.status).toBe(EventStatus.ACTIVE);
        }));

    it('Buyer should now see the ACTIVE event', () =>
      request(httpServer)
        .get(`/api/events/${testData.eventId}`)
        .set('Authorization', `Bearer ${tokens.buyer}`)
        .expect(200)
        .then((res) => {
          expect(res.body.title).toBe('E2E Grand Finale');
        }));

    it('Buyer should purchase 2 tickets', () =>
      request(httpServer)
        .post('/api/purchases')
        .set('Authorization', `Bearer ${tokens.buyer}`)
        .send({
          eventId: testData.eventId,
          ticketTypeId: testData.ticketTypeId,
          quantity: 2,
        })
        .expect(201)
        .then((res) => {
          expect(res.body.tickets).toHaveLength(2);
          testData.purchaseId = res.body.id;
          testData.ticketCode = res.body.tickets[0].ticketCode;
        }));

    it('Organizer 1 should see ticket quantity reduced to 3', () =>
      request(httpServer)
        .get(`/api/events/${testData.eventId}/ticket-types`)
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .expect(200)
        .then((res) => {
          const ticketType = res.body.find(
            (tt) => tt.id === testData.ticketTypeId,
          );
          expect(ticketType.quantity).toBe(3);
        }));

    it('Buyer should fail to purchase more tickets than available', () =>
      request(httpServer)
        .post('/api/purchases')
        .set('Authorization', `Bearer ${tokens.buyer}`)
        .send({
          eventId: testData.eventId,
          ticketTypeId: testData.ticketTypeId,
          quantity: 4,
        })
        .expect(400));

    it('Buyer should see their purchase in their history', () =>
      request(httpServer)
        .get('/api/purchases')
        .set('Authorization', `Bearer ${tokens.buyer}`)
        .expect(200)
        .then((res) => {
          expect(res.body).toBeInstanceOf(Array);
          expect(res.body.some((p) => p.event.id === testData.eventId)).toBe(
            true,
          );
        }));

    it('Organizer 1 should validate one ticket', () =>
      request(httpServer)
        .post(`/api/tickets/validate/${testData.ticketCode}`)
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .expect(200)
        .then((res) => {
          expect(res.body.isValidated).toBe(true);
        }));

    it('Organizer 1 should fail to validate the same ticket again', () =>
      request(httpServer)
        .post(`/api/tickets/validate/${testData.ticketCode}`)
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .expect(400));

    it('Organizer 1 should fail to delete an event that has purchases', () =>
      request(httpServer)
        .delete(`/api/events/${testData.eventId}`)
        .set('Authorization', `Bearer ${tokens.organizer}`)
        .expect(400));

    it('Admin should be able to delete the event even with purchases', () =>
      request(httpServer)
        .delete(`/api/events/${testData.eventId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(204));

    it('Admin should fail to delete a venue that has events associated', async () => {
      const eventResponse = await request(httpServer)
        .post('/api/events')
        .set('Authorization', `Bearer ${tokens.organizer2}`)
        .send({
          title: 'Event for Venue Deletion Test',
          date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          categoryId: testData.categoryId,
          venueId: testData.venueId,
        });
      testData.organizer2EventId = eventResponse.body.id;

      await request(httpServer)
        .delete(`/api/venues/${testData.venueId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(409);
    });

    it('Admin should be able to delete the venue after deleting the associated event', async () => {
      await request(httpServer)
        .delete(`/api/events/${testData.organizer2EventId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(204);

      await request(httpServer)
        .delete(`/api/venues/${testData.venueId}`)
        .set('Authorization', `Bearer ${tokens.admin}`)
        .expect(204);
    });
  });
});

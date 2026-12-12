import 'dotenv/config';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/presentation/app';
import { prisma } from '../../src/infrastructure/db/prismaClient';
import { JwtTokenService } from '../../src/infrastructure/security/JwtTokenService';

describe('Events Integration (Neon PostgreSQL)', () => {
  const app = createApp();
  const suffix = Date.now();
  const adminEmail = `evt-admin-${suffix}@example.com`;
  const userEmail = `evt-user-${suffix}@example.com`;
  const createdEventCodes: string[] = [];

  let adminToken = '';
  let userToken = '';

  beforeAll(async () => {
    await prisma.$connect();

    const adminUser = await prisma.user.create({
      data: {
        name: 'Events Integration Admin',
        email: adminEmail,
        passwordHash: 'not-used-in-jwt-test',
        role: 'ADMIN',
      },
    });
    const regularUser = await prisma.user.create({
      data: {
        name: 'Events Integration User',
        email: userEmail,
        passwordHash: 'not-used-in-jwt-test',
        role: 'USER',
      },
    });

    const tokenService = new JwtTokenService(
      process.env.JWT_SECRET || 'dev-secret-change-me',
      '1h'
    );
    adminToken = tokenService.sign({
      userId: adminUser.id,
      email: adminUser.email,
      role: 'ADMIN',
    });
    userToken = tokenService.sign({
      userId: regularUser.id,
      email: regularUser.email,
      role: 'USER',
    });
  });

  afterAll(async () => {
    if (createdEventCodes.length > 0) {
      await prisma.event.deleteMany({
        where: { eventCode: { in: createdEventCodes } },
      });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, userEmail] } },
    });
    await prisma.$disconnect();
  });

  it('creates an event in PostgreSQL as ADMIN and rejects USER (403) or duplicate eventCode (409)', async () => {
    const eventCode = `INT-${suffix}-A`;
    createdEventCodes.push(eventCode);

    const userRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode,
        name: 'Neon Rock Concert',
        venue: 'Madison Arena',
        category: 'concert',
        dateTime: '2027-08-20T19:30:00.000Z',
        ticketPrice: 75.5,
        seatsAvailable: 100,
      });
    expect(userRes.status).toBe(403);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: eventCode.toLowerCase(),
        name: 'Neon Rock Concert',
        venue: 'Madison Arena',
        category: 'Concert',
        dateTime: '2027-08-20T19:30:00.000Z',
        ticketPrice: 75.5,
        seatsAvailable: 100,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body).toMatchObject({
      eventCode,
      name: 'Neon Rock Concert',
      venue: 'Madison Arena',
      category: 'concert',
      ticketPrice: 75.5,
      seatsAvailable: 100,
    });

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode,
        name: 'Duplicate Code Concert',
        venue: 'Other Venue',
        category: 'concert',
        dateTime: '2027-09-01T19:30:00.000Z',
        ticketPrice: 50,
        seatsAvailable: 50,
      });
    expect(dupRes.status).toBe(409);
  });

  it('lists only upcoming events via GET /api/events and searches by name, venue, category, date range, and price range', async () => {
    const pastCode = `INT-${suffix}-PAST`;
    const upcomingCode = `INT-${suffix}-UP`;
    createdEventCodes.push(pastCode, upcomingCode);

    await prisma.event.createMany({
      data: [
        {
          eventCode: pastCode,
          name: 'Past Jazz Night',
          venue: 'Old Club',
          category: 'concert',
          dateTime: new Date('2020-01-01T18:00:00.000Z'),
          ticketPrice: 40,
          seatsAvailable: 20,
        },
        {
          eventCode: upcomingCode,
          name: 'Future Symphony Gala',
          venue: 'Symphony Hall',
          category: 'theatre',
          dateTime: new Date('2028-05-10T19:00:00.000Z'),
          ticketPrice: 150,
          seatsAvailable: 80,
        },
      ],
    });

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    const listedCodes = (listRes.body as Array<{ eventCode: string }>).map(
      (e) => e.eventCode
    );
    expect(listedCodes).toContain(upcomingCode);
    expect(listedCodes).not.toContain(pastCode);

    const searchRes = await request(app)
      .get('/api/events/search')
      .query({
        name: 'Symphony',
        venue: 'Hall',
        category: 'theatre',
        startDate: '2028-01-01T00:00:00.000Z',
        endDate: '2028-12-31T23:59:59.000Z',
        minPrice: '100',
        maxPrice: '200',
      })
      .set('Authorization', `Bearer ${userToken}`);

    expect(searchRes.status).toBe(200);
    expect(
      (searchRes.body as Array<{ eventCode: string }>).some(
        (e) => e.eventCode === upcomingCode
      )
    ).toBe(true);
    expect(
      (searchRes.body as Array<{ eventCode: string }>).some(
        (e) => e.eventCode === pastCode
      )
    ).toBe(false);
  });

  it('updates event, adds seats atomically, enforces unique eventCode on update, and deletes event as ADMIN', async () => {
    const code1 = `INT-${suffix}-UPD1`;
    const code2 = `INT-${suffix}-UPD2`;
    createdEventCodes.push(code1, code2);

    const [ev1, ev2] = await Promise.all([
      prisma.event.create({
        data: {
          eventCode: code1,
          name: 'Original Sports Match',
          venue: 'City Stadium',
          category: 'sports',
          dateTime: new Date('2028-07-01T17:00:00.000Z'),
          ticketPrice: 60,
          seatsAvailable: 50,
        },
      }),
      prisma.event.create({
        data: {
          eventCode: code2,
          name: 'Second Event',
          venue: 'North Arena',
          category: 'sports',
          dateTime: new Date('2028-07-02T17:00:00.000Z'),
          ticketPrice: 70,
          seatsAvailable: 30,
        },
      }),
    ]);

    const collisionRes = await request(app)
      .put(`/api/events/${ev1.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: ev2.eventCode });
    expect(collisionRes.status).toBe(409);

    const updateRes = await request(app)
      .put(`/api/events/${ev1.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: code1, name: 'Championship Match', ticketPrice: 85 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body).toMatchObject({
      name: 'Championship Match',
      ticketPrice: 85,
    });

    const addSeatsRes = await request(app)
      .post(`/api/events/${ev1.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.seatsAvailable).toBe(100);

    const deleteRes = await request(app)
      .delete(`/api/events/${ev1.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);

    const deletedInDb = await prisma.event.findUnique({ where: { id: ev1.id } });
    expect(deletedInDb).toBeNull();
  });
});

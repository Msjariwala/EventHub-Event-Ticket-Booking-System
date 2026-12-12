import 'dotenv/config';
import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../src/presentation/app';
import { prisma } from '../../src/infrastructure/db/prismaClient';
import { JwtTokenService } from '../../src/infrastructure/security/JwtTokenService';

describe('Bookings Integration (Neon PostgreSQL)', () => {
  const app = createApp();
  const suffix = Date.now();
  const user1Email = `bkg-user1-${suffix}@example.com`;
  const user2Email = `bkg-user2-${suffix}@example.com`;
  const createdEventCodes: string[] = [];

  let user1Id = '';
  let user1Token = '';
  let user2Token = '';

  beforeAll(async () => {
    await prisma.$connect();

    const [u1, u2] = await Promise.all([
      prisma.user.create({
        data: {
          name: 'Booking User One',
          email: user1Email,
          passwordHash: 'not-used-in-jwt-test',
          role: 'USER',
        },
      }),
      prisma.user.create({
        data: {
          name: 'Booking User Two',
          email: user2Email,
          passwordHash: 'not-used-in-jwt-test',
          role: 'USER',
        },
      }),
    ]);

    user1Id = u1.id;
    const tokenService = new JwtTokenService(
      process.env.JWT_SECRET || 'dev-secret-change-me',
      '1h'
    );
    user1Token = tokenService.sign({
      userId: u1.id,
      email: u1.email,
      role: 'USER',
    });
    user2Token = tokenService.sign({
      userId: u2.id,
      email: u2.email,
      role: 'USER',
    });
  });

  afterAll(async () => {
    if (createdEventCodes.length > 0) {
      await prisma.booking.deleteMany({
        where: { event: { eventCode: { in: createdEventCodes } } },
      });
      await prisma.event.deleteMany({
        where: { eventCode: { in: createdEventCodes } },
      });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [user1Email, user2Email] } },
    });
    await prisma.$disconnect();
  });

  it('books tickets in PostgreSQL, decrements seatsAvailable, and snapshots totalPrice', async () => {
    const eventCode = `BKG-${suffix}-1`;
    createdEventCodes.push(eventCode);

    const event = await prisma.event.create({
      data: {
        eventCode,
        name: 'Neon Tech Conf',
        venue: 'Grand Arena',
        category: 'conference',
        dateTime: new Date('2028-06-15T18:00:00.000Z'),
        ticketPrice: 49.99,
        seatsAvailable: 10,
      },
    });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId: user1Id,
      eventId: event.id,
      tickets: 3,
      totalPrice: 149.97,
      status: 'CONFIRMED',
    });

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(updatedEvent?.seatsAvailable).toBe(7);

    // Ensure user2Token is referenced cleanly for upcoming ownership tests
    expect(user2Token).toBeTruthy();
  });

  it('rejects past-event and overbooking requests without modifying seatsAvailable', async () => {
    const pastCode = `BKG-${suffix}-PAST`;
    const lowSeatsCode = `BKG-${suffix}-LOW`;
    createdEventCodes.push(pastCode, lowSeatsCode);

    const [pastEvent, lowSeatsEvent] = await Promise.all([
      prisma.event.create({
        data: {
          eventCode: pastCode,
          name: 'Past Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: new Date('2020-01-01T18:00:00.000Z'),
          ticketPrice: 30,
          seatsAvailable: 10,
        },
      }),
      prisma.event.create({
        data: {
          eventCode: lowSeatsCode,
          name: 'Limited Show',
          venue: 'Small Stage',
          category: 'theatre',
          dateTime: new Date('2028-08-01T19:00:00.000Z'),
          ticketPrice: 40,
          seatsAvailable: 2,
        },
      }),
    ]);

    const pastRes = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(400);

    const overRes = await request(app)
      .post(`/api/events/${lowSeatsEvent.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 3 });
    expect(overRes.status).toBe(409);

    const unchanged = await prisma.event.findUnique({
      where: { id: lowSeatsEvent.id },
    });
    expect(unchanged?.seatsAvailable).toBe(2);
  });

  it('lists user bookings, enforces owner-only cancel, restores seats, prevents double cancel, and preserves totalPrice snapshot', async () => {
    const eventCode = `BKG-${suffix}-CXL`;
    createdEventCodes.push(eventCode);

    const event = await prisma.event.create({
      data: {
        eventCode,
        name: 'Symphony Evening',
        venue: 'Royal Theatre',
        category: 'theatre',
        dateTime: new Date('2028-10-10T19:00:00.000Z'),
        ticketPrice: 100,
        seatsAvailable: 20,
      },
    });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ tickets: 4 });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.id as string;

    // Simulate admin changing ticketPrice later; booked totalPrice must stay 400
    await prisma.event.update({
      where: { id: event.id },
      data: { ticketPrice: 250 },
    });

    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${user1Token}`);
    expect(myBookingsRes.status).toBe(200);
    const matched = (
      myBookingsRes.body as Array<{
        id: string;
        totalPrice: number;
        status: string;
      }>
    ).find((b) => b.id === bookingId);
    expect(matched).toMatchObject({
      id: bookingId,
      totalPrice: 400,
      status: 'CONFIRMED',
    });

    // Another user cannot cancel user1's booking
    const nonOwnerCancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user2Token}`);
    expect(nonOwnerCancelRes.status).toBe(403);

    // Owner cancels booking -> seats restored to 20
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('CANCELLED');

    const restoredEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(restoredEvent?.seatsAvailable).toBe(20);

    // Cannot cancel twice
    const doubleCancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user1Token}`);
    expect(doubleCancelRes.status).toBe(409);
  });

  it('prevents overbooking under concurrent booking requests on limited seats', async () => {
    const eventCode = `BKG-${suffix}-RACE`;
    createdEventCodes.push(eventCode);

    const event = await prisma.event.create({
      data: {
        eventCode,
        name: 'High Demand Show',
        venue: 'Intimate Hall',
        category: 'concert',
        dateTime: new Date('2028-11-15T19:00:00.000Z'),
        ticketPrice: 75,
        seatsAvailable: 4,
      },
    });

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ tickets: 3 }),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const updatedEvent = await prisma.event.findUnique({
      where: { id: event.id },
    });
    expect(updatedEvent?.seatsAvailable).toBe(1);
  });
});

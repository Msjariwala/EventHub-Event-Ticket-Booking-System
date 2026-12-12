import express from 'express';
import request from 'supertest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService';
import { createAuthenticateMiddleware } from '../../../src/presentation/middlewares/authMiddleware';
import { errorHandler } from '../../../src/presentation/middlewares/errorHandler';
import { BookingController } from '../../../src/presentation/controllers/BookingController';
import {
  createBookingRouter,
  createEventBookingRouter,
} from '../../../src/presentation/routes/bookingRoutes';
import { BookingService } from '../../../src/services/BookingService';

describe('Booking Routes (HTTP)', () => {
  const tokenService = new JwtTokenService('test-booking-route-secret', '1h');
  const userToken = tokenService.sign({
    userId: 'user-1',
    email: 'alice@example.com',
    role: 'USER',
  });

  const eventId = '550e8400-e29b-41d4-a716-446655440000';
  const bookingId = '660e8400-e29b-41d4-a716-446655440001';

  let bookingServiceMock: {
    bookTickets: ReturnType<typeof vi.fn>;
    getUserBookings: ReturnType<typeof vi.fn>;
    cancelBooking: ReturnType<typeof vi.fn>;
  };
  let app: express.Express;

  const sampleBookingResponse = {
    id: bookingId,
    userId: 'user-1',
    eventId,
    tickets: 2,
    totalPrice: 99.98,
    status: 'CONFIRMED',
    bookedAt: '2026-12-11T12:00:00.000Z',
    event: {
      id: eventId,
      eventCode: 'CONF-2027',
      name: 'Tech Summit 2027',
      venue: 'Grand Hall',
      category: 'conference',
      dateTime: '2027-06-15T18:00:00.000Z',
      ticketPrice: 49.99,
      seatsAvailable: 48,
      createdAt: '2026-12-10T10:00:00.000Z',
      updatedAt: '2026-12-11T12:00:00.000Z',
    },
  };

  beforeEach(() => {
    bookingServiceMock = {
      bookTickets: vi.fn(),
      getUserBookings: vi.fn(),
      cancelBooking: vi.fn(),
    };

    const authenticate = createAuthenticateMiddleware(tokenService);
    const controller = new BookingController(
      bookingServiceMock as unknown as BookingService
    );

    app = express();
    app.use(express.json());
    app.use('/api/events', createEventBookingRouter(controller, authenticate));
    app.use('/api/bookings', createBookingRouter(controller, authenticate));
    app.use(errorHandler);
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets and returns 201 for an authenticated user', async () => {
      bookingServiceMock.bookTickets.mockResolvedValue(sampleBookingResponse);

      const response = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(response.status).toBe(201);
      expect(response.body).toEqual(sampleBookingResponse);
      expect(bookingServiceMock.bookTickets).toHaveBeenCalledWith(
        'user-1',
        eventId,
        2
      );
    });

    it('returns 401 when unauthenticated and 400 on invalid UUID or ticket count', async () => {
      const unauthRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .send({ tickets: 2 });
      expect(unauthRes.status).toBe(401);

      const badIdRes = await request(app)
        .post('/api/events/not-a-uuid/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });
      expect(badIdRes.status).toBe(400);

      const badTicketsRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 0 });
      expect(badTicketsRes.status).toBe(400);

      expect(bookingServiceMock.bookTickets).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns 200 with user bookings when authenticated and 401 when unauthenticated', async () => {
      const unauthRes = await request(app).get('/api/bookings/me');
      expect(unauthRes.status).toBe(401);

      bookingServiceMock.getUserBookings.mockResolvedValue([
        sampleBookingResponse,
      ]);

      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([sampleBookingResponse]);
      expect(bookingServiceMock.getUserBookings).toHaveBeenCalledWith('user-1');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels booking (200) for authenticated user and rejects 401 or invalid UUID (400)', async () => {
      const unauthRes = await request(app).post(
        `/api/bookings/${bookingId}/cancel`
      );
      expect(unauthRes.status).toBe(401);

      const badIdRes = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badIdRes.status).toBe(400);

      const cancelledResponse = {
        ...sampleBookingResponse,
        status: 'CANCELLED',
      };
      bookingServiceMock.cancelBooking.mockResolvedValue(cancelledResponse);

      const okRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(okRes.status).toBe(200);
      expect(okRes.body).toEqual(cancelledResponse);
      expect(bookingServiceMock.cancelBooking).toHaveBeenCalledWith(
        'user-1',
        bookingId
      );
    });
  });
});

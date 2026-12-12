import express from 'express';
import request from 'supertest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JwtTokenService } from '../../../src/infrastructure/security/JwtTokenService';
import { createAuthenticateMiddleware } from '../../../src/presentation/middlewares/authMiddleware';
import { errorHandler } from '../../../src/presentation/middlewares/errorHandler';
import { EventController } from '../../../src/presentation/controllers/EventController';
import { createEventRouter } from '../../../src/presentation/routes/eventRoutes';
import { EventService } from '../../../src/services/EventService';

describe('Event Routes (HTTP)', () => {
  const tokenService = new JwtTokenService('test-event-route-secret', '1h');
  const adminToken = tokenService.sign({
    userId: 'admin-1',
    email: 'admin@example.com',
    role: 'ADMIN',
  });
  const userToken = tokenService.sign({
    userId: 'user-1',
    email: 'user@example.com',
    role: 'USER',
  });

  let eventServiceMock: {
    createEvent: ReturnType<typeof vi.fn>;
    listUpcomingEvents: ReturnType<typeof vi.fn>;
    searchEvents: ReturnType<typeof vi.fn>;
    updateEvent: ReturnType<typeof vi.fn>;
    deleteEvent: ReturnType<typeof vi.fn>;
    addSeats: ReturnType<typeof vi.fn>;
  };
  let app: express.Express;

  const sampleEventResponse = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    eventCode: 'CONF-2027',
    name: 'Tech Summit 2027',
    venue: 'Grand Hall',
    category: 'conference',
    dateTime: '2027-06-15T18:00:00.000Z',
    ticketPrice: 99.5,
    seatsAvailable: 120,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  };

  beforeEach(() => {
    eventServiceMock = {
      createEvent: vi.fn(),
      listUpcomingEvents: vi.fn(),
      searchEvents: vi.fn(),
      updateEvent: vi.fn(),
      deleteEvent: vi.fn(),
      addSeats: vi.fn(),
    };

    const authenticate = createAuthenticateMiddleware(tokenService);
    const controller = new EventController(
      eventServiceMock as unknown as EventService
    );

    app = express();
    app.use(express.json());
    app.use('/api/events', createEventRouter(controller, authenticate));
    app.use(errorHandler);
  });

  describe('POST /api/events', () => {
    it('creates a new event and returns 201 when authenticated as ADMIN', async () => {
      eventServiceMock.createEvent.mockResolvedValue(sampleEventResponse);

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2027',
          name: 'Tech Summit 2027',
          venue: 'Grand Hall',
          category: 'conference',
          dateTime: '2027-06-15T18:00:00.000Z',
          ticketPrice: 99.5,
          seatsAvailable: 120,
        });

      expect(response.status).toBe(201);
      expect(response.body).toEqual(sampleEventResponse);
      expect(eventServiceMock.createEvent).toHaveBeenCalledWith({
        eventCode: 'CONF-2027',
        name: 'Tech Summit 2027',
        venue: 'Grand Hall',
        category: 'conference',
        dateTime: new Date('2027-06-15T18:00:00.000Z'),
        ticketPrice: 99.5,
        seatsAvailable: 120,
      });
    });

    it('returns 401 when unauthenticated and 403 when authenticated as USER', async () => {
      const unauthRes = await request(app).post('/api/events').send({});
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONF-2027',
          name: 'Tech Summit 2027',
          venue: 'Grand Hall',
          category: 'conference',
          dateTime: '2027-06-15T18:00:00.000Z',
          ticketPrice: 99.5,
          seatsAvailable: 120,
        });
      expect(userRes.status).toBe(403);
      expect(eventServiceMock.createEvent).not.toHaveBeenCalled();
    });

    it('returns 400 VALIDATION_ERROR when request body fails Zod validation', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: '',
          name: 'Tech Summit 2027',
          ticketPrice: -5,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(eventServiceMock.createEvent).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/events', () => {
    it('returns 200 with upcoming events for authenticated users and 401 when unauthenticated', async () => {
      const unauthRes = await request(app).get('/api/events');
      expect(unauthRes.status).toBe(401);

      eventServiceMock.listUpcomingEvents.mockResolvedValue([sampleEventResponse]);
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([sampleEventResponse]);
      expect(eventServiceMock.listUpcomingEvents).toHaveBeenCalledTimes(1);
    });
  });

  describe('GET /api/events/search', () => {
    it('parses search query parameters and returns matching events', async () => {
      eventServiceMock.searchEvents.mockResolvedValue([sampleEventResponse]);

      const response = await request(app)
        .get('/api/events/search')
        .query({
          name: 'Summit',
          venue: 'Grand',
          category: 'conference',
          startDate: '2027-01-01T00:00:00.000Z',
          endDate: '2027-12-31T23:59:59.000Z',
          minPrice: '20',
          maxPrice: '200',
        })
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([sampleEventResponse]);
      expect(eventServiceMock.searchEvents).toHaveBeenCalledWith({
        name: 'Summit',
        venue: 'Grand',
        category: 'conference',
        startDate: new Date('2027-01-01T00:00:00.000Z'),
        endDate: new Date('2027-12-31T23:59:59.000Z'),
        minPrice: 20,
        maxPrice: 200,
      });
    });

    it('returns 400 on invalid query parameters without calling EventService', async () => {
      const response = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '-5' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(eventServiceMock.searchEvents).not.toHaveBeenCalled();
    });

    it('treats date-only endDate query string as end of day (23:59:59.999Z)', async () => {
      eventServiceMock.searchEvents.mockResolvedValue([sampleEventResponse]);

      const response = await request(app)
        .get('/api/events/search')
        .query({ endDate: '2027-06-15' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(eventServiceMock.searchEvents).toHaveBeenCalledWith({
        endDate: new Date('2027-06-15T23:59:59.999Z'),
      });
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates event for ADMIN and rejects USER (403) or invalid UUID (400)', async () => {
      const updated = { ...sampleEventResponse, name: 'Summit v2' };
      eventServiceMock.updateEvent.mockResolvedValue(updated);

      const userRes = await request(app)
        .put(`/api/events/${sampleEventResponse.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Summit v2' });
      expect(userRes.status).toBe(403);

      const badIdRes = await request(app)
        .put('/api/events/not-a-uuid')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Summit v2' });
      expect(badIdRes.status).toBe(400);

      const okRes = await request(app)
        .put(`/api/events/${sampleEventResponse.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Summit v2', ticketPrice: 125 });
      expect(okRes.status).toBe(200);
      expect(okRes.body).toEqual(updated);
      expect(eventServiceMock.updateEvent).toHaveBeenCalledWith(
        sampleEventResponse.id,
        { name: 'Summit v2', ticketPrice: 125 }
      );
    });

    it('returns 400 VALIDATION_ERROR when update body is empty without calling EventService', async () => {
      const response = await request(app)
        .put(`/api/events/${sampleEventResponse.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(eventServiceMock.updateEvent).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes event for ADMIN (200) and rejects USER (403)', async () => {
      eventServiceMock.deleteEvent.mockResolvedValue(undefined);

      const userRes = await request(app)
        .delete(`/api/events/${sampleEventResponse.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userRes.status).toBe(403);

      const okRes = await request(app)
        .delete(`/api/events/${sampleEventResponse.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body).toEqual({ message: 'Event deleted successfully' });
      expect(eventServiceMock.deleteEvent).toHaveBeenCalledWith(
        sampleEventResponse.id
      );
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats for ADMIN (200), rejects USER (403), and rejects invalid seats (400)', async () => {
      const updated = { ...sampleEventResponse, seatsAvailable: 170 };
      eventServiceMock.addSeats.mockResolvedValue(updated);

      const userRes = await request(app)
        .post(`/api/events/${sampleEventResponse.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(userRes.status).toBe(403);

      const badBodyRes = await request(app)
        .post(`/api/events/${sampleEventResponse.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badBodyRes.status).toBe(400);

      const okRes = await request(app)
        .post(`/api/events/${sampleEventResponse.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(okRes.status).toBe(200);
      expect(okRes.body).toEqual(updated);
      expect(eventServiceMock.addSeats).toHaveBeenCalledWith(
        sampleEventResponse.id,
        50
      );
    });
  });
});

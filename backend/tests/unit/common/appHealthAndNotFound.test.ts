import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { createApp } from '../../../src/presentation/app';

describe('App Health and 404 Fallback', () => {
  const app = createApp();

  it('returns 200 ok on GET /api/health and JSON 404 on unknown routes', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body).toEqual({ status: 'ok' });

    const notFoundRes = await request(app).get('/api/unknown-endpoint');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });
});

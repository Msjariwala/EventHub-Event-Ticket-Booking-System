import request from 'supertest';
import { afterEach, describe, it, expect } from 'vitest';
import { createApp } from '../../../src/presentation/app';

describe('App Health and 404 Fallback', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('returns 200 ok on GET /api/health and JSON 404 on unknown routes', async () => {
    const app = createApp();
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

  it('requires a strong JWT_SECRET when NODE_ENV is production', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;
    expect(() => createApp()).toThrow(/JWT_SECRET/i);

    process.env.JWT_SECRET = 'dev-secret-change-me';
    expect(() => createApp()).toThrow(/JWT_SECRET/i);

    process.env.JWT_SECRET = 'super-strong-production-secret-1234';
    expect(() => createApp()).not.toThrow();
  });

  it('normalizes trailing slashes in CORS_ORIGIN and allows RENDER_EXTERNAL_URL', async () => {
    process.env.CORS_ORIGIN = 'https://eventhub-web.onrender.com/';
    process.env.RENDER_EXTERNAL_URL = 'https://eventhub-api.onrender.com/';

    const app = createApp();
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://eventhub-web.onrender.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://eventhub-web.onrender.com'
    );
  });

  it('allows preflight OPTIONS from deployed Render frontend origin', async () => {
    delete process.env.CORS_ORIGIN;

    const app = createApp();
    const res = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://eventhub-web-7ex3.onrender.com')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://eventhub-web-7ex3.onrender.com'
    );
  });
});

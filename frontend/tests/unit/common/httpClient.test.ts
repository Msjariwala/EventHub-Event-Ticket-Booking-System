import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createHttpClient,
} from '../../../src/infrastructure/api/httpClient';

describe('httpClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends JSON requests with Authorization Bearer header when token is present', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = createHttpClient({
      baseUrl: 'http://localhost:5000/api',
      getToken: () => 'jwt-token-123',
    });

    const result = await client.post<{ status: string }>('/events/1/book', {
      tickets: 2,
    });

    expect(result).toEqual({ status: 'ok' });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:5000/api/events/1/book',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          Authorization: 'Bearer jwt-token-123',
        }),
      })
    );
  });

  it('throws ApiError with status, code, and message when backend returns an error payload', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'CONFLICT',
            message: 'Only 1 seat(s) available for this event',
          },
        }),
        {
          status: 409,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = createHttpClient({ baseUrl: 'http://localhost:5000/api' });

    await expect(
      client.post('/events/1/book', { tickets: 5 })
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'CONFLICT',
      message: 'Only 1 seat(s) available for this event',
    });

    try {
      await client.post('/events/1/book', { tickets: 5 });
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
    }
  });

  it('supports GET, PUT, and DELETE requests and calls onUnauthorized on 401 responses', async () => {
    const onUnauthorized = vi.fn();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: 'e1' }]), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'e1', name: 'Updated' }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { code: 'UNAUTHORIZED', message: 'Invalid token' },
          }),
          { status: 401 }
        )
      );
    vi.stubGlobal('fetch', fetchMock);

    const client = createHttpClient({
      baseUrl: 'http://localhost:5000/api',
      getToken: () => 'jwt-token-123',
      onUnauthorized,
    });

    const events = await client.get<Array<{ id: string }>>('/events');
    expect(events).toEqual([{ id: 'e1' }]);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:5000/api/events',
      expect.objectContaining({ method: 'GET' })
    );

    const updated = await client.put<{ id: string; name: string }>(
      '/events/e1',
      { name: 'Updated' }
    );
    expect(updated).toEqual({ id: 'e1', name: 'Updated' });

    await expect(client.delete('/events/e1')).resolves.toBeUndefined();

    await expect(client.get('/bookings/me')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('normalizes trailing slash in baseUrl, omits Authorization when unauthenticated, and handles non-JSON errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'ok' }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response('Bad Gateway', {
          status: 502,
          statusText: 'Bad Gateway',
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    const client = createHttpClient({
      baseUrl: 'http://localhost:5000/api/',
      getToken: () => null,
    });

    await client.get('/health');
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:5000/api/health',
      expect.objectContaining({
        method: 'GET',
        headers: {},
      })
    );

    await expect(client.get('/events')).rejects.toMatchObject({
      name: 'ApiError',
      status: 502,
      code: 'HTTP_ERROR',
      message: 'Bad Gateway',
    });
  });
});

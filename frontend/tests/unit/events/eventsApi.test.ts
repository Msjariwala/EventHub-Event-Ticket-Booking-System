import { describe, expect, it, vi } from 'vitest';
import { createEventsApi } from '../../../src/infrastructure/api/eventsApi';
import { HttpClient } from '../../../src/infrastructure/api/httpClient';

describe('eventsApi', () => {
  it('fetches upcoming events and builds clean query string for search', async () => {
    const httpClient = {
      get: vi.fn().mockResolvedValue([]),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    } satisfies HttpClient;

    const eventsApi = createEventsApi(httpClient);

    await eventsApi.listUpcoming();
    expect(httpClient.get).toHaveBeenNthCalledWith(1, '/events');

    await eventsApi.search({
      name: 'Live',
      category: 'concert',
      venue: '   ',
      minPrice: '20',
      maxPrice: '100',
    });
    expect(httpClient.get).toHaveBeenNthCalledWith(
      2,
      '/events/search?name=Live&category=concert&minPrice=20&maxPrice=100'
    );
  });

  it('calls create, update, remove, and addSeats endpoints with expected paths and payloads', async () => {
    const httpClient = {
      get: vi.fn(),
      post: vi.fn().mockResolvedValue({ id: 'e1' }),
      put: vi.fn().mockResolvedValue({ id: 'e1' }),
      delete: vi.fn().mockResolvedValue(undefined),
    } satisfies HttpClient;

    const eventsApi = createEventsApi(httpClient);

    const payload = {
      eventCode: 'CONC-1',
      name: 'Rock Show',
      venue: 'Arena',
      category: 'concert',
      dateTime: '2027-06-01T18:00:00.000Z',
      ticketPrice: 50,
      seatsAvailable: 100,
    };

    await eventsApi.create(payload);
    expect(httpClient.post).toHaveBeenNthCalledWith(1, '/events', payload);

    await eventsApi.update('e1', { name: 'Rock Show II' });
    expect(httpClient.put).toHaveBeenCalledWith('/events/e1', {
      name: 'Rock Show II',
    });

    await eventsApi.addSeats('e1', 25);
    expect(httpClient.post).toHaveBeenNthCalledWith(2, '/events/e1/add-seats', {
      seats: 25,
    });

    await eventsApi.remove('e1');
    expect(httpClient.delete).toHaveBeenCalledWith('/events/e1');
  });
});

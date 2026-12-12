import { describe, expect, it, vi } from 'vitest';
import { createBookingsApi } from '../../../src/infrastructure/api/bookingsApi';
import { HttpClient } from '../../../src/infrastructure/api/httpClient';

describe('bookingsApi', () => {
  it('posts ticket reservation to /events/:id/book', async () => {
    const mockBooking = { id: 'b1', tickets: 2, totalPrice: 159.98, status: 'CONFIRMED' };
    const httpClient = {
      get: vi.fn(),
      post: vi.fn().mockResolvedValue(mockBooking),
      put: vi.fn(),
      delete: vi.fn(),
    } satisfies HttpClient;

    const bookingsApi = createBookingsApi(httpClient);
    const result = await bookingsApi.bookTickets('e1', 2);

    expect(httpClient.post).toHaveBeenCalledWith('/events/e1/book', { tickets: 2 });
    expect(result).toEqual(mockBooking);
  });

  it('fetches current user bookings from /bookings/me', async () => {
    const mockList = [{ id: 'b1', status: 'CONFIRMED' }];
    const httpClient = {
      get: vi.fn().mockResolvedValue(mockList),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    } satisfies HttpClient;

    const bookingsApi = createBookingsApi(httpClient);
    const result = await bookingsApi.getMyBookings();

    expect(httpClient.get).toHaveBeenCalledWith('/bookings/me');
    expect(result).toEqual(mockList);
  });

  it('posts cancellation request to /bookings/:id/cancel', async () => {
    const cancelled = { id: 'b1', status: 'CANCELLED' };
    const httpClient = {
      get: vi.fn(),
      post: vi.fn().mockResolvedValue(cancelled),
      put: vi.fn(),
      delete: vi.fn(),
    } satisfies HttpClient;

    const bookingsApi = createBookingsApi(httpClient);
    const result = await bookingsApi.cancelBooking('b1');

    expect(httpClient.post).toHaveBeenCalledWith('/bookings/b1/cancel');
    expect(result).toEqual(cancelled);
  });
});

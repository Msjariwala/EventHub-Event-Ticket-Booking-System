import { BookingItem } from '../../domain/types/booking';
import { HttpClient } from './httpClient';

export interface BookingsApi {
  bookTickets(eventId: string, tickets: number): Promise<BookingItem>;
  getMyBookings(): Promise<BookingItem[]>;
  cancelBooking(bookingId: string): Promise<BookingItem>;
}

/**
 * Bookings API adapter communicating with /api/events/:id/book and /api/bookings endpoints.
 */
export function createBookingsApi(httpClient: HttpClient): BookingsApi {
  return {
    bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
      return httpClient.post<BookingItem>(`/events/${eventId}/book`, {
        tickets,
      });
    },
    getMyBookings(): Promise<BookingItem[]> {
      return httpClient.get<BookingItem[]>('/bookings/me');
    },
    cancelBooking(bookingId: string): Promise<BookingItem> {
      return httpClient.post<BookingItem>(`/bookings/${bookingId}/cancel`);
    },
  };
}

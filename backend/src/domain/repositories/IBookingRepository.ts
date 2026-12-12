import { BookingWithEvent } from '../entities/Booking';

export interface CreateBookingData {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
}

/**
 * Persistence contract for Booking records (Dependency Inversion Principle).
 */
export interface IBookingRepository {
  createBooking(data: CreateBookingData): Promise<BookingWithEvent>;
  findByIdWithEvent(id: string): Promise<BookingWithEvent | null>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  cancelBooking(id: string): Promise<BookingWithEvent>;
}

import { Event } from './Event';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

/**
 * Core Booking domain entity.
 */
export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
}

/**
 * Booking paired with its associated Event snapshot/details.
 */
export interface BookingWithEvent extends Booking {
  event: Event;
}

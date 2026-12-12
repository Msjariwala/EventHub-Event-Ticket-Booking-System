import { BookingWithEvent } from '../domain/entities/Booking';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../domain/errors/DomainError';
import { IBookingRepository } from '../domain/repositories/IBookingRepository';
import { IEventRepository } from '../domain/repositories/IEventRepository';

/**
 * Application service enforcing ticket booking and cancellation business rules.
 * Depends strictly on repository interfaces (Dependency Inversion Principle).
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<BookingWithEvent> {
    const validTickets = this.validateTicketCount(tickets);

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError(`Event with id "${eventId}" not found`);
    }

    const now = new Date();
    this.ensureEventNotStarted(
      event.dateTime,
      now,
      'Cannot book tickets for an event that has already started'
    );

    if (validTickets > event.seatsAvailable) {
      throw new ConflictError(
        `Only ${event.seatsAvailable} seat(s) available for this event`
      );
    }

    return this.bookingRepository.createBooking({
      userId,
      eventId,
      tickets: validTickets,
      totalPrice: this.calculateTotalPrice(event.ticketPrice, validTickets),
      bookedAt: now,
    });
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(
    userId: string,
    bookingId: string
  ): Promise<BookingWithEvent> {
    const booking = await this.bookingRepository.findByIdWithEvent(bookingId);
    if (!booking) {
      throw new NotFoundError(`Booking with id "${bookingId}" not found`);
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (booking.status === 'CANCELLED') {
      throw new ConflictError('Booking is already cancelled');
    }

    this.ensureEventNotStarted(
      booking.event.dateTime,
      new Date(),
      'Cannot cancel a booking after the event has started'
    );

    return this.bookingRepository.cancelBooking(bookingId);
  }

  private validateTicketCount(tickets: unknown): number {
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError(
        'Number of tickets must be a whole number of at least 1'
      );
    }
    return tickets;
  }

  private ensureEventNotStarted(
    eventDateTime: Date,
    now: Date,
    errorMessage: string
  ): void {
    if (eventDateTime <= now) {
      throw new ValidationError(errorMessage);
    }
  }

  private calculateTotalPrice(ticketPrice: number, tickets: number): number {
    return Math.round(ticketPrice * tickets * 100) / 100;
  }
}

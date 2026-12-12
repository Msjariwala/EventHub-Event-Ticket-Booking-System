import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BookingService } from '../../../src/services/BookingService';
import { IBookingRepository } from '../../../src/domain/repositories/IBookingRepository';
import { IEventRepository } from '../../../src/domain/repositories/IEventRepository';
import { Event } from '../../../src/domain/entities/Event';
import { BookingWithEvent } from '../../../src/domain/entities/Booking';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../../src/domain/errors/DomainError';

function createMockBookingRepository() {
  return {
    createBooking: vi.fn(),
    findByIdWithEvent: vi.fn(),
    findByUserId: vi.fn(),
    cancelBooking: vi.fn(),
  };
}

function createMockEventRepository() {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByEventCode: vi.fn(),
    findUpcoming: vi.fn(),
    search: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    hasBookings: vi.fn(),
    addSeats: vi.fn(),
  };
}

describe('BookingService', () => {
  let bookingRepo: ReturnType<typeof createMockBookingRepository>;
  let eventRepo: ReturnType<typeof createMockEventRepository>;
  let bookingService: BookingService;

  const upcomingEvent: Event = {
    id: 'event-1',
    eventCode: 'CONF-2027',
    name: 'Tech Summit 2027',
    venue: 'Grand Hall',
    category: 'conference',
    dateTime: new Date('2027-06-15T18:00:00.000Z'),
    ticketPrice: 49.99,
    seatsAvailable: 50,
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
    updatedAt: new Date('2026-12-10T10:00:00.000Z'),
  };

  beforeEach(() => {
    bookingRepo = createMockBookingRepository();
    eventRepo = createMockEventRepository();
    bookingService = new BookingService(
      bookingRepo as unknown as IBookingRepository,
      eventRepo as unknown as IEventRepository
    );
  });

  describe('bookTickets', () => {
    it('books tickets for an upcoming event and snapshots totalPrice at booking time', async () => {
      vi.useFakeTimers();
      const now = new Date('2026-12-11T12:00:00.000Z');
      vi.setSystemTime(now);

      try {
        const expectedBooking: BookingWithEvent = {
          id: 'booking-1',
          userId: 'user-1',
          eventId: 'event-1',
          tickets: 3,
          totalPrice: 149.97,
          status: 'CONFIRMED',
          bookedAt: now,
          event: { ...upcomingEvent, seatsAvailable: 47 },
        };

        eventRepo.findById.mockResolvedValue(upcomingEvent);
        bookingRepo.createBooking.mockResolvedValue(expectedBooking);

        const result = await bookingService.bookTickets('user-1', 'event-1', 3);

        expect(eventRepo.findById).toHaveBeenCalledWith('event-1');
        expect(bookingRepo.createBooking).toHaveBeenCalledWith({
          userId: 'user-1',
          eventId: 'event-1',
          tickets: 3,
          totalPrice: 149.97,
          bookedAt: now,
        });
        expect(result).toEqual(expectedBooking);
      } finally {
        vi.useRealTimers();
      }
    });

    it('throws ValidationError when ticket count is not a whole number of at least 1', async () => {
      await expect(
        bookingService.bookTickets('user-1', 'event-1', 0)
      ).rejects.toThrow(ValidationError);
      await expect(
        bookingService.bookTickets('user-1', 'event-1', -2)
      ).rejects.toThrow(ValidationError);
      await expect(
        bookingService.bookTickets('user-1', 'event-1', 1.5)
      ).rejects.toThrow(ValidationError);

      expect(eventRepo.findById).not.toHaveBeenCalled();
      expect(bookingRepo.createBooking).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when event does not exist', async () => {
      eventRepo.findById.mockResolvedValue(null);

      await expect(
        bookingService.bookTickets('user-1', 'missing-event', 2)
      ).rejects.toThrow(NotFoundError);

      expect(bookingRepo.createBooking).not.toHaveBeenCalled();
    });

    it('throws ValidationError when event dateTime has already passed', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2027-06-15T18:00:00.000Z'));

      try {
        eventRepo.findById.mockResolvedValue({
          ...upcomingEvent,
          dateTime: new Date('2027-06-15T17:59:59.000Z'),
        });

        await expect(
          bookingService.bookTickets('user-1', 'event-1', 2)
        ).rejects.toThrow(ValidationError);

        expect(bookingRepo.createBooking).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('throws ConflictError when requested tickets exceed seatsAvailable', async () => {
      eventRepo.findById.mockResolvedValue({
        ...upcomingEvent,
        seatsAvailable: 2,
      });

      await expect(
        bookingService.bookTickets('user-1', 'event-1', 3)
      ).rejects.toThrow(ConflictError);

      expect(bookingRepo.createBooking).not.toHaveBeenCalled();
    });
  });

  describe('getUserBookings', () => {
    it('returns bookings belonging to the authenticated user', async () => {
      const bookings: BookingWithEvent[] = [
        {
          id: 'booking-1',
          userId: 'user-1',
          eventId: 'event-1',
          tickets: 2,
          totalPrice: 99.98,
          status: 'CONFIRMED',
          bookedAt: new Date('2026-12-11T12:00:00.000Z'),
          event: upcomingEvent,
        },
      ];
      bookingRepo.findByUserId.mockResolvedValue(bookings);

      const result = await bookingService.getUserBookings('user-1');

      expect(bookingRepo.findByUserId).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(bookings);
    });
  });

  describe('cancelBooking', () => {
    const confirmedBooking: BookingWithEvent = {
      id: 'booking-1',
      userId: 'user-1',
      eventId: 'event-1',
      tickets: 2,
      totalPrice: 99.98,
      status: 'CONFIRMED',
      bookedAt: new Date('2026-12-11T12:00:00.000Z'),
      event: upcomingEvent,
    };

    it('cancels a confirmed booking owned by the user before the event starts', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-12T12:00:00.000Z'));

      try {
        const cancelled: BookingWithEvent = {
          ...confirmedBooking,
          status: 'CANCELLED',
        };
        bookingRepo.findByIdWithEvent.mockResolvedValue(confirmedBooking);
        bookingRepo.cancelBooking.mockResolvedValue(cancelled);

        const result = await bookingService.cancelBooking('user-1', 'booking-1');

        expect(bookingRepo.findByIdWithEvent).toHaveBeenCalledWith('booking-1');
        expect(bookingRepo.cancelBooking).toHaveBeenCalledWith('booking-1');
        expect(result).toEqual(cancelled);
      } finally {
        vi.useRealTimers();
      }
    });

    it('throws NotFoundError when booking does not exist', async () => {
      bookingRepo.findByIdWithEvent.mockResolvedValue(null);

      await expect(
        bookingService.cancelBooking('user-1', 'missing-booking')
      ).rejects.toThrow(NotFoundError);

      expect(bookingRepo.cancelBooking).not.toHaveBeenCalled();
    });

    it('throws ForbiddenError when another user attempts to cancel the booking', async () => {
      bookingRepo.findByIdWithEvent.mockResolvedValue(confirmedBooking);

      await expect(
        bookingService.cancelBooking('other-user', 'booking-1')
      ).rejects.toThrow(ForbiddenError);

      expect(bookingRepo.cancelBooking).not.toHaveBeenCalled();
    });

    it('throws ConflictError when attempting to cancel an already cancelled booking', async () => {
      bookingRepo.findByIdWithEvent.mockResolvedValue({
        ...confirmedBooking,
        status: 'CANCELLED',
      });

      await expect(
        bookingService.cancelBooking('user-1', 'booking-1')
      ).rejects.toThrow(ConflictError);

      expect(bookingRepo.cancelBooking).not.toHaveBeenCalled();
    });

    it('throws ValidationError when cancelling after the event has already started', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2027-06-15T18:00:00.000Z'));

      try {
        bookingRepo.findByIdWithEvent.mockResolvedValue({
          ...confirmedBooking,
          event: {
            ...upcomingEvent,
            dateTime: new Date('2027-06-15T18:00:00.000Z'),
          },
        });

        await expect(
          bookingService.cancelBooking('user-1', 'booking-1')
        ).rejects.toThrow(ValidationError);

        expect(bookingRepo.cancelBooking).not.toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});

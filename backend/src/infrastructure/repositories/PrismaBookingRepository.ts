import {
  Booking as PrismaBooking,
  Event as PrismaEvent,
  PrismaClient,
} from '@prisma/client';
import { BookingWithEvent } from '../../domain/entities/Booking';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../domain/errors/DomainError';
import {
  CreateBookingData,
  IBookingRepository,
} from '../../domain/repositories/IBookingRepository';

type PrismaBookingWithEvent = PrismaBooking & { event: PrismaEvent };

/**
 * PostgreSQL-backed implementation of IBookingRepository using Prisma ORM.
 * Uses atomic conditional updates inside $transaction to prevent overbooking
 * and double-cancellation under concurrent requests.
 */
export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createBooking(data: CreateBookingData): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: {
          id: data.eventId,
          seatsAvailable: { gte: data.tickets },
          dateTime: { gt: data.bookedAt },
        },
        data: {
          seatsAvailable: { decrement: data.tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: data.eventId } });
        if (!event) {
          throw new NotFoundError(`Event with id "${data.eventId}" not found`);
        }
        if (event.dateTime <= data.bookedAt) {
          throw new ValidationError(
            'Cannot book tickets for an event that has already started'
          );
        }
        throw new ConflictError(
          `Only ${event.seatsAvailable} seat(s) available for this event`
        );
      }

      const created = await tx.booking.create({
        data: {
          userId: data.userId,
          eventId: data.eventId,
          tickets: data.tickets,
          totalPrice: data.totalPrice,
          status: 'CONFIRMED',
          bookedAt: data.bookedAt,
        },
        include: { event: true },
      });

      return this.toDomain(created);
    }, { maxWait: 10000, timeout: 15000 });
  }

  async findByIdWithEvent(id: string): Promise<BookingWithEvent | null> {
    const found = await this.prisma.booking.findUnique({
      where: { id },
      include: { event: true },
    });
    return found ? this.toDomain(found) : null;
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const records = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async cancelBooking(id: string): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const transition = await tx.booking.updateMany({
        where: { id, status: 'CONFIRMED' },
        data: { status: 'CANCELLED' },
      });

      if (transition.count === 0) {
        const existing = await tx.booking.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundError(`Booking with id "${id}" not found`);
        }
        throw new ConflictError('Booking is already cancelled');
      }

      const booking = await tx.booking.findUniqueOrThrow({ where: { id } });
      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      const updatedWithEvent = await tx.booking.findUniqueOrThrow({
        where: { id },
        include: { event: true },
      });

      return this.toDomain(updatedWithEvent);
    }, { maxWait: 10000, timeout: 15000 });
  }

  private toDomain(record: PrismaBookingWithEvent): BookingWithEvent {
    return {
      id: record.id,
      userId: record.userId,
      eventId: record.eventId,
      tickets: record.tickets,
      totalPrice: Number(record.totalPrice),
      status: record.status,
      bookedAt: record.bookedAt,
      event: {
        id: record.event.id,
        eventCode: record.event.eventCode,
        name: record.event.name,
        venue: record.event.venue,
        category: record.event.category,
        dateTime: record.event.dateTime,
        ticketPrice: Number(record.event.ticketPrice),
        seatsAvailable: record.event.seatsAvailable,
        createdAt: record.event.createdAt,
        updatedAt: record.event.updatedAt,
      },
    };
  }
}

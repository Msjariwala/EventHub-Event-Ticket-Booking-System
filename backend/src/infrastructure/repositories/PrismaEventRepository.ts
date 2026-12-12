import { Event as PrismaEvent, Prisma, PrismaClient } from '@prisma/client';
import { Event } from '../../domain/entities/Event';
import {
  CreateEventData,
  EventSearchCriteria,
  IEventRepository,
  UpdateEventData,
} from '../../domain/repositories/IEventRepository';

/**
 * PostgreSQL-backed implementation of IEventRepository using Prisma ORM.
 * Uses parameterized Prisma queries to prevent SQL injection.
 */
export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateEventData): Promise<Event> {
    const created = await this.prisma.event.create({
      data: {
        eventCode: data.eventCode,
        name: data.name,
        venue: data.venue,
        category: data.category,
        dateTime: data.dateTime,
        ticketPrice: data.ticketPrice,
        seatsAvailable: data.seatsAvailable,
      },
    });
    return this.toDomain(created);
  }

  async findById(id: string): Promise<Event | null> {
    const found = await this.prisma.event.findUnique({ where: { id } });
    return found ? this.toDomain(found) : null;
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    const found = await this.prisma.event.findUnique({
      where: { eventCode },
    });
    return found ? this.toDomain(found) : null;
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    const records = await this.prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (criteria.name) {
      where.name = { contains: criteria.name, mode: 'insensitive' };
    }
    if (criteria.venue) {
      where.venue = { contains: criteria.venue, mode: 'insensitive' };
    }
    if (criteria.category) {
      where.category = { equals: criteria.category, mode: 'insensitive' };
    }
    if (criteria.startDate || criteria.endDate) {
      where.dateTime = {
        ...(criteria.startDate ? { gte: criteria.startDate } : {}),
        ...(criteria.endDate ? { lte: criteria.endDate } : {}),
      };
    }
    if (criteria.minPrice !== undefined || criteria.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(criteria.minPrice !== undefined ? { gte: criteria.minPrice } : {}),
        ...(criteria.maxPrice !== undefined ? { lte: criteria.maxPrice } : {}),
      };
    }

    const records = await this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async update(id: string, data: UpdateEventData): Promise<Event> {
    const updated = await this.prisma.event.update({
      where: { id },
      data,
    });
    return this.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }

  async hasBookings(id: string): Promise<boolean> {
    const count = await this.prisma.booking.count({ where: { eventId: id } });
    return count > 0;
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const updated = await this.prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
    return this.toDomain(updated);
  }

  private toDomain(record: PrismaEvent): Event {
    return {
      id: record.id,
      eventCode: record.eventCode,
      name: record.name,
      venue: record.venue,
      category: record.category,
      dateTime: record.dateTime,
      ticketPrice: Number(record.ticketPrice),
      seatsAvailable: record.seatsAvailable,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }
}

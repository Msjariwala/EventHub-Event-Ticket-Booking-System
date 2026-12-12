import { Event } from '../domain/entities/Event';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../domain/errors/DomainError';
import {
  CreateEventData,
  EventSearchCriteria,
  IEventRepository,
  UpdateEventData,
} from '../domain/repositories/IEventRepository';

export type CreateEventInput = CreateEventData;
export type UpdateEventInput = UpdateEventData;

/**
 * Application service managing event catalog, search, and seat inventory.
 * Depends strictly on IEventRepository (Dependency Inversion Principle).
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    const data = this.validateCreateInput(input);
    await this.ensureUniqueEventCode(data.eventCode);
    return this.eventRepository.create(data);
  }

  async listUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(new Date());
  }

  async searchEvents(criteria: EventSearchCriteria): Promise<Event[]> {
    const startDate = this.validateOptional(criteria.startDate, (v) =>
      this.validateDateTime(v)
    );
    const endDate = this.validateOptional(criteria.endDate, (v) =>
      this.validateDateTime(v)
    );
    const minPrice = this.validateOptional(criteria.minPrice, (v) =>
      this.validateTicketPrice(v, true)
    );
    const maxPrice = this.validateOptional(criteria.maxPrice, (v) =>
      this.validateTicketPrice(v, true)
    );

    if (startDate && endDate && startDate > endDate) {
      throw new ValidationError('startDate must be before or equal to endDate');
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ValidationError('minPrice must not exceed maxPrice');
    }

    return this.eventRepository.search({
      name: this.normalizeOptionalText(criteria.name),
      venue: this.normalizeOptionalText(criteria.venue),
      category: this.normalizeOptionalText(criteria.category)?.toLowerCase(),
      startDate,
      endDate,
      minPrice,
      maxPrice,
    });
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    await this.ensureEventExists(id);

    const data = this.buildUpdateData(input);
    if (Object.keys(data).length === 0) {
      throw new ValidationError(
        'At least one field must be provided for update'
      );
    }

    if (data.eventCode) {
      await this.ensureUniqueEventCode(data.eventCode, id);
    }

    return this.eventRepository.update(id, data);
  }

  async deleteEvent(id: string): Promise<void> {
    await this.ensureEventExists(id);

    const hasBookings = await this.eventRepository.hasBookings(id);
    if (hasBookings) {
      throw new ConflictError(
        'Cannot delete an event that already has bookings'
      );
    }

    await this.eventRepository.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const validSeats = this.validateSeatsCount(seats, 1);
    await this.ensureEventExists(id);
    return this.eventRepository.addSeats(id, validSeats);
  }

  private async ensureEventExists(id: string): Promise<Event> {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new NotFoundError(`Event with id "${id}" not found`);
    }
    return existingEvent;
  }

  private async ensureUniqueEventCode(
    eventCode: string,
    excludeEventId?: string
  ): Promise<void> {
    const existing = await this.eventRepository.findByEventCode(eventCode);
    if (existing && existing.id !== excludeEventId) {
      throw new ConflictError(`Event with code "${eventCode}" already exists`);
    }
  }

  private validateCreateInput(input: CreateEventInput): CreateEventData {
    return {
      eventCode: this.normalizeEventCode(input?.eventCode),
      name: this.requireText(input?.name, 'Event name is required'),
      venue: this.requireText(input?.venue, 'Venue is required'),
      category: this.normalizeCategory(input?.category),
      dateTime: this.validateDateTime(input?.dateTime),
      ticketPrice: this.validateTicketPrice(input?.ticketPrice),
      seatsAvailable: this.validateSeatsCount(input?.seatsAvailable, 1),
    };
  }

  private buildUpdateData(input: UpdateEventInput): UpdateEventData {
    const data: UpdateEventData = {};

    if (input.eventCode !== undefined) {
      data.eventCode = this.normalizeEventCode(input.eventCode);
    }
    if (input.name !== undefined) {
      data.name = this.requireText(input.name, 'Event name is required');
    }
    if (input.venue !== undefined) {
      data.venue = this.requireText(input.venue, 'Venue is required');
    }
    if (input.category !== undefined) {
      data.category = this.normalizeCategory(input.category);
    }
    if (input.dateTime !== undefined) {
      data.dateTime = this.validateDateTime(input.dateTime);
    }
    if (input.ticketPrice !== undefined) {
      data.ticketPrice = this.validateTicketPrice(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) {
      data.seatsAvailable = this.validateSeatsCount(input.seatsAvailable, 1);
    }

    return data;
  }

  private validateOptional<T, R>(
    value: T | undefined,
    validator: (val: T) => R
  ): R | undefined {
    return value !== undefined ? validator(value) : undefined;
  }

  private normalizeOptionalText(value?: string): string | undefined {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  }

  private normalizeEventCode(value: unknown): string {
    return this.requireText(value, 'Event code is required').toUpperCase();
  }

  private normalizeCategory(value: unknown): string {
    return this.requireText(value, 'Category is required').toLowerCase();
  }

  private validateDateTime(value: unknown): Date {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      throw new ValidationError('A valid event date and time is required');
    }
    return value;
  }

  private validateTicketPrice(value: unknown, allowZero = false): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new ValidationError('Ticket price must be a non-negative number');
    }
    if (!allowZero && value <= 0) {
      throw new ValidationError('Ticket price must be greater than 0');
    }
    if (allowZero && value < 0) {
      throw new ValidationError('Ticket price must be a non-negative number');
    }
    return value;
  }

  private validateSeatsCount(value: unknown, minSeats: number): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < minSeats) {
      throw new ValidationError(
        minSeats === 0
          ? 'Seats available must be a non-negative whole number'
          : `Seats must be a whole number of at least ${minSeats}`
      );
    }
    return value;
  }

  private requireText(value: unknown, message: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(message);
    }
    return value.trim();
  }
}

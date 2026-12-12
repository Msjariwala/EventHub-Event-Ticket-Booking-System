import { Event } from '../entities/Event';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventData = Partial<CreateEventData>;

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Persistence contract for Event records (Dependency Inversion Principle).
 */
export interface IEventRepository {
  create(data: CreateEventData): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
  update(id: string, data: UpdateEventData): Promise<Event>;
  delete(id: string): Promise<void>;
  hasBookings(id: string): Promise<boolean>;
  addSeats(id: string, seats: number): Promise<Event>;
}

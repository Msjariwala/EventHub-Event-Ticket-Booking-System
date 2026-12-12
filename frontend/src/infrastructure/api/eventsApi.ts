import {
  CreateEventPayload,
  EventItem,
  EventSearchFilters,
  UpdateEventPayload,
} from '../../domain/types/event';
import { HttpClient } from './httpClient';

export interface EventsApi {
  listUpcoming(): Promise<EventItem[]>;
  search(filters: EventSearchFilters): Promise<EventItem[]>;
  create(payload: CreateEventPayload): Promise<EventItem>;
  update(id: string, payload: UpdateEventPayload): Promise<EventItem>;
  addSeats(id: string, seats: number): Promise<EventItem>;
  remove(id: string): Promise<void>;
}

function buildSearchQuery(filters: EventSearchFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const trimmed = value?.trim();
    if (trimmed) {
      params.set(key, trimmed);
    }
  }
  const qs = params.toString();
  return qs ? `/events/search?${qs}` : '/events/search';
}

/**
 * Events API adapter communicating with /api/events endpoints.
 */
export function createEventsApi(httpClient: HttpClient): EventsApi {
  return {
    listUpcoming(): Promise<EventItem[]> {
      return httpClient.get<EventItem[]>('/events');
    },
    search(filters: EventSearchFilters): Promise<EventItem[]> {
      return httpClient.get<EventItem[]>(buildSearchQuery(filters));
    },
    create(payload: CreateEventPayload): Promise<EventItem> {
      return httpClient.post<EventItem>('/events', payload);
    },
    update(id: string, payload: UpdateEventPayload): Promise<EventItem> {
      return httpClient.put<EventItem>(`/events/${id}`, payload);
    },
    addSeats(id: string, seats: number): Promise<EventItem> {
      return httpClient.post<EventItem>(`/events/${id}/add-seats`, { seats });
    },
    remove(id: string): Promise<void> {
      return httpClient.delete(`/events/${id}`);
    },
  };
}

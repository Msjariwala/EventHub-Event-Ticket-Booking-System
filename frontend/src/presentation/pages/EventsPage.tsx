import { useCallback, useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { EventItem, EventSearchFilters } from '../../domain/types/event';
import { EventsApi } from '../../infrastructure/api/eventsApi';
import { AlertBanner } from '../components/AlertBanner';
import { EventCard } from '../components/EventCard';
import { SearchFilterBar } from '../components/SearchFilterBar';

export interface EventsPageProps {
  eventsApi: EventsApi;
  onBookEvent: (event: EventItem) => void;
  refreshKey?: number;
}

/**
 * Responsive upcoming events catalog page supporting light and dark themes.
 */
export function EventsPage({
  eventsApi,
  onBookEvent,
  refreshKey = 0,
}: EventsPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runFetch = useCallback(async (fetcher: () => Promise<EventItem[]>) => {
    setError(null);
    setLoading(true);
    try {
      setEvents(await fetcher());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load upcoming events'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUpcoming = useCallback(() => {
    void runFetch(() => eventsApi.listUpcoming());
  }, [eventsApi, runFetch]);

  const handleSearch = useCallback(
    (filters: EventSearchFilters) => {
      void runFetch(() => eventsApi.search(filters));
    },
    [eventsApi, runFetch]
  );

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming, refreshKey]);

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            <CalendarDays className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Browse upcoming shows, conferences, sports, and live experiences.
          </p>
        </div>
      </div>

      <SearchFilterBar onSearch={handleSearch} onReset={loadUpcoming} />

      {error && <AlertBanner message={error} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          No upcoming events found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={onBookEvent} />
          ))}
        </div>
      )}
    </section>
  );
}

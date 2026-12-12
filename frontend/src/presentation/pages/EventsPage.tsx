import { useCallback, useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { EventItem, EventSearchFilters } from '../../domain/types/event';
import { EventsApi } from '../../infrastructure/api/eventsApi';
import { AlertBanner } from '../components/AlertBanner';
import { EventCard } from '../components/EventCard';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { EVENT_CATEGORIES, HERO_BANNER_IMAGE } from '../theme/eventTheme';

export interface EventsPageProps {
  eventsApi: EventsApi;
  onBookEvent: (event: EventItem) => void;
  refreshKey?: number;
}

/**
 * Clean editorial upcoming events catalog page with banner photography and category tabs.
 */
export function EventsPage({
  eventsApi,
  onBookEvent,
  refreshKey = 0,
}: EventsPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('');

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
    setActiveCategory('');
    void runFetch(() => eventsApi.listUpcoming());
  }, [eventsApi, runFetch]);

  const handleSearch = useCallback(
    (filters: EventSearchFilters) => {
      setActiveCategory(filters.category || '');
      void runFetch(() => eventsApi.search(filters));
    },
    [eventsApi, runFetch]
  );

  const handleQuickCategory = (categoryValue: string) => {
    setActiveCategory(categoryValue);
    if (!categoryValue) {
      void runFetch(() => eventsApi.listUpcoming());
      return;
    }
    void runFetch(() => eventsApi.search({ category: categoryValue }));
  };

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming, refreshKey]);

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Editorial Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-white/10">
        <img
          src={HERO_BANNER_IMAGE}
          alt="Live concert stage and audience"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/35" />

        <div className="relative z-10 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-8">
          <div className="max-w-xl">
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              <CalendarDays className="h-7 w-7 text-blue-400" />
              Upcoming Events
            </h1>
            <p className="mt-1.5 text-sm text-slate-200">
              Browse live concerts, conferences, sports, theatre, comedy, and
              workshops with real-time seat availability.
            </p>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <span className="inline-block rounded-lg border border-white/15 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-sm">
              {events.length} {events.length === 1 ? 'event' : 'events'} listed
            </span>
          </div>
        </div>
      </div>

      {/* Category Tabs (wraps cleanly on mobile, underline tabs on sm+) */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-5 sm:border-b sm:border-slate-200 dark:sm:border-white/10">
        {EVENT_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.value;
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => handleQuickCategory(cat.value)}
              className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs transition-colors sm:rounded-none sm:border-0 sm:border-b-2 sm:bg-transparent sm:px-0 sm:pb-3 sm:text-sm dark:sm:bg-transparent ${
                isActive
                  ? 'border-blue-200 bg-blue-50 font-semibold text-blue-600 sm:border-blue-600 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-400 dark:sm:border-blue-400'
                  : 'border-slate-200 bg-white font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 sm:border-transparent sm:text-slate-500 sm:hover:bg-transparent dark:border-white/10 dark:bg-[#14171F] dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white dark:sm:text-slate-400'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <SearchFilterBar onSearch={handleSearch} onReset={loadUpcoming} />

      {error && <AlertBanner message={error} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-72 animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#14171F]"
            >
              <div className="aspect-[16/9] bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-600 dark:border-white/15 dark:bg-[#14171F] dark:text-slate-400">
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

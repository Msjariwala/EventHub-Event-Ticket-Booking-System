import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Layers,
  Loader2,
  Pencil,
  Plus,
  PlusCircle,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { CreateEventPayload, EventItem } from '../../domain/types/event';
import { EventsApi } from '../../infrastructure/api/eventsApi';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AlertBanner } from '../components/AlertBanner';
import { EventFormModal } from '../components/EventFormModal';
import { getCategoryTheme } from '../theme/eventTheme';

export interface AdminEventsPageProps {
  eventsApi: EventsApi;
}

/**
 * Clean executive Admin dashboard for managing events and seat inventory.
 */
export function AdminEventsPage({ eventsApi }: AdminEventsPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setError(null);
      setLoading(true);
      try {
        const data = await eventsApi.search({});
        if (mounted) {
          setEvents(data);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : 'Unable to load events'
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [eventsApi]);

  const handleCreate = async (payload: CreateEventPayload) => {
    const created = await eventsApi.create(payload);
    setEvents((prev) => [...prev, created]);
    setShowCreateModal(false);
  };

  const replaceEventInList = (updated: EventItem) => {
    setEvents((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleUpdate = async (payload: CreateEventPayload) => {
    if (!editingEvent) {
      return;
    }
    const updated = await eventsApi.update(editingEvent.id, payload);
    replaceEventInList(updated);
    setEditingEvent(null);
  };

  const handleAddSeats = async (seats: number) => {
    if (!seatsEvent) {
      return;
    }
    const updated = await eventsApi.addSeats(seatsEvent.id, seats);
    replaceEventInList(updated);
    setSeatsEvent(null);
  };

  const handleDelete = async (eventId: string) => {
    setError(null);
    setDeletingId(eventId);
    try {
      await eventsApi.remove(eventId);
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event');
    } finally {
      setDeletingId(null);
    }
  };

  const totalSeats = events.reduce((acc, ev) => acc + ev.seatsAvailable, 0);
  const categoriesCount = new Set(events.map((ev) => ev.category)).size;

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            <ShieldCheck className="h-7 w-7 text-blue-600 dark:text-blue-400" />
            Admin Event Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create, edit, delete events, and manage seat capacity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          New Event
        </button>
      </div>

      {/* Summary Metrics */}
      {!loading && events.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#14171F]">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Catalog Size
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {events.length} {events.length === 1 ? 'event' : 'events'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#14171F]">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Seat Inventory
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {totalSeats} seats
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#14171F]">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active Categories
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {categoriesCount}{' '}
                {categoriesCount === 1 ? 'category' : 'categories'}
              </p>
            </div>
          </div>
        </div>
      )}

      {error && <AlertBanner message={error} />}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-16 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#14171F]"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 dark:border-white/15 dark:bg-[#14171F] dark:text-slate-400">
          No events found. Click &quot;New Event&quot; to create one.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#14171F]">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-white/10">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {events.map((event) => {
                const theme = getCategoryTheme(event.category);
                return (
                  <tr
                    key={event.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-white/5"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {event.eventCode}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={theme.image}
                          alt={event.name}
                          className="h-9 w-12 shrink-0 rounded-md object-cover"
                        />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {event.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {event.venue} ·{' '}
                            <span className="capitalize">{event.category}</span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                      {new Date(event.dateTime).toLocaleString(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      ${event.ticketPrice.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                          event.seatsAvailable === 0
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                            : event.seatsAvailable <= 10
                              ? 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        }`}
                      >
                        {event.seatsAvailable}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setSeatsEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/20"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Seats
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === event.id}
                          onClick={() => void handleDelete(event.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                        >
                          {deletingId === event.id ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Deleting...
                            </>
                          ) : (
                            <>
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showCreateModal && (
        <EventFormModal
          onSubmit={handleCreate}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {editingEvent && (
        <EventFormModal
          initialEvent={editingEvent}
          onSubmit={handleUpdate}
          onClose={() => setEditingEvent(null)}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onSubmit={handleAddSeats}
          onClose={() => setSeatsEvent(null)}
        />
      )}
    </section>
  );
}

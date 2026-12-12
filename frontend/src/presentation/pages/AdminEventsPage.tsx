import { useEffect, useState } from 'react';
import {
  Loader2,
  Pencil,
  Plus,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { CreateEventPayload, EventItem } from '../../domain/types/event';
import { EventsApi } from '../../infrastructure/api/eventsApi';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AlertBanner } from '../components/AlertBanner';
import { EventFormModal } from '../components/EventFormModal';

export interface AdminEventsPageProps {
  eventsApi: EventsApi;
}

/**
 * Responsive Admin dashboard for managing events and seat inventory.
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

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            <ShieldCheck className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
            Admin Event Portal
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create, edit, delete events, and manage seat capacity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Event
        </button>
      </div>

      {error && <AlertBanner message={error} />}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-16 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          No events found. Click &quot;New Event&quot; to create one.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {events.map((event) => (
                <tr
                  key={event.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {event.eventCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {event.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {event.venue} · {event.category}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                    {new Date(event.dateTime).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900 dark:text-white">
                    ${event.ticketPrice.toFixed(2)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                    {event.seatsAvailable}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatsEvent(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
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
              ))}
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

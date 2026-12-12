import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { canBookEvent } from '../../domain/events/eventRules';
import { EventItem } from '../../domain/types/event';

export interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

function getActionLabel(event: EventItem, bookable: boolean): string {
  if (bookable) {
    return 'Book';
  }
  return event.seatsAvailable < 1 ? 'Sold Out' : 'Event Started';
}

/**
 * Responsive card displaying an event summary and booking trigger.
 */
export function EventCard({ event, onBook }: EventCardProps) {
  const bookable = canBookEvent(event);
  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold capitalize text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {event.name}
        </h2>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formattedDate}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.seatsAvailable} seats left</span>
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Price
          </span>
          <p className="text-xl font-bold text-slate-900 dark:text-white">
            ${event.ticketPrice.toFixed(2)}
          </p>
        </div>

        <button
          type="button"
          disabled={!bookable}
          onClick={() => onBook(event)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
        >
          <Ticket className="h-4 w-4" />
          {getActionLabel(event, bookable)}
        </button>
      </div>
    </article>
  );
}

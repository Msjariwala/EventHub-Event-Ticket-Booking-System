import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { canBookEvent } from '../../domain/events/eventRules';
import { EventItem } from '../../domain/types/event';
import { getCategoryTheme } from '../theme/eventTheme';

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
 * Clean editorial event card with category photography, crisp hierarchy, and booking trigger.
 */
export function EventCard({ event, onBook }: EventCardProps) {
  const bookable = canBookEvent(event);
  const theme = getCategoryTheme(event.category);
  const lowSeats = bookable && event.seatsAvailable <= 5;

  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-white/10 dark:bg-[#14171F] dark:hover:border-white/20">
      <div>
        {/* Clean 16:9 Photography */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
          <img
            src={theme.image}
            alt={`${event.name} (${event.category})`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {lowSeats && (
            <span className="absolute right-3 top-3 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
              Only {event.seatsAvailable} left
            </span>
          )}
          {event.seatsAvailable < 1 && (
            <span className="absolute right-3 top-3 rounded-md bg-slate-900/85 px-2 py-0.5 text-[11px] font-semibold text-white">
              Sold Out
            </span>
          )}
        </div>

        {/* Clean Card Body */}
        <div className="p-5 pb-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${theme.accentDot}`} />
              {event.category}
            </span>
            <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
              {event.eventCode}
            </span>
          </div>

          <h2 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 dark:text-white">
            {event.name}
          </h2>

          <div className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
            <p className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{formattedDate}</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{event.seatsAvailable} seats left</span>
            </p>
          </div>
        </div>
      </div>

      {/* Price & Action Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 dark:border-white/10">
        <div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Price
          </span>
          <p className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            ${event.ticketPrice.toFixed(2)}
          </p>
        </div>

        <button
          type="button"
          disabled={!bookable}
          onClick={() => onBook(event)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          <Ticket className="h-4 w-4" />
          {getActionLabel(event, bookable)}
        </button>
      </div>
    </article>
  );
}

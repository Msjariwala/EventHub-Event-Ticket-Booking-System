import { FormEvent, useState } from 'react';
import { Calendar, MapPin, Minus, Plus, Ticket } from 'lucide-react';
import { BookingItem } from '../../domain/types/booking';
import { EventItem } from '../../domain/types/event';
import { BookingsApi } from '../../infrastructure/api/bookingsApi';
import { getCategoryTheme } from '../theme/eventTheme';
import { AlertBanner } from './AlertBanner';
import { ModalShell } from './ModalShell';

export interface BookTicketsModalProps {
  event: EventItem;
  bookingsApi: BookingsApi;
  onBooked: (booking: BookingItem) => void;
  onClose: () => void;
}

/**
 * Accessible modal dialog allowing a user to pick ticket quantity and book seats.
 */
export function BookTicketsModal({
  event,
  bookingsApi,
  onBooked,
  onClose,
}: BookTicketsModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const theme = getCategoryTheme(event.category);
  const parsedTickets = Number(ticketsInput);
  const validPreviewCount =
    Number.isInteger(parsedTickets) && parsedTickets > 0 ? parsedTickets : 0;
  const totalPrice = (event.ticketPrice * validPreviewCount).toFixed(2);

  const adjustTickets = (delta: number) => {
    const base =
      Number.isInteger(parsedTickets) && parsedTickets > 0 ? parsedTickets : 1;
    const next = Math.min(event.seatsAvailable, Math.max(1, base + delta));
    setTicketsInput(String(next));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !Number.isInteger(parsedTickets) ||
      parsedTickets < 1 ||
      parsedTickets > event.seatsAvailable
    ) {
      setError(
        `Please enter a whole number between 1 and ${event.seatsAvailable}`
      );
      return;
    }

    setSubmitting(true);
    try {
      const booking = await bookingsApi.bookTickets(event.id, parsedTickets);
      onBooked(booking);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete booking'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      titleId="book-modal-title"
      title="Book Tickets"
      subtitle={`${event.name} · ${event.seatsAvailable} seats left`}
      closeLabel="Close booking dialog"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-[#0B0D11]">
          <img
            src={theme.image}
            alt={event.name}
            className="h-14 w-20 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 space-y-1 text-xs text-slate-600 dark:text-slate-400">
            <p className="flex items-center gap-1.5 truncate font-medium text-slate-900 dark:text-white">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{new Date(event.dateTime).toLocaleDateString()}</span>
            </p>
          </div>
        </div>

        {error && <AlertBanner message={error} />}

        <div>
          <label
            htmlFor="booking-tickets-input"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Number of Tickets
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustTickets(-1)}
              aria-label="Decrease tickets"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-[#0B0D11] dark:text-slate-200 dark:hover:bg-white/5"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              id="booking-tickets-input"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={ticketsInput}
              onChange={(e) => setTicketsInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 dark:border-white/10 dark:bg-[#0B0D11] dark:text-white"
            />
            <button
              type="button"
              onClick={() => adjustTickets(1)}
              aria-label="Increase tickets"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-[#0B0D11] dark:text-slate-200 dark:hover:bg-white/5"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-[#0B0D11]">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Total Price
          </span>
          <span className="text-lg font-bold text-slate-900 dark:text-white">
            ${totalPrice}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            <Ticket className="h-4 w-4" />
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

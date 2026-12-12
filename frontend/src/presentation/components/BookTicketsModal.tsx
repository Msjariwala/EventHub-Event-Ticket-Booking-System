import { FormEvent, useState } from 'react';
import { Ticket } from 'lucide-react';
import { BookingItem } from '../../domain/types/booking';
import { EventItem } from '../../domain/types/event';
import { BookingsApi } from '../../infrastructure/api/bookingsApi';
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

  const parsedTickets = Number(ticketsInput);
  const validPreviewCount =
    Number.isInteger(parsedTickets) && parsedTickets > 0 ? parsedTickets : 0;
  const totalPrice = (event.ticketPrice * validPreviewCount).toFixed(2);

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
        {error && <AlertBanner message={error} />}

        <div>
          <label
            htmlFor="booking-tickets-input"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Number of Tickets
          </label>
          <input
            id="booking-tickets-input"
            type="number"
            min={1}
            max={event.seatsAvailable}
            step={1}
            value={ticketsInput}
            onChange={(e) => setTicketsInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Total Price
          </span>
          <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
            ${totalPrice}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            <Ticket className="h-4 w-4" />
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

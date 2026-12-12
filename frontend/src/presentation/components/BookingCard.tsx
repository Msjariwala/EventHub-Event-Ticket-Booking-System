import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { canCancelBooking } from '../../domain/bookings/bookingRules';
import { BookingItem } from '../../domain/types/booking';

export interface BookingCardProps {
  booking: BookingItem;
  onCancel: (booking: BookingItem) => void;
  cancelling?: boolean;
}

/**
 * Responsive booking card displaying event details, locked price snapshot, and cancellation button.
 */
export function BookingCard({
  booking,
  onCancel,
  cancelling = false,
}: BookingCardProps) {
  const eventDate = new Date(booking.event.dateTime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const bookedDate = new Date(booking.bookedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const statusClasses =
    booking.status === 'CONFIRMED'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';

  return (
    <article className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClasses}`}
          >
            {booking.status}
          </span>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {booking.event.eventCode}
          </span>
        </div>

        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {booking.event.name}
        </h2>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-400" />
            {booking.event.venue}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            {eventDate}
          </span>
          <span className="flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-slate-400" />
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Booked on {bookedDate}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 dark:border-slate-800">
        <div className="sm:text-right">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Total Paid
          </span>
          <p className="text-xl font-bold text-slate-900 dark:text-white">
            ${booking.totalPrice.toFixed(2)}
          </p>
        </div>

        {canCancelBooking(booking) && (
          <button
            type="button"
            disabled={cancelling}
            onClick={() => onCancel(booking)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <XCircle className="h-4 w-4" />
            {cancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        )}
      </div>
    </article>
  );
}

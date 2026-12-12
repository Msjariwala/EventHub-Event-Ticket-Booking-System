import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { canCancelBooking } from '../../domain/bookings/bookingRules';
import { BookingItem } from '../../domain/types/booking';
import { getCategoryTheme } from '../theme/eventTheme';

export interface BookingCardProps {
  booking: BookingItem;
  onCancel: (booking: BookingItem) => void;
  cancelling?: boolean;
}

/**
 * Clean booking card displaying event thumbnail, details, price snapshot, and cancellation control.
 */
export function BookingCard({
  booking,
  onCancel,
  cancelling = false,
}: BookingCardProps) {
  const theme = getCategoryTheme(booking.event.category);
  const eventDate = new Date(booking.event.dateTime).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const bookedDate = new Date(booking.bookedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const isConfirmed = booking.status === 'CONFIRMED';
  const statusClasses = isConfirmed
    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
    : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-400';

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-sm sm:flex-row dark:border-white/10 dark:bg-[#14171F]">
      {/* Event Thumbnail */}
      <div className="relative h-36 w-full shrink-0 overflow-hidden bg-slate-100 sm:h-auto sm:w-36 dark:bg-slate-800">
        <img
          src={theme.image}
          alt={booking.event.name}
          loading="lazy"
          className={`h-full w-full object-cover ${
            !isConfirmed ? 'grayscale opacity-65' : ''
          }`}
        />
      </div>

      {/* Booking Details */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${statusClasses}`}
            >
              {booking.status}
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {booking.event.eventCode}
            </span>
          </div>

          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {booking.event.name}
          </h2>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {booking.event.venue}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {eventDate}
            </span>
            <span className="flex items-center gap-1.5">
              <Ticket className="h-3.5 w-3.5 text-slate-400" />
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Booked on {bookedDate}
          </p>
        </div>

        {/* Price & Action */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 dark:border-white/10">
          <div className="sm:text-right">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Total Paid
            </span>
            <p className="text-lg font-bold text-slate-900 dark:text-white">
              ${booking.totalPrice.toFixed(2)}
            </p>
          </div>

          {canCancelBooking(booking) && (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => onCancel(booking)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
            >
              <XCircle className="h-3.5 w-3.5" />
              {cancelling ? 'Cancelling...' : 'Cancel Booking'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

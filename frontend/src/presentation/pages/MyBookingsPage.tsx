import { useEffect, useState } from 'react';
import { Ticket } from 'lucide-react';
import { BookingItem } from '../../domain/types/booking';
import { BookingsApi } from '../../infrastructure/api/bookingsApi';
import { AlertBanner } from '../components/AlertBanner';
import { BookingCard } from '../components/BookingCard';

export interface MyBookingsPageProps {
  bookingsApi: BookingsApi;
}

/**
 * Responsive user bookings page displaying reservations and cancellation actions.
 */
export function MyBookingsPage({ bookingsApi }: MyBookingsPageProps) {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setError(null);
      setLoading(true);
      try {
        const data = await bookingsApi.getMyBookings();
        if (mounted) {
          setBookings(data);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : 'Unable to load bookings'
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
  }, [bookingsApi]);

  const handleCancel = async (booking: BookingItem) => {
    setError(null);
    setCancellingId(booking.id);
    try {
      const updated = await bookingsApi.cancelBooking(booking.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to cancel booking'
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          <Ticket className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          View your ticket reservations and manage upcoming cancellations.
        </p>
      </div>

      {error && <AlertBanner message={error} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2].map((slot) => (
            <div
              key={slot}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          You have not booked any events yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancel}
              cancelling={cancellingId === booking.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}

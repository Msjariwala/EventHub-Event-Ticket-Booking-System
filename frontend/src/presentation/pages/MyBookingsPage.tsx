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
 * Clean user bookings page displaying reservations and cancellation actions.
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

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-end dark:border-white/10">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            <Ticket className="h-7 w-7 text-blue-600 dark:text-blue-400" />
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            View your ticket reservations and manage upcoming cancellations.
          </p>
        </div>

        {!loading && bookings.length > 0 && (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {confirmedCount} active {confirmedCount === 1 ? 'booking' : 'bookings'}
          </p>
        )}
      </div>

      {error && <AlertBanner message={error} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2].map((slot) => (
            <div
              key={slot}
              className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#14171F]"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-600 dark:border-white/15 dark:bg-[#14171F] dark:text-slate-400">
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

import { ReactNode, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  BrowserRouter,
  Link,
  MemoryRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import {
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  AuthProvider,
  useAuth,
} from './application/context/AuthContext';
import { ThemeProvider } from './application/context/ThemeContext';
import { BookingItem } from './domain/types/booking';
import { AuthApi, createAuthApi } from './infrastructure/api/authApi';
import {
  BookingsApi,
  createBookingsApi,
} from './infrastructure/api/bookingsApi';
import { createEventsApi, EventsApi } from './infrastructure/api/eventsApi';
import { EventItem } from './domain/types/event';
import { createHttpClient } from './infrastructure/api/httpClient';
import { BookTicketsModal } from './presentation/components/BookTicketsModal';
import { Navbar } from './presentation/components/Navbar';
import {
  GuestOnlyRoute,
  ProtectedRoute,
} from './presentation/components/ProtectedRoute';
import { AdminEventsPage } from './presentation/pages/AdminEventsPage';
import { EventsPage } from './presentation/pages/EventsPage';
import { LoginPage } from './presentation/pages/LoginPage';
import { MyBookingsPage } from './presentation/pages/MyBookingsPage';
import { RegisterPage } from './presentation/pages/RegisterPage';

export interface AppServices {
  authApi: AuthApi;
  eventsApi: EventsApi;
  bookingsApi: BookingsApi;
}

export interface AppProps {
  services?: AppServices;
  initialEntries?: string[];
}

function createDefaultServices(): AppServices {
  const httpClient = createHttpClient({
    baseUrl: import.meta.env.VITE_API_URL || '/api',
    getToken: () => window.localStorage.getItem(AUTH_TOKEN_KEY),
    onUnauthorized: () => {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    },
  });

  return {
    authApi: createAuthApi(httpClient),
    eventsApi: createEventsApi(httpClient),
    bookingsApi: createBookingsApi(httpClient),
  };
}

function RouterShell({
  initialEntries,
  children,
}: {
  initialEntries?: string[];
  children: ReactNode;
}) {
  const futureFlags = {
    v7_startTransition: true,
    v7_relativeSplatPath: true,
  };

  if (initialEntries) {
    return (
      <MemoryRouter initialEntries={initialEntries} future={futureFlags}>
        {children}
      </MemoryRouter>
    );
  }

  return <BrowserRouter future={futureFlags}>{children}</BrowserRouter>;
}

function AppShell({ services }: { services: AppServices }) {
  const { user } = useAuth();
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [eventsRefreshKey, setEventsRefreshKey] = useState(0);
  const [bookingNotice, setBookingNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelectedEvent(null);
    setBookingNotice(null);
  }, [user?.id]);

  const handleBooked = (booking: BookingItem) => {
    setSelectedEvent(null);
    setEventsRefreshKey((prev) => prev + 1);
    setBookingNotice(
      `Booking confirmed: ${booking.tickets} ticket${
        booking.tickets === 1 ? '' : 's'
      } for ${booking.event.name} ($${booking.totalPrice.toFixed(2)}).`
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] text-slate-900 transition-colors dark:bg-[#0B0D11] dark:text-slate-100">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/events" replace />} />
          <Route
            path="/login"
            element={
              <GuestOnlyRoute>
                <LoginPage />
              </GuestOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestOnlyRoute>
                <RegisterPage />
              </GuestOnlyRoute>
            }
          />
          <Route
            path="/events"
            element={
              <ProtectedRoute>
                <>
                  {bookingNotice && (
                    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
                      <div
                        role="status"
                        className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>{bookingNotice}</span>
                          <Link
                            to="/bookings"
                            className="font-semibold underline underline-offset-2 hover:text-emerald-950 dark:hover:text-white"
                          >
                            View My Bookings
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBookingNotice(null)}
                          aria-label="Dismiss notification"
                          className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                  <EventsPage
                    eventsApi={services.eventsApi}
                    onBookEvent={setSelectedEvent}
                    refreshKey={eventsRefreshKey}
                  />
                </>
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage bookingsApi={services.bookingsApi} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <AdminEventsPage eventsApi={services.eventsApi} />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/events" replace />} />
        </Routes>
      </main>
      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          bookingsApi={services.bookingsApi}
          onBooked={handleBooked}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}

/**
 * Root EventHub SPA integrating theme, authentication, navigation, and role-based routes.
 */
export default function App({ services, initialEntries }: AppProps) {
  const resolvedServices = useMemo(
    () => services ?? createDefaultServices(),
    [services]
  );

  return (
    <ThemeProvider>
      <AuthProvider authApi={resolvedServices.authApi}>
        <RouterShell initialEntries={initialEntries}>
          <AppShell services={resolvedServices} />
        </RouterShell>
      </AuthProvider>
    </ThemeProvider>
  );
}

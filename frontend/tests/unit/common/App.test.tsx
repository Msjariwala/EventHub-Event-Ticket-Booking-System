import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
} from '../../../src/application/context/AuthContext';
import { BookingItem } from '../../../src/domain/types/booking';
import { EventItem } from '../../../src/domain/types/event';
import App, { AppServices } from '../../../src/App';

const sampleEvent: EventItem = {
  id: 'e1',
  eventCode: 'CONC-2027-01',
  name: 'Midnight Electric Live',
  venue: 'Starlight Arena',
  category: 'concert',
  dateTime: '2027-04-18T19:30:00.000Z',
  ticketPrice: 80,
  seatsAvailable: 150,
  createdAt: '',
  updatedAt: '',
};

function createStubServices(
  overrides: Partial<AppServices> = {}
): AppServices {
  return {
    authApi: {
      login: vi.fn(),
      register: vi.fn(),
    },
    eventsApi: {
      listUpcoming: vi.fn().mockResolvedValue([]),
      search: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      update: vi.fn(),
      addSeats: vi.fn(),
      remove: vi.fn(),
    },
    bookingsApi: {
      bookTickets: vi.fn(),
      getMyBookings: vi.fn().mockResolvedValue([]),
      cancelBooking: vi.fn(),
    },
    ...overrides,
  };
}

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('redirects unauthenticated visitors from / to /login with Navbar', async () => {
    render(<App services={createStubServices()} initialEntries={['/']} />);

    expect(
      await screen.findByRole('heading', { name: /welcome back/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i })
    ).toBeInTheDocument();
  });

  it('opens BookTicketsModal from EventsPage, submits booking, and refreshes available seats', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-user');
    window.localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: 'u1',
        name: 'Regular User',
        email: 'user@eventhub.local',
        role: 'USER',
      })
    );

    const updatedEvent: EventItem = {
      ...sampleEvent,
      seatsAvailable: 147,
    };
    const listUpcoming = vi
      .fn()
      .mockResolvedValueOnce([sampleEvent])
      .mockResolvedValueOnce([updatedEvent]);
    const booking: BookingItem = {
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 3,
      totalPrice: 240,
      status: 'CONFIRMED',
      bookedAt: '2026-04-01T10:00:00.000Z',
      event: updatedEvent,
    };

    const services = createStubServices({
      eventsApi: {
        ...createStubServices().eventsApi,
        listUpcoming,
      },
      bookingsApi: {
        ...createStubServices().bookingsApi,
        bookTickets: vi.fn().mockResolvedValue(booking),
      },
    });

    render(<App services={services} initialEntries={['/events']} />);

    expect(await screen.findByText(/150 seats left/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^book$/i }));
    const dialog = screen.getByRole('dialog');
    const ticketsInput = within(dialog).getByLabelText(/number of tickets/i);
    await user.clear(ticketsInput);
    await user.type(ticketsInput, '3');
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i })
    );

    await waitFor(() => {
      expect(services.bookingsApi.bookTickets).toHaveBeenCalledWith('e1', 3);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText(/147 seats left/i)).toBeInTheDocument();
  });

  it('displays confirmation notice after completing a booking', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-user');
    window.localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: 'u1',
        name: 'Regular User',
        email: 'user@eventhub.local',
        role: 'USER',
      })
    );

    const booking: BookingItem = {
      id: 'b2',
      userId: 'u1',
      eventId: 'e1',
      tickets: 2,
      totalPrice: 160,
      status: 'CONFIRMED',
      bookedAt: '2026-04-01T10:00:00.000Z',
      event: {
        ...sampleEvent,
        seatsAvailable: 148,
      },
    };

    const services = createStubServices({
      eventsApi: {
        ...createStubServices().eventsApi,
        listUpcoming: vi.fn().mockResolvedValue([sampleEvent]),
      },
      bookingsApi: {
        ...createStubServices().bookingsApi,
        bookTickets: vi.fn().mockResolvedValue(booking),
      },
    });

    render(<App services={services} initialEntries={['/events']} />);

    await user.click(await screen.findByRole('button', { name: /^book$/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i })
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      /booking confirmed/i
    );
  });

  it('clears booking confirmation notice when user logs out and another user logs in', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-user');
    window.localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: 'u1',
        name: 'Regular User',
        email: 'user@eventhub.local',
        role: 'USER',
      })
    );

    const booking: BookingItem = {
      id: 'b3',
      userId: 'u1',
      eventId: 'e1',
      tickets: 1,
      totalPrice: 80,
      status: 'CONFIRMED',
      bookedAt: '2026-04-01T10:00:00.000Z',
      event: {
        ...sampleEvent,
        seatsAvailable: 149,
      },
    };

    const services = createStubServices({
      authApi: {
        login: vi.fn().mockResolvedValue({
          token: 'jwt-admin',
          user: {
            id: 'a1',
            name: 'System Admin',
            email: 'admin@eventhub.local',
            role: 'ADMIN',
          },
        }),
        register: vi.fn(),
      },
      eventsApi: {
        ...createStubServices().eventsApi,
        listUpcoming: vi.fn().mockResolvedValue([sampleEvent]),
      },
      bookingsApi: {
        ...createStubServices().bookingsApi,
        bookTickets: vi.fn().mockResolvedValue(booking),
      },
    });

    render(<App services={services} initialEntries={['/events']} />);

    await user.click(await screen.findByRole('button', { name: /^book$/i }));
    const dialog = screen.getByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /confirm booking/i })
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      /booking confirmed/i
    );

    await user.click(screen.getByRole('button', { name: /logout/i }));
    await user.type(screen.getByLabelText(/email/i), 'admin@eventhub.local');
    await user.type(screen.getByLabelText(/password/i), 'AdminPassword123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

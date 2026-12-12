import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BookingItem } from '../../../src/domain/types/booking';
import { EventItem } from '../../../src/domain/types/event';
import { BookingsApi } from '../../../src/infrastructure/api/bookingsApi';
import { ApiError } from '../../../src/infrastructure/api/httpClient';
import { BookTicketsModal } from '../../../src/presentation/components/BookTicketsModal';

const sampleEvent: EventItem = {
  id: 'e1',
  eventCode: 'CONC-2027-01',
  name: 'Midnight Electric Live',
  venue: 'Starlight Arena',
  category: 'concert',
  dateTime: '2027-04-18T19:30:00.000Z',
  ticketPrice: 50,
  seatsAvailable: 10,
  createdAt: '',
  updatedAt: '',
};

describe('BookTicketsModal', () => {
  it('calculates total price dynamically and submits booking via bookingsApi', async () => {
    const user = userEvent.setup();
    const createdBooking: BookingItem = {
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 3,
      totalPrice: 150,
      status: 'CONFIRMED',
      bookedAt: '2026-12-11T10:00:00.000Z',
      event: sampleEvent,
    };
    const bookingsApi: BookingsApi = {
      bookTickets: vi.fn().mockResolvedValue(createdBooking),
      getMyBookings: vi.fn(),
      cancelBooking: vi.fn(),
    };
    const onBooked = vi.fn();

    render(
      <BookTicketsModal
        event={sampleEvent}
        bookingsApi={bookingsApi}
        onBooked={onBooked}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/number of tickets/i);
    await user.clear(input);
    await user.type(input, '3');

    expect(screen.getByText(/\$150\.00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsApi.bookTickets).toHaveBeenCalledWith('e1', 3);
    });
    expect(onBooked).toHaveBeenCalledWith(createdBooking);
  });

  it('shows validation alert when ticket count exceeds available seats', async () => {
    const user = userEvent.setup();
    const bookingsApi: BookingsApi = {
      bookTickets: vi.fn(),
      getMyBookings: vi.fn(),
      cancelBooking: vi.fn(),
    };

    render(
      <BookTicketsModal
        event={sampleEvent}
        bookingsApi={bookingsApi}
        onBooked={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const input = screen.getByLabelText(/number of tickets/i);
    await user.clear(input);
    await user.type(input, '15');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /between 1 and 10/i
    );
    expect(bookingsApi.bookTickets).not.toHaveBeenCalled();
  });

  it('displays API conflict error alert when booking request rejects', async () => {
    const user = userEvent.setup();
    const bookingsApi: BookingsApi = {
      bookTickets: vi
        .fn()
        .mockRejectedValue(
          new ApiError(409, 'CONFLICT', 'Only 2 seat(s) available')
        ),
      getMyBookings: vi.fn(),
      cancelBooking: vi.fn(),
    };

    render(
      <BookTicketsModal
        event={sampleEvent}
        bookingsApi={bookingsApi}
        onBooked={vi.fn()}
        onClose={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Only 2 seat(s) available'
    );
  });
});

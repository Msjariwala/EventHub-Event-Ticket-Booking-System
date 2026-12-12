import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BookingItem } from '../../../src/domain/types/booking';
import { BookingCard } from '../../../src/presentation/components/BookingCard';

const sampleBooking: BookingItem = {
  id: 'b1',
  userId: 'u1',
  eventId: 'e1',
  tickets: 2,
  totalPrice: 159.98,
  status: 'CONFIRMED',
  bookedAt: '2026-12-11T10:00:00.000Z',
  event: {
    id: 'e1',
    eventCode: 'CONC-2027-01',
    name: 'Midnight Electric Live',
    venue: 'Starlight Arena',
    category: 'concert',
    dateTime: '2027-04-18T19:30:00.000Z',
    ticketPrice: 79.99,
    seatsAvailable: 148,
    createdAt: '',
    updatedAt: '',
  },
};

describe('BookingCard', () => {
  it('renders booking details, CONFIRMED badge, totalPrice, and triggers onCancel', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(<BookingCard booking={sampleBooking} onCancel={onCancel} />);

    expect(screen.getByText('Midnight Electric Live')).toBeInTheDocument();
    expect(screen.getByText('Starlight Arena')).toBeInTheDocument();
    expect(screen.getByText('CONFIRMED')).toBeInTheDocument();
    expect(screen.getByText(/\$159\.98/)).toBeInTheDocument();
    expect(screen.getByText(/2 ticket/i)).toBeInTheDocument();

    const cancelBtn = screen.getByRole('button', { name: /cancel booking/i });
    expect(cancelBtn).toBeEnabled();
    await user.click(cancelBtn);
    expect(onCancel).toHaveBeenCalledWith(sampleBooking);
  });

  it('hides Cancel Booking button when booking status is CANCELLED', () => {
    render(
      <BookingCard
        booking={{ ...sampleBooking, status: 'CANCELLED' }}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /cancel booking/i })
    ).not.toBeInTheDocument();
  });

  it('hides Cancel Booking button when event has already started', () => {
    render(
      <BookingCard
        booking={{
          ...sampleBooking,
          event: { ...sampleBooking.event, dateTime: '2020-01-01T10:00:00.000Z' },
        }}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.queryByRole('button', { name: /cancel booking/i })
    ).not.toBeInTheDocument();
  });
});

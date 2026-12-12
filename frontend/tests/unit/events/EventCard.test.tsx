import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../../../src/domain/types/event';
import { EventCard } from '../../../src/presentation/components/EventCard';

const baseEvent: EventItem = {
  id: 'e1',
  eventCode: 'CONC-2027-01',
  name: 'Midnight Electric Live',
  venue: 'Starlight Arena',
  category: 'concert',
  dateTime: '2027-04-18T19:30:00.000Z',
  ticketPrice: 79.99,
  seatsAvailable: 12,
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
};

describe('EventCard', () => {
  it('renders event details and triggers onBook for available events', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(<EventCard event={baseEvent} onBook={onBook} />);

    expect(screen.getByText('Midnight Electric Live')).toBeInTheDocument();
    expect(screen.getByText('Starlight Arena')).toBeInTheDocument();
    expect(screen.getByText('CONC-2027-01')).toBeInTheDocument();
    expect(screen.getByText(/\$79\.99/)).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button with Sold Out label when seatsAvailable is 0', () => {
    render(
      <EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBook={vi.fn()} />
    );

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables Book button with Event Started label when dateTime has passed', () => {
    render(
      <EventCard
        event={{ ...baseEvent, dateTime: '2020-01-01T10:00:00.000Z' }}
        onBook={vi.fn()}
      />
    );

    expect(
      screen.getByRole('button', { name: /event started/i })
    ).toBeDisabled();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../../../src/domain/types/event';
import { EventsApi } from '../../../src/infrastructure/api/eventsApi';
import { EventsPage } from '../../../src/presentation/pages/EventsPage';

const sampleEvents: EventItem[] = [
  {
    id: 'e1',
    eventCode: 'CONC-2027-01',
    name: 'Midnight Electric Live',
    venue: 'Starlight Arena',
    category: 'concert',
    dateTime: '2027-04-18T19:30:00.000Z',
    ticketPrice: 79.99,
    seatsAvailable: 12,
    createdAt: '',
    updatedAt: '',
  },
];

function createStubEventsApi(overrides: Partial<EventsApi> = {}): EventsApi {
  return {
    listUpcoming: vi.fn().mockResolvedValue(sampleEvents),
    search: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
    update: vi.fn(),
    addSeats: vi.fn(),
    remove: vi.fn(),
    ...overrides,
  };
}

describe('EventsPage', () => {
  it('loads and displays upcoming events on mount', async () => {
    const eventsApi = createStubEventsApi();

    render(<EventsPage eventsApi={eventsApi} onBookEvent={vi.fn()} />);

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();
    expect(eventsApi.listUpcoming).toHaveBeenCalledTimes(1);
  });

  it('filters events via SearchFilterBar and reloads upcoming events on Clear', async () => {
    const user = userEvent.setup();
    const filteredEvent: EventItem = {
      ...sampleEvents[0],
      id: 'e2',
      eventCode: 'CONF-2027-02',
      name: 'Cloud Engineering Summit',
      category: 'conference',
    };
    const eventsApi = createStubEventsApi({
      search: vi.fn().mockResolvedValue([filteredEvent]),
    });

    render(<EventsPage eventsApi={eventsApi} onBookEvent={vi.fn()} />);
    await screen.findByText('Midnight Electric Live');

    await user.type(screen.getByLabelText(/event name/i), 'Cloud');
    await user.click(screen.getByRole('button', { name: /search events/i }));

    expect(
      await screen.findByText('Cloud Engineering Summit')
    ).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Cloud' })
    );

    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();
    expect(eventsApi.listUpcoming).toHaveBeenCalledTimes(2);
  });

  it('displays error banner when loading events fails', async () => {
    const eventsApi = createStubEventsApi({
      listUpcoming: vi.fn().mockRejectedValue(new Error('Network error')),
    });

    render(<EventsPage eventsApi={eventsApi} onBookEvent={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
  });

  it('filters events when clicking category tabs and reloads all on All Events', async () => {
    const user = userEvent.setup();
    const sportsEvent: EventItem = {
      ...sampleEvents[0],
      id: 'e3',
      eventCode: 'SPRT-2027-03',
      name: 'National T20 Finals',
      category: 'sports',
    };
    const eventsApi = createStubEventsApi({
      search: vi.fn().mockResolvedValue([sportsEvent]),
    });

    render(<EventsPage eventsApi={eventsApi} onBookEvent={vi.fn()} />);
    await screen.findByText('Midnight Electric Live');

    await user.click(screen.getByRole('button', { name: /^sports$/i }));
    expect(await screen.findByText('National T20 Finals')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledWith({ category: 'sports' });

    await user.click(screen.getByRole('button', { name: /^all events$/i }));
    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();
    expect(eventsApi.listUpcoming).toHaveBeenCalledTimes(2);
  });
});

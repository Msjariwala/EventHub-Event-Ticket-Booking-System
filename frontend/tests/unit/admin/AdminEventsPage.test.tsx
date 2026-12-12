import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../../../src/domain/types/event';
import { EventsApi } from '../../../src/infrastructure/api/eventsApi';
import { AdminEventsPage } from '../../../src/presentation/pages/AdminEventsPage';

const existingEvent: EventItem = {
  id: 'e1',
  eventCode: 'CONC-2027-01',
  name: 'Midnight Electric Live',
  venue: 'Starlight Arena',
  category: 'concert',
  dateTime: '2027-04-18T19:30:00.000Z',
  ticketPrice: 79.99,
  seatsAvailable: 150,
  createdAt: '',
  updatedAt: '',
};

function createStubEventsApi(overrides: Partial<EventsApi> = {}): EventsApi {
  return {
    listUpcoming: vi.fn(),
    search: vi.fn().mockResolvedValue([existingEvent]),
    create: vi.fn(),
    update: vi.fn(),
    addSeats: vi.fn(),
    remove: vi.fn(),
    ...overrides,
  };
}

describe('AdminEventsPage', () => {
  it('loads all events and creates a new event via EventFormModal', async () => {
    const user = userEvent.setup();
    const createdEvent: EventItem = {
      ...existingEvent,
      id: 'e2',
      eventCode: 'CONF-2027-99',
      name: 'Dev Summit',
      venue: 'Grand Hall',
      category: 'conference',
    };
    const eventsApi = createStubEventsApi({
      create: vi.fn().mockResolvedValue(createdEvent),
    });

    render(<AdminEventsPage eventsApi={eventsApi} />);

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /new event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'CONF-2027-99');
    await user.type(screen.getByLabelText(/event name/i), 'Dev Summit');
    await user.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T18:30');
    await user.type(screen.getByLabelText(/ticket price/i), '99');
    await user.type(screen.getByLabelText(/seats available/i), '100');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventsApi.create).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText('Dev Summit')).toBeInTheDocument();
  });

  it('edits an existing event via EventFormModal and updates table row', async () => {
    const user = userEvent.setup();
    const updatedEvent: EventItem = {
      ...existingEvent,
      name: 'Midnight Electric Deluxe',
    };
    const eventsApi = createStubEventsApi({
      update: vi.fn().mockResolvedValue(updatedEvent),
    });

    render(<AdminEventsPage eventsApi={eventsApi} />);

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /edit/i }));
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Midnight Electric Deluxe');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(eventsApi.update).toHaveBeenCalledWith(
        'e1',
        expect.objectContaining({ name: 'Midnight Electric Deluxe' })
      );
    });
    expect(
      await screen.findByText('Midnight Electric Deluxe')
    ).toBeInTheDocument();
  });

  it('adds seats to an event via AddSeatsModal and updates seat count', async () => {
    const user = userEvent.setup();
    const updatedEvent: EventItem = {
      ...existingEvent,
      seatsAvailable: 200,
    };
    const eventsApi = createStubEventsApi({
      addSeats: vi.fn().mockResolvedValue(updatedEvent),
    });

    render(<AdminEventsPage eventsApi={eventsApi} />);

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add seats/i }));
    const dialog = screen.getByRole('dialog');
    const seatsInput = within(dialog).getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '50');
    await user.click(within(dialog).getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 50);
    });
    expect(await screen.findByText('200')).toBeInTheDocument();
  });

  it('deletes an event when Delete is clicked', async () => {
    const user = userEvent.setup();
    const eventsApi = createStubEventsApi({
      remove: vi.fn().mockResolvedValue(undefined),
    });

    render(<AdminEventsPage eventsApi={eventsApi} />);

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete/i }));

    await waitFor(() => {
      expect(eventsApi.remove).toHaveBeenCalledWith('e1');
    });
    expect(
      screen.queryByText('Midnight Electric Live')
    ).not.toBeInTheDocument();
  });

  it('displays error AlertBanner when deleting an event with bookings fails', async () => {
    const user = userEvent.setup();
    const eventsApi = createStubEventsApi({
      remove: vi
        .fn()
        .mockRejectedValue(
          new Error('Cannot delete an event with existing bookings')
        ),
    });

    render(<AdminEventsPage eventsApi={eventsApi} />);

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /cannot delete an event with existing bookings/i
    );
    expect(screen.getByText('Midnight Electric Live')).toBeInTheDocument();
  });

  it('disables Delete button and shows deleting state while removal is pending', async () => {
    const user = userEvent.setup();
    let resolveDelete!: () => void;
    const remove = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveDelete = resolve;
        })
    );
    const eventsApi = createStubEventsApi({ remove });

    render(<AdminEventsPage eventsApi={eventsApi} />);

    expect(
      await screen.findByText('Midnight Electric Live')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^delete$/i }));

    const deletingButton = await screen.findByRole('button', {
      name: /deleting\.\.\./i,
    });
    expect(deletingButton).toBeDisabled();

    resolveDelete();

    await waitFor(() => {
      expect(
        screen.queryByText('Midnight Electric Live')
      ).not.toBeInTheDocument();
    });
  });
});

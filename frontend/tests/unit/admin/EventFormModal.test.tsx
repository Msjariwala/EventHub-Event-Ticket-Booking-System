import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../../../src/domain/types/event';
import { ApiError } from '../../../src/infrastructure/api/httpClient';
import { EventFormModal } from '../../../src/presentation/components/EventFormModal';

describe('EventFormModal', () => {
  it('submits new event payload to onSubmit in create mode', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(<EventFormModal onSubmit={onSubmit} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText(/event code/i), 'CONF-2027-99');
    await user.type(screen.getByLabelText(/event name/i), 'Dev Summit');
    await user.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T18:30');
    await user.type(screen.getByLabelText(/ticket price/i), '99.5');
    await user.type(screen.getByLabelText(/seats available/i), '120');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        eventCode: 'CONF-2027-99',
        name: 'Dev Summit',
        venue: 'Grand Hall',
        category: 'conference',
        dateTime: new Date('2027-06-15T18:30').toISOString(),
        ticketPrice: 99.5,
        seatsAvailable: 120,
      });
    });
  });

  it('prefills fields in edit mode and submits updated payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const existingEvent: EventItem = {
      id: 'e1',
      eventCode: 'CONC-2027-01',
      name: 'Old Show Name',
      venue: 'Starlight Arena',
      category: 'concert',
      dateTime: '2027-04-18T19:30:00.000Z',
      ticketPrice: 75,
      seatsAvailable: 50,
      createdAt: '',
      updatedAt: '',
    };

    render(
      <EventFormModal
        initialEvent={existingEvent}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />
    );

    const nameInput = screen.getByLabelText(/event name/i);
    expect(nameInput).toHaveValue('Old Show Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Show Name');

    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'CONC-2027-01',
          name: 'Updated Show Name',
          ticketPrice: 75,
          seatsAvailable: 50,
        })
      );
    });
  });

  it('displays API error alert when event submission rejects', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new ApiError(409, 'CONFLICT', 'Event with code "CONF-1" already exists')
      );

    render(<EventFormModal onSubmit={onSubmit} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText(/event code/i), 'CONF-1');
    await user.type(screen.getByLabelText(/event name/i), 'Dev Summit');
    await user.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T18:30');
    await user.type(screen.getByLabelText(/ticket price/i), '50');
    await user.type(screen.getByLabelText(/seats available/i), '20');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event with code "CONF-1" already exists'
    );
  });

  it('shows validation alert when creating an event with ticket price 0 or seats 0', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<EventFormModal onSubmit={onSubmit} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText(/event code/i), 'CONF-2027-00');
    await user.type(screen.getByLabelText(/event name/i), 'Zero Price Event');
    await user.type(screen.getByLabelText(/venue/i), 'Grand Hall');
    await user.type(screen.getByLabelText(/date & time/i), '2027-06-15T18:30');
    await user.type(screen.getByLabelText(/ticket price/i), '0');
    await user.type(screen.getByLabelText(/seats available/i), '10');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /ticket price must be greater than 0/i
    );
    expect(onSubmit).not.toHaveBeenCalled();

    const priceInput = screen.getByLabelText(/ticket price/i);
    const seatsInput = screen.getByLabelText(/seats available/i);
    await user.clear(priceInput);
    await user.type(priceInput, '25');
    await user.clear(seatsInput);
    await user.type(seatsInput, '0');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /seats available must be a whole number of at least 1/i
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

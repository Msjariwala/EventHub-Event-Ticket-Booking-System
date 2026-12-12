import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventItem } from '../../../src/domain/types/event';
import { AddSeatsModal } from '../../../src/presentation/components/AddSeatsModal';

const sampleEvent: EventItem = {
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
};

describe('AddSeatsModal', () => {
  it('submits positive whole-number seat count to onSubmit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <AddSeatsModal event={sampleEvent} onSubmit={onSubmit} onClose={vi.fn()} />
    );

    const input = screen.getByLabelText(/seats to add/i);
    await user.clear(input);
    await user.type(input, '50');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(50);
    });
  });

  it('shows validation alert when seats count is less than 1', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <AddSeatsModal event={sampleEvent} onSubmit={onSubmit} onClose={vi.fn()} />
    );

    const input = screen.getByLabelText(/seats to add/i);
    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /whole number of at least 1/i
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

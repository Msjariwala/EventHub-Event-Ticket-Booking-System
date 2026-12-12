import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchFilterBar } from '../../../src/presentation/components/SearchFilterBar';

describe('SearchFilterBar', () => {
  it('submits multi-criteria search filters to onSearch', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();

    render(<SearchFilterBar onSearch={onSearch} onReset={vi.fn()} />);

    await user.type(screen.getByLabelText(/event name/i), 'Electric');
    await user.type(screen.getByLabelText(/venue/i), 'Arena');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/min price/i), '20');
    await user.type(screen.getByLabelText(/max price/i), '120');

    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Electric',
        venue: 'Arena',
        category: 'concert',
        minPrice: '20',
        maxPrice: '120',
      })
    );
  });

  it('clears all filter fields and triggers onReset when Clear is clicked', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();

    render(<SearchFilterBar onSearch={vi.fn()} onReset={onReset} />);

    const nameInput = screen.getByLabelText(/event name/i);
    await user.type(nameInput, 'Summit');
    expect(nameInput).toHaveValue('Summit');

    await user.click(screen.getByRole('button', { name: /clear/i }));

    expect(nameInput).toHaveValue('');
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});

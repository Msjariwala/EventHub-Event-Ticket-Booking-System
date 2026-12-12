import { FormEvent, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { EventItem } from '../../domain/types/event';
import { AlertBanner } from './AlertBanner';
import { ModalShell } from './ModalShell';

export interface AddSeatsModalProps {
  event: EventItem;
  onSubmit: (seats: number) => Promise<void>;
  onClose: () => void;
}

/**
 * Accessible modal dialog allowing Admins to add seats to an existing event.
 */
export function AddSeatsModal({
  event,
  onSubmit,
  onClose,
}: AddSeatsModalProps) {
  const [seatsInput, setSeatsInput] = useState('10');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedSeats = Number(seatsInput);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setError('Seats to add must be a whole number of at least 1');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsedSeats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      titleId="add-seats-title"
      title="Add Seats"
      subtitle={`${event.name} · Current: ${event.seatsAvailable} seats`}
      maxWidthClass="max-w-sm"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <AlertBanner message={error} />}

        <div>
          <label
            htmlFor="add-seats-input"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Seats to Add
          </label>
          <input
            id="add-seats-input"
            type="number"
            min={1}
            step={1}
            required
            value={seatsInput}
            onChange={(e) => setSeatsInput(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            <PlusCircle className="h-4 w-4" />
            {submitting ? 'Updating...' : 'Add Seats'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

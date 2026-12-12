import { FormEvent, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { CreateEventPayload, EventItem } from '../../domain/types/event';
import { AlertBanner } from './AlertBanner';
import { ModalShell } from './ModalShell';

export interface EventFormModalProps {
  initialEvent?: EventItem | null;
  onSubmit: (payload: CreateEventPayload) => Promise<void>;
  onClose: () => void;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

const LABEL_CLASS =
  'mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300';

function toLocalDatetimeInput(isoValue?: string): string {
  if (!isoValue) {
    return '';
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function validateEventFields(fields: {
  eventCode: string;
  name: string;
  venue: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}): string | null {
  if (!fields.eventCode.trim() || !fields.name.trim() || !fields.venue.trim()) {
    return 'Event code, name, and venue are required';
  }
  const parsedDate = new Date(fields.dateTime);
  if (!fields.dateTime || Number.isNaN(parsedDate.getTime())) {
    return 'A valid event date and time is required';
  }
  const parsedPrice = Number(fields.ticketPrice);
  if (
    fields.ticketPrice.trim() === '' ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice <= 0
  ) {
    return 'Ticket price must be greater than 0';
  }
  const parsedSeats = Number(fields.seatsAvailable);
  if (
    fields.seatsAvailable.trim() === '' ||
    !Number.isInteger(parsedSeats) ||
    parsedSeats < 1
  ) {
    return 'Seats available must be a whole number of at least 1';
  }
  return null;
}

/**
 * Responsive modal form for Admin event creation and editing.
 */
export function EventFormModal({
  initialEvent,
  onSubmit,
  onClose,
}: EventFormModalProps) {
  const isEditing = Boolean(initialEvent);

  const [eventCode, setEventCode] = useState(initialEvent?.eventCode || '');
  const [name, setName] = useState(initialEvent?.name || '');
  const [venue, setVenue] = useState(initialEvent?.venue || '');
  const [category, setCategory] = useState(initialEvent?.category || 'concert');
  const [dateTime, setDateTime] = useState(
    toLocalDatetimeInput(initialEvent?.dateTime)
  );
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : ''
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    initialEvent ? String(initialEvent.seatsAvailable) : ''
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = validateEventFields({
      eventCode,
      name,
      venue,
      dateTime,
      ticketPrice,
      seatsAvailable,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        eventCode: eventCode.trim().toUpperCase(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        dateTime: new Date(dateTime).toISOString(),
        ticketPrice: Number(ticketPrice),
        seatsAvailable: Number(seatsAvailable),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      titleId="event-form-title"
      title={
        <>
          <CalendarPlus className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          {isEditing ? 'Edit Event' : 'New Event'}
        </>
      }
      maxWidthClass="max-w-lg"
      closeLabel="Close event dialog"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <AlertBanner message={error} />}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="event-code" className={LABEL_CLASS}>
              Event Code
            </label>
            <input
              id="event-code"
              type="text"
              required
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              placeholder="CONF-2027-01"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="event-category" className={LABEL_CLASS}>
              Category
            </label>
            <select
              id="event-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="comedy">Comedy</option>
              <option value="workshop">Workshop</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="event-name" className={LABEL_CLASS}>
            Event Name
          </label>
          <input
            id="event-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Annual Tech Summit"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="event-venue" className={LABEL_CLASS}>
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Metro Arena"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="event-datetime" className={LABEL_CLASS}>
              Date &amp; Time
            </label>
            <input
              id="event-datetime"
              type="datetime-local"
              required
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="event-price" className={LABEL_CLASS}>
              Ticket Price ($)
            </label>
            <input
              id="event-price"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="event-seats" className={LABEL_CLASS}>
              Seats Available
            </label>
            <input
              id="event-seats"
              type="number"
              min="1"
              step="1"
              required
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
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
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : isEditing
                ? 'Save Changes'
                : 'Create Event'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

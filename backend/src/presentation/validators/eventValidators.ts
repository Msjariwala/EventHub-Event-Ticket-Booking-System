import { z } from 'zod';

const emptyStringToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const normalizeEndDateInput = (value: unknown) => {
  const cleaned = emptyStringToUndefined(value);
  if (typeof cleaned === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cleaned.trim())) {
    return `${cleaned.trim()}T23:59:59.999Z`;
  }
  return cleaned;
};

const requiredText = (message: string) =>
  z.string({ required_error: message }).trim().min(1, message);

const optionalText = () =>
  z.preprocess(emptyStringToUndefined, z.string().trim().optional());

export const createEventSchema = z.object({
  eventCode: requiredText('Event code is required'),
  name: requiredText('Event name is required'),
  venue: requiredText('Venue is required'),
  category: requiredText('Category is required'),
  dateTime: z.coerce.date({
    required_error: 'A valid event date and time is required',
    invalid_type_error: 'A valid event date and time is required',
  }),
  ticketPrice: z
    .number({ required_error: 'Ticket price is required' })
    .finite('Ticket price must be greater than 0')
    .gt(0, 'Ticket price must be greater than 0'),
  seatsAvailable: z
    .number({ required_error: 'Seats available is required' })
    .int('Seats available must be a whole number of at least 1')
    .min(1, 'Seats available must be a whole number of at least 1'),
});

export const searchEventsQuerySchema = z.object({
  name: optionalText(),
  venue: optionalText(),
  category: optionalText(),
  startDate: z.preprocess(
    emptyStringToUndefined,
    z.coerce.date({ invalid_type_error: 'Invalid startDate' }).optional()
  ),
  endDate: z.preprocess(
    normalizeEndDateInput,
    z.coerce.date({ invalid_type_error: 'Invalid endDate' }).optional()
  ),
  minPrice: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number({ invalid_type_error: 'Invalid minPrice' }).min(0).optional()
  ),
  maxPrice: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number({ invalid_type_error: 'Invalid maxPrice' }).min(0).optional()
  ),
});

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID format'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ required_error: 'Seats must be a whole number of at least 1' })
    .int('Seats must be a whole number of at least 1')
    .min(1, 'Seats must be a whole number of at least 1'),
});

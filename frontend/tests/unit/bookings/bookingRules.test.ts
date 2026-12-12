import { describe, expect, it } from 'vitest';
import { canCancelBooking } from '../../../src/domain/bookings/bookingRules';

describe('bookingRules - canCancelBooking', () => {
  const now = new Date('2026-12-11T12:00:00.000Z');

  it('returns true only when booking is CONFIRMED and event has not started yet', () => {
    expect(
      canCancelBooking(
        {
          status: 'CONFIRMED',
          event: { dateTime: '2027-04-18T19:30:00.000Z' },
        },
        now
      )
    ).toBe(true);

    expect(
      canCancelBooking(
        {
          status: 'CANCELLED',
          event: { dateTime: '2027-04-18T19:30:00.000Z' },
        },
        now
      )
    ).toBe(false);

    expect(
      canCancelBooking(
        {
          status: 'CONFIRMED',
          event: { dateTime: '2026-12-11T11:59:59.000Z' },
        },
        now
      )
    ).toBe(false);
  });
});

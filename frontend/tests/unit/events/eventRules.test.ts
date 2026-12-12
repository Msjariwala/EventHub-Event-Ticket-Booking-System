import { describe, expect, it } from 'vitest';
import { canBookEvent } from '../../../src/domain/events/eventRules';

describe('eventRules - canBookEvent', () => {
  const now = new Date('2026-12-11T12:00:00.000Z');

  it('returns true only when event is upcoming and has seats available', () => {
    expect(
      canBookEvent(
        { dateTime: '2027-05-01T18:00:00.000Z', seatsAvailable: 5 },
        now
      )
    ).toBe(true);

    expect(
      canBookEvent(
        { dateTime: '2027-05-01T18:00:00.000Z', seatsAvailable: 0 },
        now
      )
    ).toBe(false);

    expect(
      canBookEvent(
        { dateTime: '2026-12-11T11:59:59.000Z', seatsAvailable: 5 },
        now
      )
    ).toBe(false);
  });
});

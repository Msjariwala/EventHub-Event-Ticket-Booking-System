import { describe, expect, it } from 'vitest';
import {
  EVENT_CATEGORIES,
  HERO_BANNER_IMAGE,
  getCategoryTheme,
} from '../../../src/presentation/theme/eventTheme';

describe('eventTheme', () => {
  it('returns curated image and metadata styling for known categories case-insensitively', () => {
    const concert = getCategoryTheme('Concert');
    expect(concert.image).toBe('/images/cat-concert.jpg');
    expect(concert.label).toBe('Concert');

    const workshop = getCategoryTheme('  workshop ');
    expect(workshop.image).toBe('/images/cat-workshop.jpg');
    expect(workshop.label).toBe('Workshop');
  });

  it('falls back to default hero banner theme for unknown categories', () => {
    const unknown = getCategoryTheme('festival');
    expect(unknown.image).toBe(HERO_BANNER_IMAGE);
    expect(unknown.label).toBe('Live Event');
    expect(EVENT_CATEGORIES.length).toBeGreaterThanOrEqual(7);
  });
});

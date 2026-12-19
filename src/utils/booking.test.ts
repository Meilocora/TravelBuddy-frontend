import { describe, expect, it } from '@jest/globals';

import { getBookingSearchUrl } from './booking';
import { Stage } from '../models';

const NOW = new Date(2026, 9, 5, 15, 30); // 05.10.2026

function createStage(
  overrides: Partial<Stage> = {},
  accommodation: Partial<Stage['accommodation']> = {},
): Stage {
  return {
    title: 'Kyoto',
    country: { name: 'Japan' },
    scheduled_start_time: '10.10.2026',
    scheduled_end_time: '14.10.2026',
    accommodation: { place: '', booked: false, ...accommodation },
    ...overrides,
  } as Stage;
}

function getParams(stage: Stage): Record<string, string> | undefined {
  const url = getBookingSearchUrl(stage, NOW);
  return url ? Object.fromEntries(new URL(url).searchParams) : undefined;
}

describe('getBookingSearchUrl', () => {
  it('searches the stage title from arrival to departure day', () => {
    expect(getBookingSearchUrl(createStage(), NOW)).toBe(
      'https://www.booking.com/searchresults.html?ss=Kyoto%2C%20Japan&checkin=2026-10-10&checkout=2026-10-14',
    );
  });

  it('prefers the planned accommodation over the title', () => {
    expect(getParams(createStage({}, { place: 'Hotel Müller & Co' }))?.ss).toBe(
      'Hotel Müller & Co, Japan',
    );
  });

  it('does not repeat the country and works without one', () => {
    expect(getParams(createStage({ title: 'Nara, japan' }))?.ss).toBe(
      'Nara, japan',
    );
    expect(getParams(createStage({ country: null }))?.ss).toBe('Kyoto');
  });

  it('starts today if the stage is already running', () => {
    const stage = createStage({ scheduled_start_time: '01.10.2026' });

    expect(getParams(stage)?.checkin).toBe('2026-10-05');
  });

  it('offers no search when there is nothing to book', () => {
    const booked = createStage({}, { booked: true });
    const dayTrip = createStage({ scheduled_end_time: '10.10.2026' });
    const over = createStage({
      scheduled_start_time: '01.09.2026',
      scheduled_end_time: '04.09.2026',
    });
    const lastDay = createStage({
      scheduled_start_time: '01.10.2026',
      scheduled_end_time: '05.10.2026',
    });

    for (const stage of [booked, dayTrip, over, lastDay]) {
      expect(getBookingSearchUrl(stage, NOW)).toBeUndefined();
    }
  });
});

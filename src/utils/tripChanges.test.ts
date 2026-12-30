import { describe, expect, it } from '@jest/globals';

import { TripPlanChange } from '../models';
import {
  canEditWithPlanner,
  changeFieldLines,
  changeTitle,
  countChanges,
  formatChangeValue,
} from './tripChanges';

function change(overrides: Partial<TripPlanChange>): TripPlanChange {
  return {
    action: 'changed',
    kind: 'activity',
    name: 'Tram 28 ride',
    stage: 'Lisbon',
    ...overrides,
  };
}

describe('changeTitle', () => {
  it('names what happens to which kind of part', () => {
    expect(changeTitle(change({ action: 'added' }))).toBe('New activity');
    expect(changeTitle(change({ kind: 'accommodation' }))).toBe('Stay changed');
    expect(changeTitle(change({ action: 'removed', kind: 'stage' }))).toBe(
      'Stage removed',
    );
  });

  it('says that a removed place only leaves the stage', () => {
    expect(changeTitle(change({ action: 'removed', kind: 'place' }))).toBe(
      'Place removed from the stage',
    );
  });
});

describe('formatChangeValue', () => {
  it('formats amounts, dates, times, lists and yes/no like the app', () => {
    expect(formatChangeValue('budget', 900)).toBe('900 €');
    expect(formatChangeValue('costs', 2500)).toBe('2.5k €');
    expect(formatChangeValue('start_date', '2027-05-01')).toBe('1.5.2027');
    expect(formatChangeValue('start_time', '2027-05-05T09:30:00')).toBe(
      '5.5. 09:30',
    );
    expect(formatChangeValue('countries', ['Portugal', 'Spain'])).toBe(
      'Portugal, Spain',
    );
    expect(formatChangeValue('booked', true)).toBe('yes');
    expect(formatChangeValue('place', '')).toBe('—');
    expect(formatChangeValue('duration_days', 4)).toBe('4');
  });
});

describe('changeFieldLines', () => {
  it('shows old and new values, but only a note for coordinates and links', () => {
    expect(
      changeFieldLines([
        { field: 'budget', old: 800, new: 900 },
        { field: 'latitude', old: 38.7, new: 38.8 },
        { field: 'longitude', old: -9.1, new: -9.2 },
        { field: 'link', old: '', new: 'https://example.com' },
        { field: 'place_of_arrival', old: 'Porto', new: 'Braga' },
      ]),
    ).toEqual([
      'Budget: 800 € → 900 €',
      'Location updated',
      'Link updated',
      'To: Porto → Braga',
    ]);
  });

  it('is empty for added and removed parts', () => {
    expect(changeFieldLines(undefined)).toEqual([]);
  });
});

describe('countChanges', () => {
  it('counts in words', () => {
    expect(countChanges([change({})])).toBe('1 change');
    expect(countChanges([change({}), change({})])).toBe('2 changes');
  });
});

describe('canEditWithPlanner', () => {
  const today = new Date(2027, 4, 10, 15, 30);

  it('allows journeys that end today or later, also under way', () => {
    expect(canEditWithPlanner('10.05.2027', today)).toBe(true);
    expect(canEditWithPlanner('01.06.2027', today)).toBe(true);
  });

  it('refuses journeys that are over', () => {
    expect(canEditWithPlanner('09.05.2027', today)).toBe(false);
  });
});

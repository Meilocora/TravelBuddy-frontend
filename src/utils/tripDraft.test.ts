import { describe, expect, it } from '@jest/globals';

import { TripDraft } from '../models';
import {
  countDraftErrors,
  describeErrorLocation,
  draftDateRange,
  formatDraftTime,
} from './tripDraft';

const DRAFT = {
  name: 'Portugal Coast',
  start_date: '2027-05-01',
  duration_days: 14,
  stages: [{ title: 'Lisbon' }, { title: 'Porto' }],
} as unknown as TripDraft;

describe('trip draft helpers', () => {
  it('shows the travel dates, counting the first day', () => {
    expect(draftDateRange(DRAFT)).toBe('1.5.2027 – 14.5.2027');
  });

  it('shows a transport time without the year', () => {
    expect(formatDraftTime('2027-05-04T09:30:00')).toBe('4.5. 09:30');
  });

  it('describes where a problem is in words', () => {
    expect(
      describeErrorLocation('stages[1].transportations[0].start_time', DRAFT),
    ).toBe('Stage 2 (Porto) › Transport 1 › start time');
    expect(describeErrorLocation('name', DRAFT)).toBe('name');
    expect(describeErrorLocation('', DRAFT)).toBe('Journey');
  });

  it('counts every message of every problem', () => {
    expect(
      countDraftErrors([
        { location: 'name', messages: ['taken', 'too long'] },
        { location: 'budget', messages: ['too small'] },
      ]),
    ).toBe(3);
    expect(countDraftErrors(null)).toBe(0);
  });
});

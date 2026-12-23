import { describe, expect, it } from '@jest/globals';

import { Icons } from '../models';
import { describeStep, secondsSince } from './tripTurn';

const AT = '2026-12-23T10:00:00Z';

describe('describeStep', () => {
  it('names what the planner did, with the detail', () => {
    expect(
      describeStep({ kind: 'search', detail: 'Porto hotels', at: AT }),
    ).toEqual({
      icon: Icons.search,
      text: 'Searched “Porto hotels”',
    });
    expect(describeStep({ kind: 'read', detail: 'cp.pt', at: AT }).text).toBe(
      'Read cp.pt',
    );
    expect(
      describeStep({ kind: 'geocode', detail: 'Porto Campanhã', at: AT }).text,
    ).toBe('Located Porto Campanhã');
    expect(
      describeStep({ kind: 'save_draft', detail: null, at: AT }).text,
    ).toBe('Saved the draft');
  });

  it('marks a draft check with problems as a warning', () => {
    expect(
      describeStep({
        kind: 'draft_checked',
        detail: null,
        problems: 0,
        at: AT,
      }),
    ).toEqual({
      icon: Icons.checkmarkOutline,
      text: 'Checked the draft: valid',
    });
    expect(
      describeStep({
        kind: 'draft_checked',
        detail: null,
        problems: 1,
        at: AT,
      }),
    ).toEqual({
      icon: Icons.warning,
      text: 'Checked the draft: 1 problem to fix',
      warning: true,
    });
  });
});

describe('secondsSince', () => {
  it('counts the seconds and never goes below zero', () => {
    const start = Date.parse(AT);
    expect(secondsSince(AT, start + 83_400)).toBe(83);
    // The phone's clock is behind the server's
    expect(secondsSince(AT, start - 5_000)).toBe(0);
    expect(secondsSince('not a date', start)).toBe(0);
  });
});

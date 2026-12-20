import { describe, expect, it } from '@jest/globals';

import { LocationType, PlaceSuggestion } from '../models';
import {
  formatCost,
  suggestionKey,
  toMapLocation,
  toPlaceFormValues,
} from './placeSuggestions';

const suggestion: PlaceSuggestion = {
  name: 'Fushimi Inari Taisha',
  description: 'Shrine with thousands of red torii gates.',
  latitude: 34.9671,
  longitude: 135.7727,
  link: 'https://inari.jp',
};

describe('toPlaceFormValues', () => {
  it('fills every field create-place expects, as an open, unfavored place', () => {
    const values = toPlaceFormValues(suggestion, 3);

    expect(values.countryId.value).toBe(3);
    expect(values.name.value).toBe('Fushimi Inari Taisha');
    expect(values.description.value).toBe(suggestion.description);
    expect(values.latitude.value).toBe(34.9671);
    expect(values.longitude.value).toBe(135.7727);
    expect(values.link.value).toBe('https://inari.jp');
    expect(values.visited.value).toBe(false);
    expect(values.favorite.value).toBe(false);
    expect(
      Object.values(values).every(
        (field) => field.isValid && field.errors.length === 0,
      ),
    ).toBe(true);
  });
});

describe('toMapLocation', () => {
  it('shows the suggestion as a place marker at its coordinates', () => {
    const location = toMapLocation(suggestion);

    expect(location.locationType).toBe(LocationType.placeToVisit);
    expect(location.data).toEqual({
      name: 'Fushimi Inari Taisha',
      latitude: 34.9671,
      longitude: 135.7727,
    });
    expect(location.done).toBe(false);
  });
});

describe('formatCost', () => {
  it('rounds to cents', () => {
    expect(formatCost(0.0431)).toBe('$0.04');
    expect(formatCost(0.375)).toBe('$0.38');
  });

  it('does not show tiny costs as $0.00', () => {
    expect(formatCost(0.004)).toBe('less than $0.01');
    expect(formatCost(0)).toBe('less than $0.01');
  });
});

describe('suggestionKey', () => {
  it('identifies a suggestion by its name', () => {
    expect(suggestionKey(suggestion)).toBe('Fushimi Inari Taisha');
  });
});

import { describe, expect, it } from '@jest/globals';

import { countPlaces, getPlaceList } from './places';
import { PlaceToVisit } from '../models';

function createPlace(
  name: string,
  overrides: Partial<PlaceToVisit> = {},
): PlaceToVisit {
  return {
    name,
    description: '',
    visited: false,
    favorite: false,
    stageIds: [],
    ...overrides,
  } as PlaceToVisit;
}

const PLACES = [
  createPlace('Penang Hill', { stageIds: [3] }),
  createPlace('Petronas Towers', { visited: true, favorite: true }),
  createPlace('Cameron Highlands'),
  createPlace('Jalan Alor', { favorite: true, stageIds: [1] }),
];

const names = (places: PlaceToVisit[]) => places.map((place) => place.name);

describe('getPlaceList', () => {
  it('lists open places first, then favorites, then by name', () => {
    expect(names(getPlaceList(PLACES))).toEqual([
      'Jalan Alor',
      'Cameron Highlands',
      'Penang Hill',
      'Petronas Towers',
    ]);
  });

  it('turns only the order of the names around', () => {
    expect(names(getPlaceList(PLACES, { sort: 'desc' }))).toEqual([
      'Jalan Alor',
      'Penang Hill',
      'Cameron Highlands',
      'Petronas Towers',
    ]);
  });

  it('combines filter and search and ignores case and outer spaces', () => {
    expect(
      names(getPlaceList(PLACES, { filter: 'open', searchTerm: ' PE' })),
    ).toEqual(['Penang Hill']);
  });

  it('does not change the original list', () => {
    const before = names(PLACES);
    getPlaceList(PLACES);
    expect(names(PLACES)).toEqual(before);
  });
});

describe('countPlaces', () => {
  it('counts every filter; visited places never count as not planned', () => {
    expect(countPlaces(PLACES)).toEqual({
      all: 4,
      open: 3,
      favorites: 2,
      notPlanned: 1,
      visited: 1,
    });
  });

  it('treats missing stageIds as not planned', () => {
    const places = [createPlace('Melaka', { stageIds: undefined })];
    expect(countPlaces(places).notPlanned).toBe(1);
  });
});

import { PlaceToVisit } from '../models';

export type PlaceFilter =
  | 'all'
  | 'open'
  | 'favorites'
  | 'notPlanned'
  | 'visited';

/** Still to be seen, but not part of any stage yet. */
export function isNotPlanned(place: PlaceToVisit): boolean {
  return !place.visited && !place.stageIds?.length;
}

const FILTERS: Record<PlaceFilter, (place: PlaceToVisit) => boolean> = {
  all: () => true,
  open: (place) => !place.visited,
  favorites: (place) => place.favorite,
  notPlanned: isNotPlanned,
  visited: (place) => place.visited,
};

/** How many places each filter shows. */
export function countPlaces(
  places: PlaceToVisit[],
): Record<PlaceFilter, number> {
  return {
    all: places.length,
    open: places.filter(FILTERS.open).length,
    favorites: places.filter(FILTERS.favorites).length,
    notPlanned: places.filter(FILTERS.notPlanned).length,
    visited: places.filter(FILTERS.visited).length,
  };
}

interface PlaceListOptions {
  filter?: PlaceFilter;
  searchTerm?: string;
  sort?: 'asc' | 'desc';
}

/**
 * Filters and sorts places for a list: places still to be seen first, then
 * favorites, then by name. `sort` only turns the order of the names around.
 */
export function getPlaceList(
  places: PlaceToVisit[],
  { filter = 'all', searchTerm = '', sort = 'asc' }: PlaceListOptions = {},
): PlaceToVisit[] {
  const term = searchTerm.trim().toLowerCase();
  const direction = sort === 'asc' ? 1 : -1;

  return places
    .filter(FILTERS[filter])
    .filter((place) => place.name.toLowerCase().includes(term))
    .sort(
      (a, b) =>
        Number(a.visited) - Number(b.visited) ||
        Number(b.favorite) - Number(a.favorite) ||
        a.name.localeCompare(b.name) * direction,
    );
}

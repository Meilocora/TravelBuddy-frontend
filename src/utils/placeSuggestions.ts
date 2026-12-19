import {
  Location,
  LocationType,
  PlaceFormValues,
  PlaceSuggestion,
} from '../models';

/** Longest text the backend accepts as wishes for the suggestions. */
export const MAX_WISHES_LENGTH = 300;

function field<T>(value: T) {
  return { value, isValid: true, errors: [] };
}

/** The form values create-place expects, for a suggestion the user picked. */
export function toPlaceFormValues(
  suggestion: PlaceSuggestion,
  countryId: number,
): PlaceFormValues {
  return {
    countryId: field(countryId),
    name: field(suggestion.name),
    description: field(suggestion.description),
    visited: field(false),
    favorite: field(false),
    latitude: field(suggestion.latitude),
    longitude: field(suggestion.longitude),
    link: field(suggestion.link),
  };
}

/** A marker for the map screen, to check where a suggestion lies. */
export function toMapLocation(suggestion: PlaceSuggestion): Location {
  return {
    belonging: 'Undefined',
    locationType: LocationType.placeToVisit,
    data: {
      name: suggestion.name,
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
    },
    done: false,
  };
}

/**
 * Suggestions are identified by name: the backend never returns two with
 * the same name, and the list only lives while the screen is open.
 */
export function suggestionKey(suggestion: PlaceSuggestion): string {
  return suggestion.name;
}

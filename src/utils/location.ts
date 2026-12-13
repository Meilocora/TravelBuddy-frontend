import { LatLng, Region } from 'react-native-maps';
import Constants from 'expo-constants';
import * as ExpoLocation from 'expo-location';
import { generateColorsSet } from './generator';
import {
  Journey,
  Location,
  LocationType,
  MapScopeType,
  MediumLocation,
  Stage,
  PlaceToVisit,
  TransportationType,
} from '../models';
import { parseDateAndTime, parseEndDate } from './formatting';
import { Medium } from '../models/media';

const GOOGLE_API_KEY =
  Constants.expoConfig?.extra?.googleApiKey ||
  process.env.REACT_APP_GOOGLE_API_KEY;

export function getMapPreview({ latitude, longitude }: LatLng) {
  const imagePreviewUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${latitude},${longitude}&zoom=14&size=400x200&maptype=roadmap&markers=color:red%7Clabel:S%7C${latitude},${longitude}&key=${GOOGLE_API_KEY}`;
  return imagePreviewUrl;
}

export async function getAddress({ latitude, longitude }: LatLng) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_API_KEY}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Failed to fetch address!');
  }

  const data = await response.json();
  const address = data.results[0].formatted_address;

  return address;
}

export async function getPlaceDetails(place: any): Promise<LatLng> {
  const url = `https://places.googleapis.com/v1/places/${place.placeId}?fields=location&key=${GOOGLE_API_KEY}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Failed to fetch address!');
  }

  const data = await response.json();
  const latLng = {
    latitude: data.location.latitude,
    longitude: data.location.longitude,
  };

  return latLng;
}

export const useLocationPermissions = () => {
  const verifyPermissions = async () => {
    // Check current status
    const { status } = await ExpoLocation.getForegroundPermissionsAsync();

    if (status !== 'granted') {
      // Request permissions
      const { status: requestStatus } =
        await ExpoLocation.requestForegroundPermissionsAsync();
      return requestStatus === 'granted';
    }

    return true;
  };

  return { verifyPermissions };
};

/**
 * Gets the current location of the user.
 * @returns {Promise<{ latitude: number; longitude: number }>} The user's current location.
 */
export async function getCurrentLocation(): Promise<{
  latitude: number;
  longitude: number;
}> {
  const location = await ExpoLocation.getCurrentPositionAsync();
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  };
}

export async function getRegionForLocations(
  locations: Location[],
): Promise<Region> {
  if (locations.length === 0) {
    // Default region if no locations are available
    const { verifyPermissions } = useLocationPermissions();
    const location = await getCurrentLocation();
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 0.1,
      longitudeDelta: 0.04,
    };
  }

  const latitudes = locations.map((loc) => loc.data.latitude);
  const longitudes = locations.map((loc) => loc.data.longitude);

  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  const latitude = (minLat + maxLat) / 2;
  const longitude = (minLng + maxLng) / 2;
  const latitudeDelta = (maxLat - minLat) * 1.2; // Add padding (20%)
  const longitudeDelta = (maxLng - minLng) * 1.2; // Add padding (20%)

  return {
    latitude,
    longitude,
    latitudeDelta,
    longitudeDelta,
  };
}

export async function getRegionForMediumLocations(
  locations: MediumLocation[],
): Promise<Region> {
  if (locations.length === 0) {
    // Default region if no locations are available
    const { verifyPermissions } = useLocationPermissions();
    const location = await getCurrentLocation();
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 0.1,
      longitudeDelta: 0.04,
    };
  }

  const latitudes = locations.map((loc) => loc.latitude);
  const longitudes = locations.map((loc) => loc.longitude);

  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  let latitude = (minLat + maxLat) / 2;
  let longitude = (minLng + maxLng) / 2;
  let latitudeDelta = (maxLat - minLat) * 1.2; // Add padding (20%)
  let longitudeDelta = (maxLng - minLng) * 1.2; // Add padding (20%)

  if (latitudeDelta > 80 || longitudeDelta > 80) {
    const { verifyPermissions } = useLocationPermissions();
    const location = await getCurrentLocation();

    return {
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 10,
      longitudeDelta: 10,
    };
  }

  return {
    latitude,
    longitude,
    latitudeDelta,
    longitudeDelta,
  };
}

export function getMapLocationsFromJourney(
  journey: Journey,
  showPastLocations: boolean,
): Location[] | undefined {
  if (!journey || !journey.stages || journey.stages.length === 0) {
    return undefined;
  }

  return journey.stages.flatMap(
    (stage) => getMapLocationsFromStage(stage, showPastLocations) ?? [],
  );
}

/**
 * Locations of a stage. "belonging" is the stage's country, so that the
 * journey map can color the stages of the same country alike.
 */
export function getMapLocationsFromStage(
  stage: Stage,
  showPastLocations: boolean,
): Location[] | undefined {
  const locations: Location[] = [];
  const currentDate = new Date();
  const belonging = stage.country?.name ?? stage.title;
  const stageIsOver = parseEndDate(stage.scheduled_end_time) < currentDate;

  for (const transportation of stage.transportations ?? []) {
    locations.push({
      id: transportation.id,
      stageName: stage.title,
      belonging,
      locationType: LocationType.transportation_departure,
      transportationType: transportation.type as TransportationType,
      data: {
        name: transportation.place_of_departure,
        latitude: transportation.departure_latitude!,
        longitude: transportation.departure_longitude!,
      },
      done: parseDateAndTime(transportation.start_time) < currentDate,
    });
    locations.push({
      id: transportation.id,
      stageName: stage.title,
      belonging,
      locationType: LocationType.transportation_arrival,
      transportationType: transportation.type as TransportationType,
      data: {
        name: transportation.place_of_arrival,
        latitude: transportation.arrival_latitude!,
        longitude: transportation.arrival_longitude!,
      },
      done: parseDateAndTime(transportation.arrival_time) < currentDate,
    });
  }
  if (stage.accommodation?.latitude && stage.accommodation?.longitude) {
    locations.push({
      id: stage.id,
      stageName: stage.title,
      belonging,
      locationType: LocationType.accommodation,
      data: {
        name: stage.accommodation.place,
        latitude: stage.accommodation.latitude,
        longitude: stage.accommodation.longitude,
      },
      done: stageIsOver,
    });
  }
  for (const activity of stage.activities ?? []) {
    if (activity.latitude && activity.longitude) {
      locations.push({
        id: activity.id,
        stageName: stage.title,
        belonging,
        locationType: LocationType.activity,
        description: activity.description || '',
        data: {
          name: activity.name,
          latitude: activity.latitude,
          longitude: activity.longitude,
        },
        done: stageIsOver,
      });
    }
  }
  for (const place of stage.placesToVisit ?? []) {
    locations.push({
      id: place.id,
      stageName: stage.title,
      belonging,
      locationType: LocationType.placeToVisit,
      description: place.description || '',
      data: {
        name: place.name,
        latitude: place.latitude,
        longitude: place.longitude,
      },
      done: place.visited || false,
      favourite: place.favorite,
    });
  }

  if (!showPastLocations) {
    return locations.filter((location) => location.done === false);
  }

  return locations;
}

function isTransportationLocation(location: Location): boolean {
  return (
    location.locationType === LocationType.transportation_departure ||
    location.locationType === LocationType.transportation_arrival
  );
}

function hasCoordinates(location: Location): boolean {
  return (
    Number.isFinite(location.data.latitude) &&
    Number.isFinite(location.data.longitude)
  );
}

/**
 * The locations the map should frame, taken from the first candidate list
 * that has any.
 *
 * Accommodations, activities and places are preferred: departure and
 * arrival points of flights would stretch the map over half the globe, so a
 * list only falls back to them if it has nothing else. Locations without
 * coordinates are skipped.
 */
export function getFocusLocations(
  ...candidates: (Location[] | undefined)[]
): Location[] {
  for (const locations of candidates) {
    const located = (locations ?? []).filter(hasCoordinates);
    const stays = located.filter(
      (location) => !isTransportationLocation(location),
    );
    if (stays.length > 0) {
      return stays;
    }
    if (located.length > 0) {
      return located;
    }
  }
  return [];
}

export function addColor(
  locations: Location[],
  stageType: MapScopeType,
): Location[] {
  if (stageType === 'Journey') {
    const uniqueBelongings = Array.from(
      new Set(locations.map((location) => location.belonging)),
    );

    if (uniqueBelongings.length > 1) {
      const colors = generateColorsSet(uniqueBelongings.length);

      // Create a mapping of belonging to colors
      const belongingColorMap = uniqueBelongings.reduce(
        (acc, stageName, index) => {
          acc[stageName] = colors[index];
          return acc;
        },
        {} as Record<string, string>,
      );

      // Assign colors to locations based on their belonging
      locations.forEach((location) => {
        location.color = belongingColorMap[location.belonging];
      });
      return locations;
    } else {
      locations.forEach((location) => {
        // delete location.color;
        location.color = undefined;
      });
      return locations;
    }
  } else {
    // Make symbols black again, if only one Stage is being shown
    locations.forEach((location) => {
      delete location.color;
    });
    return locations;
  }
}

/**
 * Gets the locations of the remaining places to visit in the specified countries, that are not connected to the shown stage
 */
export function getRemainingCountriesPlacesLocations(
  countryIds: number[],
  assignedLocations: Location[] | undefined,
  findCountriesPlaces: (countryId: number) => PlaceToVisit[] | undefined,
  showAllPlaces: boolean,
): Location[] {
  if (!showAllPlaces) {
    return [];
  }

  const remainingLocations: Location[] = [];

  for (const countryId of countryIds) {
    const allPlaces = findCountriesPlaces(countryId);

    if (!allPlaces) continue;
    for (const place of allPlaces) {
      const isAlreadyAssigned = assignedLocations?.some(
        (location) =>
          location.data.name === place.name &&
          location.locationType === LocationType.placeToVisit &&
          location.data.latitude === place.latitude &&
          location.data.longitude === place.longitude,
      );

      if (!isAlreadyAssigned) {
        const location = formatPlaceToLocation(place);
        location.belonging = 'countryLocation';
        location['color'] = 'gray';
        remainingLocations.push(location);
      }
    }
  }

  return remainingLocations;
}

export function formatPlaceToLocation(placeToVisit: PlaceToVisit): Location {
  return {
    belonging: 'Unknown',
    placeId: placeToVisit.id,
    locationType: LocationType.placeToVisit,
    data: {
      name: placeToVisit.name,
      latitude: placeToVisit.latitude,
      longitude: placeToVisit.longitude,
    },
    done: placeToVisit.visited,
    description: placeToVisit.description || '',
    favourite: placeToVisit.favorite,
  };
}

export function getLocationMarkerBaseKey(location: Location): string {
  return [
    location.locationType,
    location.placeId ?? 'no-place-id',
    location.id ?? 'no-id',
    location.belonging ?? 'no-belonging',
    location.stageName ?? 'no-stage',
    location.transportationType ?? 'no-transport-type',
    location.data.name,
    location.data.latitude,
    location.data.longitude,
  ].join('|');
}

export function getUniqueLocationMarkerEntries<T extends Location>(
  locations: T[],
): { key: string; location: T }[] {
  const keyOccurrences = new Map<string, number>();

  return locations.map((location) => {
    const baseKey = getLocationMarkerBaseKey(location);
    const occurrence = keyOccurrences.get(baseKey) ?? 0;

    keyOccurrences.set(baseKey, occurrence + 1);

    return {
      location,
      key: occurrence === 0 ? baseKey : `${baseKey}#${occurrence}`,
    };
  });
}

export function findDuplicateLocationMarkerKeys(locations: Location[]) {
  const duplicateGroups = new Map<
    string,
    { index: number; location: Location }[]
  >();

  locations.forEach((location, index) => {
    const baseKey = getLocationMarkerBaseKey(location);
    const existingGroup = duplicateGroups.get(baseKey) ?? [];

    existingGroup.push({ index, location });
    duplicateGroups.set(baseKey, existingGroup);
  });

  return Array.from(duplicateGroups.entries())
    .filter(([, group]) => group.length > 1)
    .map(([key, group]) => ({
      key,
      count: group.length,
      indices: group.map(({ index }) => index),
      items: group.map(({ location }) => ({
        locationType: location.locationType,
        name: location.data.name,
        latitude: location.data.latitude,
        longitude: location.data.longitude,
        id: location.id,
        placeId: location.placeId,
        belonging: location.belonging,
        stageName: location.stageName,
      })),
    }));
}

export function formatMediumToLocation(
  medium: Medium,
): MediumLocation | undefined {
  if (!medium.latitude || !medium.longitude) {
    return undefined;
  }
  return {
    id: medium.id,
    mediumType: medium.mediumType,
    latitude: medium.latitude!,
    longitude: medium.longitude!,
    url: medium.mediumType === 'video' ? medium.thumbnailUrl! : medium.url,
    description: medium.description || '',
    favourite: medium.favorite,
  };
}

export function getRouteLocationsNamesFromLocations(
  locations: Location[],
): string[] {
  const filteredLocations = locations.filter(
    (location) => location.locationType === LocationType.accommodation,
  );
  return filteredLocations.map((location) => location.data.name);
}

export function compareRouteLocations(
  locs1: string[],
  locs2: string[],
): boolean {
  if (locs1.length !== locs2.length) return false;

  // Check if all elements are the same
  for (let i = 0; i < locs1.length; i++) {
    if (locs1[i] !== locs2[i]) return false;
  }

  return true;
}

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000; // Erdradius in Metern
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c; // Entfernung in Metern
  return distance;
}

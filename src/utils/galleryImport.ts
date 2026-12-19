import { MediaStorageMode, MediumFormValues } from '../models/media';
import { formatDateTime } from './formatting';

/** Where the coordinates of an imported medium come from. */
export type LocationSource = 'gps' | 'estimated' | 'manual' | 'none';

/** Why a medium has no position of its own; shown in the review list. */
export type MissingLocationReason =
  | 'no-gps' // the photo was saved without GPS data
  | 'no-permission' // Android refused the original file (ACCESS_MEDIA_LOCATION)
  | 'unreadable' // the photo's data could not be read
  | 'video'; // Android does not expose a video's position

/** One medium picked from the gallery, before it is saved. */
export interface ImportItem {
  assetId: string;
  /** Asset URI in the gallery; stays valid, unlike a picker's cache copy. */
  uri: string;
  mediumType: 'image' | 'video';
  /** Video length in milliseconds, as the rest of the app stores it. */
  duration?: number;
  timestamp: Date;
  latitude?: number;
  longitude?: number;
  locationSource: LocationSource;
  missingLocationReason?: MissingLocationReason;
  favorite: boolean;
  description: string;
  stageId?: number;
  placeToVisitId?: number;
}

/** A known position at a point in time, e.g. from a photo's GPS data. */
export interface TimedLocation {
  timestamp: number;
  latitude: number;
  longitude: number;
}

/** A video or photo without GPS takes the position of a photo taken at most this far apart. */
export const MAX_ESTIMATE_GAP_MS = 60 * 60 * 1000;

/** Most media that can be imported at once. */
export const MAX_IMPORT_SELECTION = 30;

/** Rejects missing values and the 0/0 that some cameras write instead of nothing. */
export function isUsableLocation(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): boolean {
  if (latitude == null || longitude == null) return false;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  return !(latitude === 0 && longitude === 0);
}

/** The known location closest in time to `target`, if one is within `maxGapMs`. */
export function closestLocationInTime(
  target: number,
  known: TimedLocation[],
  maxGapMs: number = MAX_ESTIMATE_GAP_MS,
): TimedLocation | undefined {
  let best: TimedLocation | undefined;
  let bestGap = Infinity;
  for (const location of known) {
    const gap = Math.abs(location.timestamp - target);
    if (gap <= maxGapMs && gap < bestGap) {
      best = location;
      bestGap = gap;
    }
  }
  return best;
}

/**
 * Gives every item without GPS the position of the photo taken closest in
 * time: first the picked items that have GPS, then `extraKnown` (e.g. other
 * photos in the gallery). Such positions are marked as estimated.
 */
export function estimateMissingLocations(
  items: ImportItem[],
  extraKnown: TimedLocation[] = [],
  maxGapMs: number = MAX_ESTIMATE_GAP_MS,
): ImportItem[] {
  const known: TimedLocation[] = [
    ...items
      .filter((item) => item.locationSource === 'gps')
      .map((item) => ({
        timestamp: item.timestamp.getTime(),
        latitude: item.latitude!,
        longitude: item.longitude!,
      })),
    ...extraKnown,
  ];

  return items.map((item) => {
    if (item.locationSource !== 'none') return item;
    const match = closestLocationInTime(
      item.timestamp.getTime(),
      known,
      maxGapMs,
    );
    if (!match) return item;
    return {
      ...item,
      latitude: match.latitude,
      longitude: match.longitude,
      locationSource: 'estimated',
    };
  });
}

type FindNearestPlace = (location: {
  latitude: number;
  longitude: number;
}) => { id: number } | undefined;

/** The nearest saved place to a position; none without a usable position. */
export function suggestPlaceId(
  latitude: number | undefined,
  longitude: number | undefined,
  findNearestPlace: FindNearestPlace,
): number | undefined {
  if (!isUsableLocation(latitude, longitude)) return undefined;
  return findNearestPlace({ latitude: latitude!, longitude: longitude! })?.id;
}

/**
 * Fills in the stage from the date and the nearest place from the position.
 * Without a position no place is suggested: the device's current location
 * says nothing about an old photo.
 */
export function suggestStageAndPlace(
  item: ImportItem,
  findStageByDate: (timestamp: Date) => { id: number } | undefined,
  findNearestPlace: FindNearestPlace,
): ImportItem {
  return {
    ...item,
    stageId: findStageByDate(item.timestamp)?.id,
    placeToVisitId: suggestPlaceId(
      item.latitude,
      item.longitude,
      findNearestPlace,
    ),
  };
}

function valid<T>(value: T) {
  return { value, isValid: true, errors: [] as string[] };
}

/** Converts an item into the values the existing save functions expect. */
export function toMediumFormValues(
  item: ImportItem,
  storageType: MediaStorageMode,
): MediumFormValues {
  return {
    url: valid(item.uri),
    mediumType: item.mediumType,
    favorite: valid(item.favorite),
    latitude: valid(item.latitude),
    longitude: valid(item.longitude),
    duration: valid(item.duration),
    timestamp: valid<string | undefined>(formatDateTime(item.timestamp)),
    stageId: valid(item.stageId),
    placeToVisitId: valid(item.placeToVisitId),
    description: valid(item.description),
    storageType,
    assetId: valid(item.assetId),
  };
}

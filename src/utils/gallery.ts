// The legacy entry point: the root export of expo-media-library throws for
// these functions since SDK 58. getAssetInfoAsync also reads a photo's GPS
// data with MediaStore.setRequireOriginal, so Android does not blank it out
// (requires the ACCESS_MEDIA_LOCATION permission from app.json).
import * as MediaLibrary from 'expo-media-library/legacy';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

import {
  estimateMissingLocations,
  ImportItem,
  isUsableLocation,
  MAX_ESTIMATE_GAP_MS,
  MissingLocationReason,
  TimedLocation,
} from './galleryImport';

export type GalleryAccess = 'all' | 'limited' | 'denied';
export type GalleryAsset = MediaLibrary.Asset;

export async function requestGalleryAccess(): Promise<GalleryAccess> {
  const response = await MediaLibrary.requestPermissionsAsync(false, [
    'photo',
    'video',
  ]);
  if (!response.granted) return 'denied';
  return response.accessPrivileges === 'limited' ? 'limited' : 'all';
}

/**
 * Makes sure the app may read the GPS data of photos. Without
 * ACCESS_MEDIA_LOCATION, Android hands out photos with their location
 * removed. expo-media-library asks for it together with the gallery, but
 * Android may refuse it silently; this checks and asks for it on its own.
 */
export async function ensureMediaLocationAccess(): Promise<boolean> {
  // Before Android 10 there is no such permission and nothing is removed.
  if (Platform.OS !== 'android' || Number(Platform.Version) < 29) return true;
  const permission = PermissionsAndroid.PERMISSIONS.ACCESS_MEDIA_LOCATION;
  if (await PermissionsAndroid.check(permission)) return true;
  const result = await PermissionsAndroid.request(permission);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/** Opens the app's system settings, where permissions can be changed. */
export function openAppSettings() {
  return Linking.openSettings();
}

/** Lets the user widen a "selected photos only" permission (Android 14+). */
export async function changeLimitedSelection(): Promise<void> {
  await MediaLibrary.presentPermissionsPickerAsync(['photo', 'video']);
}

/** One page of photos and videos, newest first. */
export async function loadGalleryPage(after?: string, pageSize = 60) {
  return MediaLibrary.getAssetsAsync({
    first: pageSize,
    after,
    mediaType: [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video],
    sortBy: [[MediaLibrary.SortBy.creationTime, false]],
  });
}

type LocationResult =
  { latitude: number; longitude: number } | { reason: MissingLocationReason };

async function readLocation(asset: GalleryAsset): Promise<LocationResult> {
  try {
    const info = await MediaLibrary.getAssetInfoAsync(asset);
    const location = info.location;
    if (location && isUsableLocation(location.latitude, location.longitude)) {
      return { latitude: location.latitude, longitude: location.longitude };
    }
    // The library only reads the location when it could open the file.
    // A missing localUri means it could not, so the photo may still have GPS.
    return { reason: info.localUri ? 'no-gps' : 'unreadable' };
  } catch (error) {
    // The medium is still imported, just without coordinates.
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `Could not read the location of asset ${asset.id}: ${message}`,
    );
    return {
      reason: /ACCESS_MEDIA_LOCATION/.test(message)
        ? 'no-permission'
        : 'unreadable',
    };
  }
}

async function toImportItem(asset: GalleryAsset): Promise<ImportItem> {
  const isVideo = asset.mediaType === MediaLibrary.MediaType.video;
  // Android does not expose a video's position through this API, so only
  // photos are asked for one.
  const result: LocationResult = isVideo
    ? { reason: 'video' }
    : await readLocation(asset);
  const location = 'reason' in result ? undefined : result;
  return {
    assetId: asset.id,
    uri: asset.uri,
    mediumType: isVideo ? 'video' : 'image',
    duration: isVideo ? Math.round(asset.duration * 1000) : undefined,
    timestamp: new Date(asset.creationTime || asset.modificationTime),
    latitude: location?.latitude,
    longitude: location?.longitude,
    locationSource: location ? 'gps' : 'none',
    missingLocationReason: 'reason' in result ? result.reason : undefined,
    favorite: false,
    description: '',
  };
}

/** GPS positions of gallery photos taken within the estimate window around `timestamp`. */
async function photoLocationsAround(
  timestamp: number,
  excludeIds: Set<string>,
): Promise<TimedLocation[]> {
  const page = await MediaLibrary.getAssetsAsync({
    first: 20,
    mediaType: MediaLibrary.MediaType.photo,
    createdAfter: timestamp - MAX_ESTIMATE_GAP_MS,
    createdBefore: timestamp + MAX_ESTIMATE_GAP_MS,
    sortBy: [[MediaLibrary.SortBy.creationTime, false]],
  });
  const found: TimedLocation[] = [];
  for (const asset of page.assets) {
    if (excludeIds.has(asset.id)) continue;
    const location = await readLocation(asset);
    if (!('reason' in location)) {
      found.push({ timestamp: asset.creationTime, ...location });
    }
  }
  return found;
}

/**
 * Reads date and GPS of the picked assets and estimates the position of
 * those without GPS from photos taken around the same time.
 */
export async function loadImportItems(
  assets: GalleryAsset[],
): Promise<ImportItem[]> {
  const items: ImportItem[] = [];
  for (const asset of assets) {
    items.push(await toImportItem(asset));
  }

  const pickedIds = new Set(assets.map((asset) => asset.id));
  const extraKnown: TimedLocation[] = [];
  for (const item of items) {
    if (item.locationSource !== 'none') continue;
    try {
      extraKnown.push(
        ...(await photoLocationsAround(item.timestamp.getTime(), pickedIds)),
      );
    } catch {
      // The estimate is optional; the item just keeps no position.
    }
  }

  return estimateMissingLocations(items, extraKnown);
}

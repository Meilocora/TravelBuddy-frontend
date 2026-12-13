import AsyncStorage from '@react-native-async-storage/async-storage';

import { OFFLINE_STATUS } from '../http/common';

/**
 * Device copy of the last successfully loaded data, so that the plans can be
 * viewed without internet (read-only).
 */
export type CacheKey =
  | 'journeys'
  | 'customCountries'
  | 'placesToVisit'
  | 'media'
  | 'userInfo'
  | 'userData';

const CACHE_KEYS: CacheKey[] = [
  'journeys',
  'customCountries',
  'placesToVisit',
  'media',
  'userInfo',
  'userData',
];

// The version is part of the key: if the shape of the cached data changes,
// raising it makes the app ignore old entries instead of misreading them.
const PREFIX = 'offline-cache:v1:';
// Used before this cache existed; removed on logout.
const LEGACY_JOURNEYS_KEY = 'journeys';

export interface CacheEntry<T> {
  savedAt: number;
  data: T;
}

export async function saveToCache<T>(key: CacheKey, data: T): Promise<void> {
  const entry: CacheEntry<T> = { savedAt: Date.now(), data };
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // A full or unavailable storage must not break loading the data.
  }
}

export async function loadFromCache<T>(
  key: CacheKey,
): Promise<CacheEntry<T> | undefined> {
  try {
    const stored = await AsyncStorage.getItem(PREFIX + key);
    return stored ? (JSON.parse(stored) as CacheEntry<T>) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The cached data for a failed request, if it failed because the app is
 * offline. For any other error (e.g. 500) the error is shown instead.
 */
export async function loadCachedDataIfOffline<T>(
  key: CacheKey,
  status: number,
): Promise<T | undefined> {
  if (status !== OFFLINE_STATUS) {
    return undefined;
  }
  return (await loadFromCache<T>(key))?.data;
}

/** Removes all cached data, e.g. on logout, so the next user cannot see it. */
export async function clearCache(): Promise<void> {
  await AsyncStorage.multiRemove([
    ...CACHE_KEYS.map((key) => PREFIX + key),
    LEGACY_JOURNEYS_KEY,
  ]);
}

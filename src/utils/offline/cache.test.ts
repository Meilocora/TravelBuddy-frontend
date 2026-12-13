import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  clearCache,
  loadCachedDataIfOffline,
  loadFromCache,
  saveToCache,
} from './cache';
import { OFFLINE_STATUS } from '../http/common';

describe('offline cache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns saved data together with the time it was saved', async () => {
    const before = Date.now();

    await saveToCache('journeys', [{ id: 1, name: 'Portugal' }]);
    const cached =
      await loadFromCache<{ id: number; name: string }[]>('journeys');

    expect(cached?.data).toEqual([{ id: 1, name: 'Portugal' }]);
    expect(cached?.savedAt).toBeGreaterThanOrEqual(before);
  });

  it('returns undefined when nothing was saved yet', async () => {
    expect(await loadFromCache('journeys')).toBeUndefined();
  });

  it('serves cached data only when the request failed because the app is offline', async () => {
    await saveToCache('placesToVisit', ['Lisbon']);

    expect(
      await loadCachedDataIfOffline('placesToVisit', OFFLINE_STATUS),
    ).toEqual(['Lisbon']);
    // A server error must still be reported instead of hidden behind old data
    expect(await loadCachedDataIfOffline('placesToVisit', 500)).toBeUndefined();
  });

  it('removes all cached data, including the old journeys entry, on clear', async () => {
    await saveToCache('journeys', []);
    await saveToCache('userInfo', { username: 'Eric', email: null });
    await AsyncStorage.setItem('journeys', '[]');
    await AsyncStorage.setItem('token', 'keep-me');

    await clearCache();

    expect(await loadFromCache('journeys')).toBeUndefined();
    expect(await loadFromCache('userInfo')).toBeUndefined();
    expect(await AsyncStorage.getItem('journeys')).toBeNull();
    expect(await AsyncStorage.getItem('token')).toBe('keep-me');
  });
});

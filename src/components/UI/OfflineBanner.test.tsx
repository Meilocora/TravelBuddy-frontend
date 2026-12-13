import { afterEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, screen } from '@testing-library/react-native';

import OfflineBanner, { formatSavedAt } from './OfflineBanner';
import { saveToCache } from '../../utils/offline/cache';
import { markOffline, markOnline } from '../../utils/offline/connectivity';
import { renderWithProviders } from '../../test-utils/render';

describe('OfflineBanner', () => {
  afterEach(async () => {
    // the banner may still be mounted: its update belongs into act()
    act(() => markOnline());
    await AsyncStorage.clear();
  });

  it('is hidden while the backend is reachable', () => {
    renderWithProviders(<OfflineBanner />);

    expect(screen.queryByText(/Offline/)).toBeNull();
  });

  it('shows when the cached data was loaded', async () => {
    await saveToCache('journeys', []);
    renderWithProviders(<OfflineBanner />);

    await act(async () => {
      markOffline();
      // let the banner finish reading the cache
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(
      await screen.findByText(
        /^Offline · data from \d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}/,
      ),
    ).toBeTruthy();
  });

  it('formats the time the data was saved the German way', () => {
    expect(formatSavedAt(new Date(2026, 11, 12, 9, 5).getTime())).toBe(
      '12.12.2026, 09:05',
    );
  });
});

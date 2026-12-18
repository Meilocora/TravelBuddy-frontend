import { beforeEach, describe, expect, it, jest } from '@jest/globals';

type FakeAsset = {
  id: string;
  uri: string;
  mediaType: 'photo' | 'video';
  duration: number;
  creationTime: number;
  modificationTime: number;
};

const mockGetAssetInfoAsync = jest.fn<(asset: FakeAsset) => Promise<any>>();
const mockGetAssetsAsync = jest.fn<(options: any) => Promise<any>>();

jest.mock('expo-media-library/legacy', () => ({
  MediaType: { photo: 'photo', video: 'video' },
  SortBy: { creationTime: 'creationTime' },
  getAssetInfoAsync: (asset: FakeAsset) => mockGetAssetInfoAsync(asset),
  getAssetsAsync: (options: any) => mockGetAssetsAsync(options),
}));

import { loadImportItems } from './gallery';

const t0 = new Date(2026, 6, 14, 12, 0).getTime();

function asset(overrides: Partial<FakeAsset>): FakeAsset {
  return {
    id: 'a',
    uri: 'file:///DCIM/a.jpg',
    mediaType: 'photo',
    duration: 0,
    creationTime: t0,
    modificationTime: t0,
    ...overrides,
  };
}

describe('loadImportItems', () => {
  beforeEach(() => {
    mockGetAssetInfoAsync.mockReset();
    mockGetAssetsAsync.mockReset();
    mockGetAssetsAsync.mockResolvedValue({ assets: [] });
  });

  it('reads the GPS position of photos and keeps the gallery asset', async () => {
    mockGetAssetInfoAsync.mockResolvedValue({
      location: { latitude: -22.9, longitude: -43.2 },
    });

    const [item] = await loadImportItems([asset({ id: '7' }) as any]);

    expect(item).toMatchObject({
      assetId: '7',
      uri: 'file:///DCIM/a.jpg',
      mediumType: 'image',
      latitude: -22.9,
      longitude: -43.2,
      locationSource: 'gps',
    });
    expect(item.timestamp.getTime()).toBe(t0);
  });

  it('estimates a video position from a gallery photo taken nearby in time', async () => {
    const video = asset({
      id: 'v',
      mediaType: 'video',
      duration: 12.5,
      uri: 'file:///DCIM/v.mp4',
    });
    const nearbyPhoto = asset({ id: 'p', creationTime: t0 + 5 * 60 * 1000 });
    mockGetAssetsAsync.mockResolvedValue({ assets: [nearbyPhoto] });
    mockGetAssetInfoAsync.mockResolvedValue({
      location: { latitude: 59.91, longitude: 10.75 },
    });

    const [item] = await loadImportItems([video as any]);

    expect(item).toMatchObject({
      mediumType: 'video',
      duration: 12500,
      latitude: 59.91,
      locationSource: 'estimated',
    });
    // The video itself is not asked for a position: Android has none for it.
    expect(mockGetAssetInfoAsync).toHaveBeenCalledTimes(1);
    expect(mockGetAssetInfoAsync).toHaveBeenCalledWith(nearbyPhoto);
    const query = mockGetAssetsAsync.mock.calls[0][0];
    expect(query.createdAfter).toBeLessThan(t0);
    expect(query.createdBefore).toBeGreaterThan(t0);
  });

  it('imports without a position when the location permission is missing', async () => {
    mockGetAssetInfoAsync.mockRejectedValue(
      new Error('missing ACCESS_MEDIA_LOCATION permission'),
    );

    const [item] = await loadImportItems([asset({})] as any);

    expect(item.locationSource).toBe('none');
    expect(item.latitude).toBeUndefined();
  });

  it('ignores the 0/0 position some cameras write', async () => {
    mockGetAssetInfoAsync.mockResolvedValue({
      location: { latitude: 0, longitude: 0 },
    });

    const [item] = await loadImportItems([asset({})] as any);

    expect(item.locationSource).toBe('none');
  });
});

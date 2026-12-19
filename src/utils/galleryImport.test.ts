import { describe, expect, it } from '@jest/globals';

import {
  closestLocationInTime,
  estimateMissingLocations,
  ImportItem,
  isUsableLocation,
  MAX_ESTIMATE_GAP_MS,
  suggestStageAndPlace,
  toMediumFormValues,
} from './galleryImport';

const MINUTE = 60 * 1000;
const base = new Date(2026, 6, 14, 12, 0).getTime();

function item(overrides: Partial<ImportItem>): ImportItem {
  return {
    assetId: 'a',
    uri: 'file:///DCIM/a.jpg',
    mediumType: 'image',
    timestamp: new Date(base),
    locationSource: 'none',
    favorite: false,
    description: '',
    ...overrides,
  };
}

describe('isUsableLocation', () => {
  it('rejects missing values and the 0/0 some cameras write', () => {
    expect(isUsableLocation(undefined, 10)).toBe(false);
    expect(isUsableLocation(null, null)).toBe(false);
    expect(isUsableLocation(0, 0)).toBe(false);
    expect(isUsableLocation(NaN, 10)).toBe(false);
  });

  it('accepts real positions, including the equator and southern/western ones', () => {
    expect(isUsableLocation(-33.86, 151.21)).toBe(true);
    expect(isUsableLocation(0, -78.5)).toBe(true);
  });
});

describe('closestLocationInTime', () => {
  const known = [
    { timestamp: base - 50 * MINUTE, latitude: 1, longitude: 1 },
    { timestamp: base + 10 * MINUTE, latitude: 2, longitude: 2 },
  ];

  it('takes the position closest in time', () => {
    expect(closestLocationInTime(base, known)?.latitude).toBe(2);
  });

  it('ignores positions further apart than the limit', () => {
    expect(
      closestLocationInTime(base + MAX_ESTIMATE_GAP_MS + 20 * MINUTE, known),
    ).toBeUndefined();
  });
});

describe('estimateMissingLocations', () => {
  it('gives a video the position of a picked photo taken around the same time', () => {
    const photo = item({
      assetId: 'p',
      timestamp: new Date(base - 5 * MINUTE),
      latitude: 59.91,
      longitude: 10.75,
      locationSource: 'gps',
    });
    const video = item({ assetId: 'v', mediumType: 'video' });

    const [, estimated] = estimateMissingLocations([photo, video]);

    expect(estimated).toMatchObject({
      latitude: 59.91,
      longitude: 10.75,
      locationSource: 'estimated',
    });
  });

  it('uses other gallery photos when no picked photo has GPS', () => {
    const [estimated] = estimateMissingLocations(
      [item({ mediumType: 'video' })],
      [{ timestamp: base + 2 * MINUTE, latitude: 48.2, longitude: 16.37 }],
    );
    expect(estimated.locationSource).toBe('estimated');
    expect(estimated.latitude).toBe(48.2);
  });

  it('never overwrites real GPS data and leaves items without a match alone', () => {
    const gps = item({
      assetId: 'g',
      latitude: 1,
      longitude: 2,
      locationSource: 'gps',
    });
    const far = item({
      assetId: 'f',
      timestamp: new Date(base + 3 * MAX_ESTIMATE_GAP_MS),
    });

    const [keptGps, keptNone] = estimateMissingLocations(
      [gps, far],
      [{ timestamp: base, latitude: 9, longitude: 9 }],
    );

    expect(keptGps).toBe(gps);
    expect(keptNone.locationSource).toBe('none');
    expect(keptNone.latitude).toBeUndefined();
  });
});

describe('suggestStageAndPlace', () => {
  const findStageByDate = (date: Date) =>
    date.getTime() === base ? { id: 4 } : undefined;
  const findNearestPlace = () => ({ id: 9 });

  it('takes the stage from the date and the place from the position', () => {
    const result = suggestStageAndPlace(
      item({ latitude: 1, longitude: 2, locationSource: 'gps' }),
      findStageByDate,
      findNearestPlace,
    );
    expect(result.stageId).toBe(4);
    expect(result.placeToVisitId).toBe(9);
  });

  it('suggests no place without a position', () => {
    const result = suggestStageAndPlace(
      item({}),
      findStageByDate,
      findNearestPlace,
    );
    expect(result.placeToVisitId).toBeUndefined();
  });
});

describe('toMediumFormValues', () => {
  it('keeps the gallery asset so local media point at the original file', () => {
    const values = toMediumFormValues(
      item({
        assetId: '42',
        mediumType: 'video',
        duration: 12500,
        latitude: 1,
        longitude: 2,
        stageId: 3,
      }),
      'local',
    );
    expect(values.assetId.value).toBe('42');
    expect(values.url.value).toBe('file:///DCIM/a.jpg');
    expect(values.duration?.value).toBe(12500);
    expect(values.timestamp.value).toBe('14.07.2026 12:00');
    expect(values.stageId?.value).toBe(3);
    expect(values.storageType).toBe('local');
  });
});

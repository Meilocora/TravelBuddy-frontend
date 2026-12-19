import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PermissionsAndroid, Platform } from 'react-native';

jest.mock('expo-media-library/legacy', () => ({}));

import { ensureMediaLocationAccess } from './gallery';

describe('ensureMediaLocationAccess', () => {
  const check = jest.spyOn(PermissionsAndroid, 'check');
  const request = jest.spyOn(PermissionsAndroid, 'request');

  beforeEach(() => {
    check.mockReset();
    request.mockReset();
    Object.defineProperty(Platform, 'OS', {
      value: 'android',
      configurable: true,
    });
    Object.defineProperty(Platform, 'Version', {
      value: 34,
      configurable: true,
    });
  });

  it('does not ask again when access is already granted', async () => {
    check.mockResolvedValue(true);

    expect(await ensureMediaLocationAccess()).toBe(true);
    expect(request).not.toHaveBeenCalled();
  });

  it('asks for ACCESS_MEDIA_LOCATION when it is missing', async () => {
    check.mockResolvedValue(false);
    request.mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);

    expect(await ensureMediaLocationAccess()).toBe(true);
    expect(request).toHaveBeenCalledWith(
      PermissionsAndroid.PERMISSIONS.ACCESS_MEDIA_LOCATION,
    );
  });

  it('reports a refusal', async () => {
    check.mockResolvedValue(false);
    request.mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);

    expect(await ensureMediaLocationAccess()).toBe(false);
  });

  it('needs nothing before Android 10', async () => {
    Object.defineProperty(Platform, 'Version', {
      value: 28,
      configurable: true,
    });

    expect(await ensureMediaLocationAccess()).toBe(true);
    expect(check).not.toHaveBeenCalled();
  });
});

import { afterEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import {
  isOffline,
  markOffline,
  markOnline,
  useIsOffline,
} from './connectivity';

describe('connectivity', () => {
  afterEach(() => {
    markOnline();
  });

  it('is online until a request gets no response', () => {
    expect(isOffline()).toBe(false);

    markOffline();
    expect(isOffline()).toBe(true);

    markOnline();
    expect(isOffline()).toBe(false);
  });

  it('re-renders components when the state changes', () => {
    const { result } = renderHook(() => useIsOffline());
    expect(result.current).toBe(false);

    act(() => markOffline());
    expect(result.current).toBe(true);

    act(() => markOnline());
    expect(result.current).toBe(false);
  });
});

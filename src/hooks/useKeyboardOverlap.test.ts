import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { Keyboard, Platform } from 'react-native';

import { keyboardOverlap, useKeyboardOverlap } from './useKeyboardOverlap';

type Listener = (event: any) => void;

/** Captures the keyboard listeners the hook registers. */
function captureListeners() {
  const listeners: Record<string, Listener> = {};
  const remove = jest.fn();
  jest
    .spyOn(Keyboard, 'addListener')
    .mockImplementation((event: string, listener: Listener) => {
      listeners[event] = listener;
      return { remove } as any;
    });
  return { listeners, remove };
}

/** A view from y = 100 (below the header) to y = 900 in the window. */
const view = {
  current: {
    measureInWindow: (callback: (...values: number[]) => void) =>
      callback(0, 100, 400, 800),
  },
};

function setPlatform(os: 'ios' | 'android') {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

const originalOS = Platform.OS;

afterEach(() => {
  jest.restoreAllMocks();
  setPlatform(originalOS as 'ios' | 'android');
});

describe('keyboardOverlap', () => {
  it('is how far the keyboard reaches into the view, never negative', () => {
    expect(keyboardOverlap(900, 600)).toBe(300);
    expect(keyboardOverlap(500, 600)).toBe(0);
  });
});

describe('useKeyboardOverlap', () => {
  it('measures in window coordinates, so the header above does not matter', () => {
    setPlatform('android');
    const { listeners, remove } = captureListeners();
    const { result, unmount } = renderHook(() => useKeyboardOverlap(view));

    expect(result.current).toBe(0);
    // Keyboard from y = 620 to the bottom of the window
    act(() => listeners.keyboardDidShow({ endCoordinates: { screenY: 620 } }));
    expect(result.current).toBe(280);

    // Taller with word suggestions
    act(() =>
      listeners.keyboardDidChangeFrame({ endCoordinates: { screenY: 580 } }),
    );
    expect(result.current).toBe(320);

    act(() => listeners.keyboardDidHide({}));
    expect(result.current).toBe(0);

    unmount();
    expect(remove).toHaveBeenCalledTimes(3);
  });

  it('is 0 when the system already made room for the keyboard', () => {
    setPlatform('android');
    const { listeners } = captureListeners();
    const { result } = renderHook(() => useKeyboardOverlap(view));

    act(() => listeners.keyboardDidShow({ endCoordinates: { screenY: 950 } }));
    expect(result.current).toBe(0);
  });

  it('reacts on iOS before the keyboard moves', () => {
    setPlatform('ios');
    const { listeners } = captureListeners();
    const { result } = renderHook(() => useKeyboardOverlap(view));

    act(() => listeners.keyboardWillShow({ endCoordinates: { screenY: 560 } }));
    expect(result.current).toBe(340);
    act(() => listeners.keyboardWillHide({}));
    expect(result.current).toBe(0);
  });
});

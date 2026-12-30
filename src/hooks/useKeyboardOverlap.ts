import { RefObject, useEffect, useState } from 'react';
import { Keyboard, KeyboardEvent, Platform } from 'react-native';

interface Measurable {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
}

/** How far the keyboard, starting at `keyboardTop`, covers a view ending at `viewBottom`. */
export function keyboardOverlap(
  viewBottom: number,
  keyboardTop: number,
): number {
  return Math.max(0, Math.round(viewBottom - keyboardTop));
}

/**
 * How many pixels of the view the open keyboard covers; 0 while it is closed.
 *
 * Both values are measured in window coordinates, so a header above the
 * view or Android's edge-to-edge layout does not throw the result off
 * (``KeyboardAvoidingView`` measures relative to its parent and misses the
 * header). If the system already shrank the window, the overlap is 0.
 * Give the view this as bottom padding to keep its bottom above the keyboard.
 */
export function useKeyboardOverlap(ref: RefObject<Measurable | null>): number {
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    // iOS announces the keyboard before it moves, Android only afterwards
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    function handleShow(event: KeyboardEvent) {
      const keyboardTop = event.endCoordinates.screenY;
      const view = ref.current;
      if (!view) return;
      view.measureInWindow((_x, y, _width, height) => {
        setOverlap(keyboardOverlap(y + height, keyboardTop));
      });
    }

    const subscriptions = [
      Keyboard.addListener(showEvent, handleShow),
      // The keyboard changes its height, e.g. for word suggestions
      Keyboard.addListener('keyboardDidChangeFrame', handleShow),
      Keyboard.addListener(hideEvent, () => setOverlap(0)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [ref]);

  return overlap;
}

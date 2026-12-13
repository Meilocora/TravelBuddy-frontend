import { useSyncExternalStore } from 'react';

/**
 * Whether the backend was reachable at the last request.
 *
 * There is no separate connectivity check: every backend response marks the
 * app as online, every request that got no response at all (no internet,
 * flight mode, server unreachable) marks it as offline. That is exactly the
 * question the app cares about: can it load its data right now?
 */
let offline = false;
const listeners = new Set<() => void>();

function setOffline(value: boolean) {
  if (offline === value) {
    return;
  }
  offline = value;
  listeners.forEach((listener) => listener());
}

export function markOnline() {
  setOffline(false);
}

export function markOffline() {
  setOffline(true);
}

export function isOffline(): boolean {
  return offline;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Re-renders the component whenever the app goes offline or online. */
export function useIsOffline(): boolean {
  return useSyncExternalStore(subscribe, isOffline);
}

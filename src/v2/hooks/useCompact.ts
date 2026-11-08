import { useSyncExternalStore } from 'react';

/** Below this the editor's three columns don't fit beside a usable canvas */
export const COMPACT_QUERY = '(max-width: 899px)';

const query = typeof window === 'undefined' ? null : window.matchMedia(COMPACT_QUERY);
const subscribe = (onChange: () => void) => {
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
};
const snapshot = () => query?.matches ?? false;

/** Phones and narrow tablets: the editor shows the canvas with a tab bar and a sheet of controls */
export function useCompact(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

import type { Side } from './placement';

export interface TourStep {
  /** Matches the target's data-tour */
  id: string;
  title: string;
  line: string;
  /** Where the popover goes beside its target: desktop, and phones (the tab bar) */
  side: Side;
  compactSide: Side;
}

export const TOUR_STEPS: readonly TourStep[] = [
  { id: 'templates', title: 'Templates', line: 'Start from a ready pattern', side: 'right', compactSide: 'above' },
  { id: 'marks', title: 'Marks', line: 'Pick the shape of each dot', side: 'left', compactSide: 'above' },
  { id: 'motion', title: 'Motion', line: 'Set how it moves', side: 'left', compactSide: 'above' },
  { id: 'export', title: 'Export', line: 'Save as image, video or code', side: 'below', compactSide: 'below' },
];

/** The element a step points at, if it's on screen in this layout */
export function findTourTarget(id: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
  return el && el.getClientRects().length > 0 ? el : null;
}

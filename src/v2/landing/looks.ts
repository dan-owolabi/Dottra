import type { Look } from './previewState';

/**
 * Helpers for the use cases' rebuilt work (SocialCampaigns.tsx, WebExperiences.tsx): a design on
 * a grid that needn't be square, and the cell tests their masks are made of. Pure.
 */

/** A design on a grid that needn't be square */
export type Spec = Omit<Look, 'side'> & { rows: number; cols: number };
export const spec = (s: Spec): Look => ({ side: s.cols, invert: false, ...s });

/** A round cut: the cells within `r` (in cells) of the cell centre (cx, cy) */
export const within = (cx: number, cy: number, r: number) => (row: number, col: number) =>
  Math.hypot(col + 0.5 - cx, row + 0.5 - cy) < r;

/** A steady 0..1 noise per cell, so a mask that drops cells drops the same ones on every draw */
export function hash(row: number, col: number, seed = 0): number {
  const x = Math.sin(row * 127.1 + col * 311.7 + seed * 74.7) * 43758.5453;
  return x - Math.floor(x);
}

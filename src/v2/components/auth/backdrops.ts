import type { FieldType } from '../../../core/field';
import type { MarkType } from '../../../core/marks';

export type BackdropVariant =
  | 'ripple' | 'flow' | 'radar' | 'scan' | 'clouds' | 'lattice'
  /** The landing page's own looks, so it doesn't repeat sign-in's (not in BACKDROPS) */
  | 'tide' | 'hive' | 'shards';

/** The backgrounds, in the order the sign-in page shows them. Each has a matching template (src/store/slices/template.ts). */
export const BACKDROPS: { value: BackdropVariant; label: string }[] = [
  { value: 'ripple', label: 'Ripple' },
  { value: 'flow', label: 'Flow' },
  { value: 'radar', label: 'Radar' },
  { value: 'scan', label: 'Scan' },
  { value: 'clouds', label: 'Clouds' },
  { value: 'lattice', label: 'Lattice' },
];

export interface Recipe {
  mark: MarkType;
  /** Field that sets when each mark lights (read on a square grid, so rings stay round) */
  timing: FieldType;
  /** Seconds per cycle, seconds the wave takes to cross, random spread in seconds */
  period: number;
  travel: number;
  jitter: number;
  /** Share of the cycle a mark stays lit */
  crest: number;
  /** pulse: rises and falls. trail: lights at once, then fades. breathe: swells and settles over the whole cycle, resting most of it. */
  wave: 'pulse' | 'trail' | 'breathe';
  /** Dashes laid along a flow-noise field (the editor's flow-noise rotation) */
  flow?: boolean;
  /** Degrees a mark turns when fully lit */
  spin: number;
  /** Size at rest and fully lit, as a share of the cell (the length, for dashes and crosses) */
  rest: number;
  peak: number;
  /** Opacity at rest */
  dim: number;
  /** Energy above which a mark takes the accent */
  hot: number;
}

export const RECIPES: Record<BackdropVariant, Recipe> = {
  // Dots; rings pulse out from the centre
  ripple:  { mark: 'dot', timing: 'distance-euclidean', period: 4.8, travel: 2.6, jitter: 0.12, crest: 0.09, wave: 'pulse', spin: 0, rest: 0.18, peak: 0.56, dim: 0.32, hot: 0.82 },
  // Dashes along a flow field; light sweeps across diagonally
  flow:    { mark: 'dash', timing: 'directional-diagonal', period: 6, travel: 3.4, jitter: 0.35, crest: 0.16, wave: 'pulse', flow: true, spin: 0, rest: 0.42, peak: 0.82, dim: 0.22, hot: 0.82 },
  // Crosses; a beam turns around the centre, turning each cross as it passes
  radar:   { mark: 'cross', timing: 'radial-angle', period: 6, travel: 6, jitter: 0.06, crest: 0.28, wave: 'trail', spin: 45, rest: 0.24, peak: 0.62, dim: 0.22, hot: 0.85 },
  // Squares; a line scans left to right and tips them into diamonds
  scan:    { mark: 'pixel', timing: 'directional-col', period: 5.5, travel: 3, jitter: 0.3, crest: 0.2, wave: 'trail', spin: 45, rest: 0.12, peak: 0.42, dim: 0.3, hot: 0.85 },
  // Dots swelling and settling in soft noise patches
  clouds:  { mark: 'dot', timing: 'turbulence-noise', period: 8, travel: 8, jitter: 0, crest: 0.6, wave: 'breathe', spin: 0, rest: 0.08, peak: 0.5, dim: 0.22, hot: 0.97 },
  // Diamonds; diamond-shaped rings travel out from the centre
  lattice: { mark: 'diamond', timing: 'distance-manhattan', period: 5, travel: 2.8, jitter: 0.08, crest: 0.12, wave: 'pulse', spin: 0, rest: 0.16, peak: 0.58, dim: 0.3, hot: 0.82 },

  // ── The landing page's (dottra.app): marks and fields sign-in never uses ──
  // Dashes in wave bands; each band swells and turns its dashes upright as it passes
  tide:    { mark: 'dash', timing: 'wave-noise', period: 7, travel: 5, jitter: 0.2, crest: 0.3, wave: 'breathe', spin: 90, rest: 0.34, peak: 0.78, dim: 0.24, hot: 0.92 },
  // Hexagons; square rings travel out from the centre
  hive:    { mark: 'hexagon', timing: 'distance-chebyshev', period: 5.2, travel: 3, jitter: 0.08, crest: 0.14, wave: 'pulse', spin: 30, rest: 0.14, peak: 0.52, dim: 0.28, hot: 0.86 },
  // Triangles; a beam sweeps round the centre and turns them as it passes
  shards:  { mark: 'triangle', timing: 'radial-angle', period: 7, travel: 7, jitter: 0.1, crest: 0.24, wave: 'trail', spin: 60, rest: 0.16, peak: 0.5, dim: 0.26, hot: 0.88 },
};

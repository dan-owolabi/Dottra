import { useStore } from '../../store';
import { allActive } from '../../store/slices/grid';
import { cellId } from '../../core/grid';
import type { FieldType } from '../../core/field';
import type { MarkType } from '../../core/marks';
import type { AnimationType } from '../../core/motion';
import type { EditorState } from './LivePattern';
import { PALETTE, ramp } from './editorDemo';

/**
 * A coloured pattern for the sections: the hero demo's approved looks (LOOKS in editorDemo.ts)
 * rebuilt as plain states, so each card draws its own without the store. Sizes are fractions of
 * the cell. `thickness` is in px and doesn't scale with the cell, so each look sets its own for
 * the size it's shown at.
 */
export interface Look {
  mark: MarkType;
  /** Cells a side */
  side: number;
  /** For a grid that isn't square: its rows and columns, in place of `side` */
  rows?: number;
  cols?: number;
  /** Smallest and largest mark, by the field */
  sizes?: readonly [number, number];
  rotation?: number;
  /** The thickest a line gets, in px (lines thin out to 1px where the field is low) */
  thickness?: number;
  field: FieldType;
  origin?: { x: number; y: number };
  invert?: boolean;
  /** Steps the field is cut into (contours); 0 leaves it smooth */
  quantize?: number;
  flowScale?: number;
  motion: AnimationType;
  amplitude?: number;
  background: string;
  /** The marks' colours, low field to high */
  marks: readonly string[];
  /** Which cells are on; all of them without it */
  mask?: (row: number, col: number, side: number) => boolean;
  /** The mark's own shape, over its defaults (a pixel's width and height, a bar's length): tall
   *  bars, thin slats */
  shape?: Partial<Record<'width' | 'height' | 'length' | 'head_size' | 'tail_size', number>>;
}

export function lookState(look: Look): EditorState {
  const base = useStore.getInitialState();
  const shapes = base.geometryByType;
  const { side, mask } = look;
  const rows = look.rows ?? side;
  const cols = look.cols ?? side;
  let cells = allActive(rows, cols);
  if (mask) {
    cells = {};
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        if (mask(r, c, side)) cells[cellId(r, c)] = true;
  }
  const [min, max] = look.sizes ?? [1, 1];
  return {
    ...base,
    rows,
    cols,
    activeCells: cells,
    isPlaying: true,
    markType: look.mark,
    markOptions: { length: 0.7, thickness: 2.5, cap: 'round' },
    geometryByType: {
      ...shapes,
      dash: { ...shapes.dash, length: 1.5 },
      'long-dash': { ...shapes['long-dash'], length: 1.5 },
      cross: { ...shapes.cross, length: 1 },
      ellipse: { ...shapes.ellipse, width: 2, height: 0.4 },
      arrow: { ...shapes.arrow, length: 0.95, head_size: 0.24 },
      ...(look.shape ? { [look.mark]: { ...shapes[look.mark], ...look.shape } } : {}),
    },
    dashLengthMode: 'fixed',
    dashThicknessMode: 'field',
    dashThicknessConfig: { ...base.dashThicknessConfig, minVal: 1, maxVal: look.thickness ?? 5, curve: 'linear' },
    rotation: look.rotation ?? 0,
    sizeMode: 'field',
    sizeConfig: { ...base.sizeConfig, minSize: min, maxSize: max, sizeCurve: 'ease' },
    fieldType: look.field,
    origin: look.origin ?? { x: 0.5, y: 0.5 },
    modifiers: { ...base.modifiers, invert: look.invert ?? true, quantize: look.quantize ?? 0 },
    noiseConfig: { ...base.noiseConfig, strength: 0.9, scale: 0.05, swirl: 0.8, complexity: 1, seed: 0 },
    flowNoiseConfig: { ...base.flowNoiseConfig, scale: look.flowScale ?? 2.5, octaves: 2, seed: 11 },
    animationType: look.motion,
    duration: 4,
    delayStep: 0.5,
    easing: 'ease-in-out',
    amplitude: look.amplitude ?? 0.8,
    jitter: 0,
    backgroundColor: look.background,
    mappingMode: 'palette-steps',
    paletteStops: ramp(look.marks),
  };
}

const P = PALETTE;

/** Use cases: one pattern per setting, each shown in a card about 260px wide */
export const USE_CASE_LOOKS = {
  motion: { mark: 'tapered-bar', side: 20, sizes: [0.55, 1], thickness: 3, field: 'flow-noise', flowScale: 1.6, motion: 'wave', background: P.lime, marks: [P.green, P.pine] },
  slides: { mark: 'hexagon', side: 24, sizes: [0.08, 1.04], quantize: 5, field: 'turbulence-noise', motion: 'pulse', background: P.lilac, marks: [P.periwinkle, P.plum] },
} as const satisfies Record<string, Look>;

/** A ring: the cells between two circles about the centre */
const ring = (row: number, col: number, side: number) => {
  const mid = (side - 1) / 2;
  const d = Math.hypot(row - mid, col - mid) / (side / 2);
  return d > 0.42 && d < 0.98;
};

/** Features: the large tile's pattern and the four small live tiles */
export const FEATURE_LOOKS = {
  code: { mark: 'ellipse', side: 44, sizes: [0.4, 1.1], field: 'flow-noise', flowScale: 2.5, motion: 'spiral', background: P.grass, marks: [P.violet, P.mist, P.white] },
  fields: { mark: 'dot', side: 22, sizes: [0.12, 1], field: 'turbulence-noise', motion: 'pulse', background: P.lime, marks: [P.green, P.pine] },
  motion: { mark: 'cross', side: 18, thickness: 5, field: 'distance-chebyshev', motion: 'spiral', background: P.magenta, marks: [P.lavender, P.white] },
  ramps: { mark: 'pixel', side: 20, sizes: [0.6, 0.92], field: 'distance-euclidean', origin: { x: 0.5, y: 0 }, motion: 'ripple', amplitude: 0.2, background: P.ink, marks: [P.ink, P.cobalt, P.azure, P.aqua, P.mint, P.citron, P.glint] },
  masks: { mark: 'dot', side: 22, sizes: [0.3, 0.9], field: 'radial-angle', motion: 'spiral', background: P.white, marks: [P.orange, P.magenta], mask: ring },
} as const satisfies Record<string, Look>;

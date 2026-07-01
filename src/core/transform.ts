// Transform engine — pure functions, no React, no DOM, no store.
// computeTransform mutates a RepeatInstance in place (zero allocation in rAF).

import type { RepeatInstance } from './repeat';

export type TransformSource =
  | 'x'         // normalised column position of the cell (cell.nx)
  | 'y'         // normalised row position of the cell (cell.ny)
  | 'distance'  // normalised field value of the cell
  | 'angle'     // angle from field origin, mapped 0..1
  | 'noise'     // simplex noise at cell position, mapped 0..1
  | 'index'     // normalised instance index (0..1 across instances)
  | 'constant'; // fixed value — uses `min` directly, ignores sourceValue

export interface TransformProperty {
  source: TransformSource;
  min: number;
  max: number;
}

export interface TransformConfig {
  scale:     TransformProperty; // multiplicative on base scale
  rotation:  TransformProperty; // additive on base rotation (degrees)
  length:    TransformProperty; // multiplicative on base length
  thickness: TransformProperty; // multiplicative on base thickness
  opacity:   TransformProperty; // multiplicative on base opacity
  color:     TransformProperty; // additive offset on fieldValue → colorOffset
  offsetX:   TransformProperty; // additive on x (pixels)
  offsetY:   TransformProperty; // additive on y (pixels)
}

// Default (no-op) for multiplicative properties
const MULT_NOOP: TransformProperty = { source: 'constant', min: 1, max: 1 };
// Default (no-op) for additive properties
const ADD_NOOP: TransformProperty = { source: 'constant', min: 0, max: 0 };

export const TRANSFORM_DEFAULTS: TransformConfig = {
  scale:     { ...MULT_NOOP },
  rotation:  { ...ADD_NOOP },
  length:    { ...MULT_NOOP },
  thickness: { ...MULT_NOOP },
  opacity:   { ...MULT_NOOP },
  color:     { ...ADD_NOOP },
  offsetX:   { ...ADD_NOOP },
  offsetY:   { ...ADD_NOOP },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function resolveSource(
  prop: TransformProperty,
  cellNx: number,
  cellNy: number,
  fieldValue: number,
  noiseValue: number,
  angle01: number,
  index01: number,
): number {
  if (prop.source === 'constant') {
    return prop.min;
  }
  let sourceValue: number;
  switch (prop.source) {
    case 'x':        sourceValue = cellNx; break;
    case 'y':        sourceValue = cellNy; break;
    case 'distance': sourceValue = fieldValue; break;
    case 'angle':    sourceValue = angle01; break;
    case 'noise':    sourceValue = noiseValue; break;
    case 'index':    sourceValue = index01; break;
    default:         sourceValue = 0; break;
  }
  return lerp(prop.min, prop.max, clamp01(sourceValue));
}

/**
 * Mutates inst in place, applying transform mappings.
 * angle01 = atan2(cell.ny - originY, cell.nx - originX) mapped to 0..1
 */
export function computeTransform(
  inst: RepeatInstance,
  instanceIndex: number,
  totalInstances: number,
  cellNx: number,
  cellNy: number,
  fieldValue: number,
  noiseValue: number,
  originX: number,
  originY: number,
  config: TransformConfig,
): void {
  const angle01 = (Math.atan2(cellNy - originY, cellNx - originX) / (2 * Math.PI) + 1) % 1;
  const index01 = totalInstances > 1 ? instanceIndex / (totalInstances - 1) : 0;

  // scale — multiplicative
  const scaleMult = resolveSource(config.scale, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  inst.scale = Math.max(0, inst.scale * scaleMult);

  // rotation — additive (degrees)
  const rotAdd = resolveSource(config.rotation, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  inst.rotation = inst.rotation + rotAdd;

  // length — multiplicative
  const lenMult = resolveSource(config.length, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  inst.length = Math.max(0, inst.length * lenMult);

  // thickness — multiplicative
  const thkMult = resolveSource(config.thickness, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  inst.thickness = Math.max(0, inst.thickness * thkMult);

  // opacity — multiplicative
  const opMult = resolveSource(config.opacity, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  inst.opacity = clamp01(inst.opacity * opMult);

  // color — additive offset on fieldValue (renderer resolves color after)
  const colorAdd = resolveSource(config.color, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  inst.colorOffset = colorAdd;

  // offsetX / offsetY — additive (pixels)
  const oxAdd = resolveSource(config.offsetX, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  const oyAdd = resolveSource(config.offsetY, cellNx, cellNy, fieldValue, noiseValue, angle01, index01);
  inst.x = inst.x + oxAdd;
  inst.y = inst.y + oyAdd;
}

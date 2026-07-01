// Formula evaluator — pure computation, sandboxed, no React, no DOM, no store access.
// Formulas are compiled via new Function with dangerous globals shadowed.

import type { Cell } from './grid';
import type { FieldOrigin } from './field';

const MAX_FORMULA_LENGTH = 500;

// Shadow dangerous globals inside the formula body — prevents DOM/network access
const SHADOW_GLOBALS = [
  'window', 'document', 'globalThis', 'self', 'frames', 'parent',
  'fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage',
  'indexedDB', 'crypto', 'navigator', 'location', 'history',
  'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame', 'console',
].map((n) => `var ${n}=undefined;`).join('');

/**
 * A compiled, sandboxed formula function.
 * Parameters match the formula variable names available to the user.
 * Math is the only injected global — all other globals are shadowed.
 */
export type FormulaFn = (
  x: number,
  y: number,
  nx: number,
  ny: number,
  d: number,
  a: number,
  t: number,
  i: number,
  Math: typeof Math,
) => number;

/**
 * Compile a formula string into a sandboxed function.
 * Returns null if the formula is empty, too long, or contains a syntax/runtime error.
 */
export function compileFormula(formula: string): FormulaFn | null {
  if (!formula.trim() || formula.length > MAX_FORMULA_LENGTH) return null;
  try {
    const fn = new Function(
      'x', 'y', 'nx', 'ny', 'd', 'a', 't', 'i', 'Math',
      `"use strict"; ${SHADOW_GLOBALS} return (${formula});`,
    ) as FormulaFn;
    // Dry-run with dummy values to surface immediate runtime errors
    fn(0, 0, 0, 0, 0, 0, 0, 0, Math);
    return fn;
  } catch {
    return null;
  }
}

/**
 * Evaluate a compiled formula, clamping the result to [0, 1].
 * Returns 0 silently on any runtime error.
 */
export function evalFormula(
  fn: FormulaFn,
  x: number, y: number, nx: number, ny: number,
  d: number, a: number, t: number, i: number,
): number {
  try {
    const v = fn(x, y, nx, ny, d, a, t, i, Math);
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
  } catch {
    return 0;
  }
}

/**
 * Evaluate a compiled formula for rotation, clamping the result to [0, 360].
 * Returns 0 silently on any runtime error.
 */
export function evalFormulaRotation(
  fn: FormulaFn,
  x: number, y: number, nx: number, ny: number,
  d: number, a: number, t: number, i: number,
): number {
  try {
    const v = fn(x, y, nx, ny, d, a, t, i, Math);
    return Number.isFinite(v) ? Math.max(0, Math.min(360, v)) : 0;
  } catch {
    return 0;
  }
}

/** Returns true if the formula string references the time variable `t`. */
export function isTimeDependentFormula(formula: string): boolean {
  return /\bt\b/.test(formula);
}

/**
 * Precompute per-cell geometric distance (d) and angle (a) from the field origin.
 * d is normalised so the farthest cell from the origin = 1.
 * a is in radians, range 0..2π (0 = right, π = left).
 */
export function computeGeometryArrays(
  cells: Cell[],
  origin: FieldOrigin,
  rows: number,
  cols: number,
): { dValues: Float32Array; aValues: Float32Array } {
  const n = cells.length;
  const dValues = new Float32Array(n);
  const aValues = new Float32Array(n);
  const maxC = Math.max(1, cols - 1);
  const maxR = Math.max(1, rows - 1);

  // First pass: find max distance for normalisation
  let maxDist = 0;
  for (let ci = 0; ci < n; ci++) {
    const cell = cells[ci]!;
    const nx = cell.col / maxC;
    const ny = cell.row / maxR;
    const dx = nx - origin.x;
    const dy = ny - origin.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > maxDist) maxDist = dist;
  }
  const invMax = maxDist > 0 ? 1 / maxDist : 0;

  // Second pass: fill normalised d and angle a
  for (let ci = 0; ci < n; ci++) {
    const cell = cells[ci]!;
    const nx = cell.col / maxC;
    const ny = cell.row / maxR;
    const dx = nx - origin.x;
    const dy = ny - origin.y;
    dValues[ci] = Math.sqrt(dx * dx + dy * dy) * invMax;
    aValues[ci] = Math.atan2(dy, dx) + Math.PI; // 0..2π
  }
  return { dValues, aValues };
}

/**
 * Evaluate a compiled formula into a pre-allocated output array.
 * Zero allocation per call — writes directly into `out`.
 */
export function evaluateFormulaIntoArray(
  fn: FormulaFn,
  cells: Cell[],
  dValues: Float32Array,
  aValues: Float32Array,
  rows: number,
  cols: number,
  t: number,
  out: Float32Array,
  isRotation: boolean,
): void {
  const n = cells.length;
  const maxC = Math.max(1, cols - 1);
  const maxR = Math.max(1, rows - 1);
  for (let ci = 0; ci < n; ci++) {
    const cell = cells[ci]!;
    const x  = cell.col;
    const y  = cell.row;
    const nx = cell.col / maxC;
    const ny = cell.row / maxR;
    const d  = ci < dValues.length ? dValues[ci] : 0;
    const a  = ci < aValues.length ? aValues[ci] : 0;
    out[ci] = isRotation
      ? evalFormulaRotation(fn, x, y, nx, ny, d, a, t, ci)
      : evalFormula(fn, x, y, nx, ny, d, a, t, ci);
  }
}

/**
 * Measure how long it takes to evaluate a formula across all cells (ms).
 * Used to detect slow formulas at write time — threshold is 16ms.
 */
export function benchmarkFormulaMs(
  fn: FormulaFn,
  cells: Cell[],
  dValues: Float32Array,
  aValues: Float32Array,
  rows: number,
  cols: number,
): number {
  const scratch = new Float32Array(cells.length);
  const start = performance.now();
  evaluateFormulaIntoArray(fn, cells, dValues, aValues, rows, cols, 0, scratch, false);
  return performance.now() - start;
}

// ── Formula presets ───────────────────────────────────────────────────────────

export interface FormulaPreset {
  name: string;
  formula: string;
}

export const SCALE_PRESETS: FormulaPreset[] = [
  { name: 'Radial pulse',  formula: 'Math.sin(d * Math.PI * 4 + t) * 0.5 + 0.5' },
  { name: 'Row wave',      formula: 'Math.sin(ny * Math.PI * 6 + t) * 0.5 + 0.5' },
  { name: 'Noise-like',    formula: 'Math.abs(Math.sin(x * 0.5 + t) * Math.cos(y * 0.5))' },
  { name: 'Center burst',  formula: 'Math.pow(1 - d, 2 + Math.sin(t))' },
];

export const OPACITY_PRESETS: FormulaPreset[] = [
  { name: 'Sweep',   formula: 'Math.max(0, Math.sin(nx * Math.PI + t))' },
  { name: 'Flicker', formula: 'Math.abs(Math.sin(i * 0.3 + t * 2))' },
];

export const ROTATION_PRESETS: FormulaPreset[] = [
  { name: 'Spin field',   formula: 'a * (180 / Math.PI) + t * 30' },
  { name: 'Radial twist', formula: 'd * 360 + t * 20' },
];

export const DELAY_PRESETS: FormulaPreset[] = [
  { name: 'Ripple',    formula: 'd * 2' },
  { name: 'Diagonal', formula: '(nx + ny) * 1.5' },
];

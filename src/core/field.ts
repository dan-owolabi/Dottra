// Field engine — pure computation, no React, no DOM, no store access.
// computeField is called only on config change, never inside rAF.
// Output is a Float32Array indexed by cell position (same order as cells[]).

import { createNoise2D } from 'simplex-noise';
import type { Cell } from './grid';

export type FieldType =
  | 'distance-euclidean'
  | 'distance-manhattan'
  | 'distance-chebyshev'
  | 'directional-row'
  | 'directional-col'
  | 'directional-diagonal'
  | 'radial-distance'
  | 'radial-angle'
  | 'radial-tangent'
  | 'flow-noise'
  | 'grain-noise'
  | 'wave-noise'
  | 'turbulence-noise';

export interface FieldOrigin {
  x: number; // normalised 0..1
  y: number; // normalised 0..1
}

export interface FieldModifiers {
  invert: boolean;
  clampEnabled: boolean; // when false, clampMin/Max are ignored
  clampMin: number;      // default 0
  clampMax: number;      // default 1
  quantize: number;      // 0 = off; > 0 = number of steps
}

export interface FlowNoiseConfig {
  scale: number;       // spatial frequency multiplier, default 3.0
  octaves: number;     // fBm layers, default 4
  persistence: number; // amplitude decay per octave, default 0.5
  lacunarity: number;  // frequency multiplier per octave, default 2.0
  seed: number;        // shifts noise origin for deterministic variation, default 0
}

export interface NoiseConfig {
  strength:   number; // 0..1 — overall influence on field values
  scale:      number; // 0..1 — spatial frequency scale factor
  seed:       number; // 0..99 — deterministic variation seed
  // Grain params
  density:    number; // 0..1 — bias towards sparse(0) or dense(1) coverage
  spread:     number; // 0..1 — block clustering size (0 = per-cell, 1 = large blocks)
  // Wave params
  frequency:  number; // 1..20 — number of stripe bands across the grid
  direction:  number; // 0..180 — angle of wave propagation in degrees
  phase:      number; // 0..1 — phase offset along the wave
  // Turbulence params
  intensity:  number; // 0..1 — contrast of the turbulent ridges
  complexity: number; // 1..6 — number of fBm octaves (capped at 4 for >10k cells)
  swirl:      number; // 0..1 — coordinate warp strength (domain distortion)
}

export const NOISE_DEFAULTS: NoiseConfig = {
  strength:   1.0,
  scale:      0.5,
  seed:       0,
  density:    0.5,
  spread:     0.3,
  frequency:  6,
  direction:  0,
  phase:      0,
  intensity:  0.5,
  complexity: 3,
  swirl:      0.3,
};

export interface Attractor {
  id: string;
  x: number;        // normalized 0..1
  y: number;        // normalized 0..1
  strength: number; // -1..1 — how strongly it pulls field values up/down
  radius: number;   // normalized 0..1 — area of influence
}

export interface FieldConfig {
  fieldType: FieldType;
  origin: FieldOrigin;
  modifiers: FieldModifiers;
  flowNoise?: FlowNoiseConfig;  // only used when fieldType === 'flow-noise'
  noiseConfig?: NoiseConfig;    // used by grain-noise / wave-noise / turbulence-noise
  attractors?: Attractor[];     // applied to any field type as a post-pass
}

const TWO_PI = Math.PI * 2;
const HALF_PI = Math.PI / 2;

/**
 * Two-pass in-place normalisation for distance-based fields.
 * If all values are equal (e.g. 1×1 grid), sets all to 0.5.
 * No allocation — operates on the provided Float32Array.
 */
function normalise(out: Float32Array, n: number): void {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < n; i++) {
    if (out[i] < min) min = out[i];
    if (out[i] > max) max = out[i];
  }
  const range = max - min;
  if (range < 1e-10) {
    for (let i = 0; i < n; i++) out[i] = 0.5;
    return;
  }
  const inv = 1 / range;
  for (let i = 0; i < n; i++) out[i] = (out[i] - min) * inv;
}

/**
 * Apply modifiers in order: invert → clamp+renorm → quantize.
 * No allocation — operates in place on the provided Float32Array.
 */
function applyModifiers(out: Float32Array, n: number, mods: FieldModifiers): void {
  // 1. Invert
  if (mods.invert) {
    for (let i = 0; i < n; i++) out[i] = 1 - out[i];
  }

  // 2. Clamp + renormalise
  if (mods.clampEnabled) {
    const lo = mods.clampMin;
    const hi = mods.clampMax;
    const range = hi - lo;
    const inv = range < 1e-10 ? 0 : 1 / range;
    for (let i = 0; i < n; i++) {
      let v = out[i];
      if (v < lo) v = lo;
      else if (v > hi) v = hi;
      out[i] = range < 1e-10 ? 0.5 : (v - lo) * inv;
    }
  }

  // 3. Quantize
  if (mods.quantize > 0) {
    const steps = mods.quantize;
    for (let i = 0; i < n; i++) {
      out[i] = Math.floor(out[i] * steps) / steps;
    }
  }
}

/**
 * Seeded PRNG (bit-mix variant) for deterministic noise generation.
 * Used as the randomFn argument to createNoise2D.
 */
function seededRandom(seed: number): () => number {
  let s = ((seed >>> 0) ^ 0xdeadbeef) >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 16), 0x45d9f3b)) >>> 0;
    s = (Math.imul(s ^ (s >>> 16), 0x45d9f3b)) >>> 0;
    return ((s ^ (s >>> 16)) >>> 0) / 0x100000000;
  };
}

/**
 * Integer bit-mix hash — maps any integer to a deterministic float in [0, 1).
 * Used for per-cell grain noise so no PRNG state needs to be threaded.
 */
function fxhash(n: number): number {
  let h = ((n ^ (n >>> 16)) * 0x45d9f3b) | 0;
  h = ((h ^ (h >>> 16)) * 0x45d9f3b) | 0;
  h = (h ^ (h >>> 16)) | 0;
  return (h >>> 0) / 0x100000000;
}

/**
 * Compute a field value for every cell.
 *
 * Pure function — no side effects, no allocations outside the output array.
 * Returns a new Float32Array of length cells.length with values in [0, 1].
 */
export function computeField(cells: Cell[], config: FieldConfig): Float32Array {
  const n = cells.length;
  const out = new Float32Array(n);

  if (n === 0) return out;

  const { fieldType, origin, modifiers } = config;
  const ox = origin.x;
  const oy = origin.y;

  switch (fieldType) {
    case 'distance-euclidean':
    case 'radial-distance': {
      for (let i = 0; i < n; i++) {
        const dx = cells[i].nx - ox;
        const dy = cells[i].ny - oy;
        out[i] = Math.sqrt(dx * dx + dy * dy);
      }
      normalise(out, n);
      break;
    }

    case 'distance-manhattan': {
      for (let i = 0; i < n; i++) {
        const dx = cells[i].nx - ox;
        const dy = cells[i].ny - oy;
        out[i] = Math.abs(dx) + Math.abs(dy);
      }
      normalise(out, n);
      break;
    }

    case 'distance-chebyshev': {
      for (let i = 0; i < n; i++) {
        const dx = Math.abs(cells[i].nx - ox);
        const dy = Math.abs(cells[i].ny - oy);
        out[i] = dx > dy ? dx : dy;
      }
      normalise(out, n);
      break;
    }

    case 'directional-row': {
      for (let i = 0; i < n; i++) out[i] = cells[i].ny;
      break;
    }

    case 'directional-col': {
      for (let i = 0; i < n; i++) out[i] = cells[i].nx;
      break;
    }

    case 'directional-diagonal': {
      for (let i = 0; i < n; i++) out[i] = (cells[i].nx + cells[i].ny) / 2;
      break;
    }

    case 'radial-angle': {
      // atan2 → -π..π → normalise to 0..1
      for (let i = 0; i < n; i++) {
        const angle = Math.atan2(cells[i].ny - oy, cells[i].nx - ox);
        out[i] = (angle + Math.PI) / TWO_PI;
      }
      break;
    }

    case 'radial-tangent': {
      // Perpendicular to radial: rotate angle by +90°, wrap to 0..1
      for (let i = 0; i < n; i++) {
        const angle = Math.atan2(cells[i].ny - oy, cells[i].nx - ox) + HALF_PI;
        // Wrap into [0, 2π) then normalise
        out[i] = ((angle % TWO_PI) + TWO_PI) % TWO_PI / TWO_PI;
      }
      break;
    }

    case 'flow-noise': {
      const fn = config.flowNoise;
      const scale       = fn?.scale       ?? 3.0;
      const octaves     = fn?.octaves     ?? 4;
      const persistence = fn?.persistence ?? 0.5;
      const lacunarity  = fn?.lacunarity  ?? 2.0;
      const seed        = fn?.seed        ?? 0;

      const noise2D = createNoise2D(seededRandom(seed));

      for (let i = 0; i < n; i++) {
        let value  = 0;
        let amp    = 1;
        let freq   = scale;
        let ampMax = 0;

        for (let oct = 0; oct < octaves; oct++) {
          value  += noise2D(cells[i].nx * freq, cells[i].ny * freq) * amp;
          ampMax += amp;
          amp    *= persistence;
          freq   *= lacunarity;
        }

        // Map fBm output (~[-1,1]) to [0,1]
        out[i] = ampMax > 0 ? (value / ampMax + 1) * 0.5 : 0.5;
      }
      normalise(out, n);
      break;
    }

    case 'grain-noise': {
      // Deterministic per-cell (or per-cluster) hash noise.
      // spread controls block clustering; density biases the distribution.
      const nc = config.noiseConfig ?? NOISE_DEFAULTS;
      const clusterSize = Math.max(1, Math.round(nc.spread * 10));
      // density power curve: density=0 → exp=2 (sparse), density=0.5 → exp=1, density=1 → exp=0.5
      const densityExp = Math.pow(2, 1 - 2 * nc.density);
      const seedBase = (nc.seed * 1000) | 0;

      for (let i = 0; i < n; i++) {
        const cell = cells[i]!;
        const cr = Math.floor(cell.row / clusterSize);
        const cc = Math.floor(cell.col / clusterSize);
        // Combine cluster coords + seed into a single hash key
        const hashKey = (seedBase + (cr * 73856093) ^ (cc * 19349663)) | 0;
        let v = fxhash(hashKey);
        // Apply density power curve
        v = Math.pow(v, densityExp);
        // Apply strength (blend toward 0.5)
        out[i] = 0.5 + (v - 0.5) * nc.strength;
      }
      normalise(out, n);
      break;
    }

    case 'wave-noise': {
      // Directional sine wave projected onto a unit vector.
      const nc = config.noiseConfig ?? NOISE_DEFAULTS;
      const angle = nc.direction * (Math.PI / 180);
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      // scale maps 0..1 → 0.2..1.0 multiplier on frequency
      const effectiveFreq = nc.frequency * (0.2 + nc.scale * 0.8);
      const phaseOffset = nc.phase * TWO_PI;

      for (let i = 0; i < n; i++) {
        const cell = cells[i]!;
        const dot = cell.nx * cosA + cell.ny * sinA;
        const v = (Math.sin(dot * effectiveFreq * TWO_PI + phaseOffset) + 1) * 0.5;
        // Apply strength (blend toward 0.5)
        out[i] = 0.5 + (v - 0.5) * nc.strength;
      }
      // Wave is already in [0,1]; no normalise needed (strength can shrink range)
      break;
    }

    case 'turbulence-noise': {
      // Multi-octave absolute simplex noise (turbulence / ridged).
      // Optional domain-distortion (swirl) applied before sampling.
      const nc = config.noiseConfig ?? NOISE_DEFAULTS;
      const effectiveComplexity = n > 10_000
        ? Math.min(Math.round(nc.complexity), 4)
        : Math.max(1, Math.round(nc.complexity));
      const baseScale = 1 + nc.scale * 4; // scale 0..1 → spatial freq 1..5
      const noise2D   = createNoise2D(seededRandom(nc.seed));
      const swirlN2D  = nc.swirl > 0 ? createNoise2D(seededRandom((nc.seed + 99) | 0)) : null;

      for (let i = 0; i < n; i++) {
        const cell = cells[i]!;
        let sx = cell.nx * baseScale;
        let sy = cell.ny * baseScale;

        // Domain distortion (swirl)
        if (swirlN2D && nc.swirl > 0) {
          const warpAngle = swirlN2D(sx, sy) * TWO_PI * nc.swirl;
          sx += Math.cos(warpAngle) * nc.swirl * 0.3;
          sy += Math.sin(warpAngle) * nc.swirl * 0.3;
        }

        let value  = 0;
        let amp    = 1;
        let freq   = 1;
        let ampMax = 0;

        for (let oct = 0; oct < effectiveComplexity; oct++) {
          value  += Math.abs(noise2D(sx * freq, sy * freq)) * amp;
          ampMax += amp;
          amp    *= 0.5;
          freq   *= 2.0;
        }

        // Absolute noise → [0,1]; boost contrast via intensity
        const raw = ampMax > 0 ? value / ampMax : 0;
        const contrasted = 0.5 + (raw - 0.5) * (1 + nc.intensity * 2);
        out[i] = contrasted < 0 ? 0 : contrasted > 1 ? 1 : contrasted;
      }
      // Apply strength then normalise for full range
      for (let i = 0; i < n; i++) out[i] = 0.5 + (out[i] - 0.5) * nc.strength;
      normalise(out, n);
      break;
    }
  }

  // ── Attractor post-pass ───────────────────────────────────────────────────
  // Applied after base field computation, before modifiers.
  // Each attractor adds strength * falloff to nearby cells.
  if (config.attractors && config.attractors.length > 0) {
    for (let i = 0; i < n; i++) {
      for (const att of config.attractors) {
        const dx = cells[i].nx - att.x;
        const dy = cells[i].ny - att.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < att.radius && att.radius > 0) {
          out[i] += att.strength * (1 - dist / att.radius);
        }
      }
      // Clamp to [0, 1]
      if (out[i] < 0) out[i] = 0;
      else if (out[i] > 1) out[i] = 1;
    }
  }

  applyModifiers(out, n, modifiers);
  return out;
}

/**
 * Precomputes simplex noise values for all cells.
 * Used as the noise source in the transform engine.
 * Returns a Float32Array in the same order as cells[], values in [0, 1].
 */
export function computeNoise(cells: Cell[], seed = 42): Float32Array {
  const n = cells.length;
  const out = new Float32Array(n);
  const noise2D = createNoise2D(seededRandom(seed));
  for (let i = 0; i < n; i++) {
    const cell = cells[i];
    if (!cell) continue;
    // simplex-noise returns [-1, 1]; map to [0, 1]
    out[i] = (noise2D(cell.nx * 4, cell.ny * 4) + 1) * 0.5;
  }
  return out;
}

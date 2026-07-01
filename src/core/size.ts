// Size resolution — pure computation, no React, no DOM, no store access.
// All sizes are proportions (0..1 where 1.0 = cellSize pixels).
// resolveSize returns a proportion; the renderer multiplies by cellSize.

export type SizeMode  = 'fixed' | 'field' | 'coverage';
export type DashMode  = 'fixed' | 'field';
export type CurveType = 'linear' | 'ease' | 'power';

export interface SizeConfig {
  fixedSize: number;           // proportion, default 0.72
  minSize: number;             // proportion, default 0.1
  maxSize: number;             // proportion, default 1.0
  sizeCurve: CurveType;        // default 'linear'
  sizePowerGamma: number;      // default 2
  coverageBaseSize: number;    // proportion, default 0.72
  coverageGamma: number;       // default 1
  coverageThreshold: number | null; // null = disabled
}

export interface DashMappingConfig {
  minVal: number;   // field min (proportion for length, px for thickness)
  maxVal: number;   // field max
  curve: CurveType; // default 'linear'
  gamma: number;    // default 2
}

/** Apply a curve function to t ∈ [0, 1]. No allocation. */
export function applyCurve(t: number, curve: CurveType, gamma: number): number {
  if (curve === 'linear') return t;
  if (curve === 'ease')   return t * t * (3 - 2 * t);
  return Math.pow(t, gamma); // power
}

/** Linear interpolation. No allocation. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Resolve mark size (as a proportion of cellSize) from the current mode.
 * - fixed:    returns config.fixedSize
 * - field:    lerp(min, max, curve(fieldValue))
 * - coverage: baseSize * pow(coverageValue, gamma); 0 if below threshold
 *
 * No object allocation. All math is inline.
 */
export function resolveSize(
  mode: SizeMode,
  config: SizeConfig,
  fieldValue: number,
  coverageValue: number,
): number {
  if (mode === 'fixed') {
    return config.fixedSize;
  }

  if (mode === 'field') {
    const t = applyCurve(
      Math.max(0, Math.min(1, fieldValue)),
      config.sizeCurve,
      config.sizePowerGamma,
    );
    return lerp(config.minSize, config.maxSize, t);
  }

  // coverage
  if (config.coverageThreshold !== null && coverageValue < config.coverageThreshold) {
    return 0;
  }
  return config.coverageBaseSize * Math.pow(Math.max(0, coverageValue), config.coverageGamma);
}

/**
 * Resolve a single dash dimension (length proportion or thickness px).
 * - fixed: returns fixedValue unchanged
 * - field: lerp(minVal, maxVal, curve(fieldValue))
 *
 * No object allocation.
 */
export function resolveMapping(
  mode: DashMode,
  fixedValue: number,
  config: DashMappingConfig,
  fieldValue: number,
): number {
  if (mode === 'fixed') return fixedValue;
  const t = applyCurve(
    Math.max(0, Math.min(1, fieldValue)),
    config.curve,
    config.gamma,
  );
  return lerp(config.minVal, config.maxVal, t);
}

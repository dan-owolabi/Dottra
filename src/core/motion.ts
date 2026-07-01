// ── Types ─────────────────────────────────────────────────────────────────────

export type AnimationType =
  | 'none'
  | 'pulse'
  | 'wave'
  | 'ripple'
  | 'sweep'
  | 'glow'
  | 'spiral';

export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';

// ── Easing ────────────────────────────────────────────────────────────────────

/**
 * Map a 0..1 progress value through an easing curve.
 * Pure, no allocation.
 */
export function applyEasing(t: number, easing: EasingType): number {
  switch (easing) {
    case 'linear':      return t;
    case 'ease-in':     return t * t;
    case 'ease-out':    return 1 - (1 - t) * (1 - t);
    case 'ease-in-out': return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) * (-2 * t + 2) / 2;
  }
}

// ── Delay computation ─────────────────────────────────────────────────────────

/**
 * Compute per-cell delay values from field values + random jitter seed.
 * delay[i] = fieldValues[i] * delayStep + randomValues[i] * jitter
 *
 * Returns a NEW Float32Array — called only on config change, never inside rAF.
 */
export function computeDelays(
  fieldValues: Float32Array,
  randomValues: Float32Array,
  delayStep: number,
  jitter: number,
): Float32Array {
  const n = Math.min(fieldValues.length, randomValues.length);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = fieldValues[i] * delayStep + randomValues[i] * jitter;
  }
  return out;
}

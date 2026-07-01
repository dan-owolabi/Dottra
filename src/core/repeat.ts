// Repeat engine — pure functions, no React, no DOM, no store.
// computeRepeat fills a pre-allocated instance pool (zero allocation in rAF).

const DEG_TO_RAD = Math.PI / 180;
const COS45 = Math.cos(45 * DEG_TO_RAD); // ≈ 0.7071
const SIN45 = Math.sin(45 * DEG_TO_RAD); // ≈ 0.7071

export type RepeatMode = 'none' | 'row' | 'column' | 'radial' | 'ring' | 'diagonal';

export interface RepeatConfig {
  mode: RepeatMode;
  count: number;    // 1..24
  spacing: number;  // px between instances
  offset: number;   // px offset of first instance from centre
}

export interface RepeatInstance {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  opacity: number;
  color: string;
  length: number;
  thickness: number;
  colorOffset: number; // additive offset for color transform (0 = no change)
}

/**
 * Fills pool[0..N-1] with repeat instances and returns N.
 * The pool must be pre-allocated (length >= config.count).
 * All positions are absolute canvas coordinates.
 */
export function computeRepeat(
  baseX: number,
  baseY: number,
  config: RepeatConfig,
  pool: RepeatInstance[],
  baseRotation: number,
  baseScale: number,
  baseOpacity: number,
  baseColor: string,
  baseLength: number,
  baseThickness: number,
): number {
  const { mode, count, spacing, offset } = config;

  if (mode === 'none' || count <= 0) {
    const inst = pool[0]!;
    inst.x = baseX;
    inst.y = baseY;
    inst.rotation = baseRotation;
    inst.scale = baseScale;
    inst.opacity = baseOpacity;
    inst.color = baseColor;
    inst.length = baseLength;
    inst.thickness = baseThickness;
    inst.colorOffset = 0;
    return 1;
  }

  const n = Math.min(count, pool.length);
  const half = (n - 1) / 2;

  for (let i = 0; i < n; i++) {
    const inst = pool[i]!;
    inst.rotation = baseRotation;
    inst.scale = baseScale;
    inst.opacity = baseOpacity;
    inst.color = baseColor;
    inst.length = baseLength;
    inst.thickness = baseThickness;
    inst.colorOffset = 0;

    switch (mode) {
      case 'row': {
        const d = (i - half) * spacing + offset;
        inst.x = baseX + d;
        inst.y = baseY;
        break;
      }
      case 'column': {
        const d = (i - half) * spacing + offset;
        inst.x = baseX;
        inst.y = baseY + d;
        break;
      }
      case 'radial': {
        // Evenly spaced around a full circle; radius = spacing/2 + offset
        const angleDeg = i * (360 / n);
        const angleRad = angleDeg * DEG_TO_RAD;
        const radius = spacing / 2 + offset;
        inst.x = baseX + Math.cos(angleRad) * radius;
        inst.y = baseY + Math.sin(angleRad) * radius;
        break;
      }
      case 'ring': {
        // Fixed radius = spacing + offset, evenly spaced
        const angleDeg = i * (360 / n);
        const angleRad = angleDeg * DEG_TO_RAD;
        const radius = spacing + offset;
        inst.x = baseX + Math.cos(angleRad) * radius;
        inst.y = baseY + Math.sin(angleRad) * radius;
        break;
      }
      case 'diagonal': {
        const d = (i - half) * spacing + offset;
        inst.x = baseX + d * COS45;
        inst.y = baseY + d * SIN45;
        break;
      }
      default: {
        inst.x = baseX;
        inst.y = baseY;
        break;
      }
    }
  }

  return n;
}

export const REPEAT_DEFAULTS: RepeatConfig = {
  mode: 'none',
  count: 4,
  spacing: 20,
  offset: 0,
};

// Pure color utilities — no React, no DOM, no store.

import type { ColorMappingMode, GradientStop } from '../store/slices/color';

// ── Hex parsing helpers ──────────────────────────────────────────────────────

/** Parse a 6-digit hex string (with or without #) to [r, g, b] in 0..255. */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.charAt(0) === '#' ? hex.slice(1) : hex;
  const n = parseInt(h.length === 3
    ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
    : h, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** Convert [r, g, b] in 0..255 to a '#rrggbb' hex string. */
function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => {
    const c = Math.round(Math.max(0, Math.min(255, v)));
    return c.toString(16).padStart(2, '0');
  }).join('');
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Linearly interpolate between two hex colors in RGB space.
 * t = 0 → a, t = 1 → b.
 */
export function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

/**
 * Resolve a per-cell color given the current color mode and cell's field value.
 * Pure function — safe to call per-cell in the render loop.
 */
export function resolveColor(
  mode: ColorMappingMode,
  fieldValue: number,
  primaryColor: string,
  gradient: GradientStop[],
  paletteStops: string[],
): string {
  switch (mode) {
    case 'field-gradient': {
      if (gradient.length === 0) return primaryColor;
      const start = gradient[0].color;
      const end   = gradient[gradient.length - 1].color;
      return lerpColor(start, end, Math.max(0, Math.min(1, fieldValue)));
    }
    case 'palette-steps': {
      if (paletteStops.length === 0) return primaryColor;
      const idx = Math.floor(fieldValue * paletteStops.length);
      const clamped = Math.max(0, Math.min(paletteStops.length - 1, idx));
      return paletteStops[clamped];
    }
    case 'solid':
    default:
      return primaryColor;
  }
}

/**
 * Build the CSS filter string for glow + blur effects.
 * Returns empty string when both effects are inactive.
 */
export function buildCanvasFilter(
  glowEnabled: boolean,
  glowStrength: number,
  blurAmount: number,
  glowColor: string,
): string {
  const parts: string[] = [];
  if (blurAmount > 0) parts.push(`blur(${blurAmount}px)`);
  if (glowEnabled && glowStrength > 0) {
    parts.push(`drop-shadow(0 0 ${glowStrength}px ${glowColor})`);
  }
  return parts.join(' ');
}

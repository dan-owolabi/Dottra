import LZString from 'lz-string';
import type { Design } from '../../store/design';
import type { Preset } from '../../store/slices/preset';

/**
 * How designs travel to and from the account (presets and projects).
 *
 * lz-string compressed JSON, the same encoding share links use: sorted cell ids compress very
 * well, so even a 500×500 grid stays small. The server stores the string as-is; validation
 * happens here, when a design comes back.
 */

export function encodeDesign(design: Design): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(design));
}

/** null when it can't be decoded or lacks what designToState reads */
export function decodeDesign(data: string): Design | null {
  try {
    const design = JSON.parse(LZString.decompressFromEncodedURIComponent(data) ?? '');
    const ok = design && typeof design === 'object'
      && ['grid', 'marks', 'field', 'motion', 'color', 'mask'].every((k) => design[k] && typeof design[k] === 'object')
      && Array.isArray(design.mask.activeCells);
    return ok ? (design as Design) : null;
  } catch {
    return null;
  }
}

// A preset's own fields, which travel alongside its design rather than inside it
const PRESET_META = new Set(['id', 'name', 'category', 'createdAt', 'thumbnail']);

/** The design inside a preset (older local presets may carry extra fields; they're kept) */
export function designOfPreset(p: Preset): Design {
  return Object.fromEntries(Object.entries(p).filter(([k]) => !PRESET_META.has(k))) as Design;
}

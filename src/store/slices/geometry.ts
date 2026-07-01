import type { MarkType } from '../../core/marks';

/**
 * Per-mark-type geometry config stored in the Zustand store.
 * Mirrors MarkGeometry but WITHOUT base_scale — that is resolved per cell
 * at render time via sizeMode/sizeConfig.
 */
export interface MarkGeometryConfig {
  width:        number; // width multiplier  (final_width  = width  * base_scale)
  height:       number; // height multiplier (final_height = height * base_scale)
  length:       number; // length multiplier (final_length = length * base_scale)
  thickness:    number; // stroke width in px
  aspect_ratio: number; // height/width for ellipse; 1.0 = circle
  head_size:    number; // head half-width multiplier for tapered-bar; cap_width in px for stem
  tail_size:    number; // tail half-width multiplier for tapered-bar (0=point); cap_height in px for stem
  cap_mode?:    'both' | 'top' | 'bottom' | 'none'; // stem only
}

export type GeometryByType = Record<MarkType, MarkGeometryConfig>;

export interface GeometrySlice {
  geometryByType: GeometryByType;
  setGeometryForType: (type: MarkType, patch: Partial<MarkGeometryConfig>) => void;
}

const BASE: MarkGeometryConfig = {
  width: 1.0, height: 1.0, length: 0.6,
  thickness: 2, aspect_ratio: 1.0, head_size: 1.0, tail_size: 0.0,
};

export const geometryDefaults: GeometryByType = {
  'dot':          { ...BASE },
  'ellipse':      { ...BASE, height: 0.6, aspect_ratio: 0.6 },
  'pixel':        { ...BASE },
  'dash':         { ...BASE },
  'long-dash':    { ...BASE, length: 1.5 },
  'bar':          { ...BASE, length: 0.8, height: 0.2 },  // height is a proportion of base_scale
  'tapered-bar':  { ...BASE, length: 0.8, thickness: 8, tail_size: 0.2 },
  'arrow':        { ...BASE, length: 0.7, thickness: 2, head_size: 0.15 },
  'triangle':     { ...BASE },
  'diamond':      { ...BASE },
  'hexagon':      { ...BASE },
  'corner-pair':  { ...BASE, length: 0.5 },
  'cross':        { ...BASE, length: 0.8 },
  'stem':         { ...BASE, thickness: 0.15, head_size: 0.5, tail_size: 0.15, cap_mode: 'both' },
};

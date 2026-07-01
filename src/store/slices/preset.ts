import type { MarkType, DashOptions } from '../../core/marks';
import type { SizeMode, SizeConfig, DashMode, DashMappingConfig } from '../../core/size';
import type { FieldConfig } from '../../core/field';
import type { AnimationType, EasingType } from '../../core/motion';
import type { ColorMappingMode, GradientStop } from './color';
import type { GeometryByType } from './geometry';
import type { RepeatConfig } from '../../core/repeat';
import type { TransformConfig } from '../../core/transform';
import type { ConnectionStyle, BlobConfig, MergeConfig } from './network';
import type { TextMaskConfig, TextOverlayConfig } from './text';

// ── Sub-config interfaces ───────────────────────────────────────────────────

export interface PresetGridConfig {
  rows: number;
  cols: number;
  cellSize: number;
  rowGap?: number;
  colGap?: number;
}

export interface PresetMarksConfig {
  markType: MarkType;
  rotation: number;
  opacity: number;
  markOptions: DashOptions;
  sizeMode: SizeMode;
  sizeConfig: SizeConfig;
  dashLengthMode: DashMode;
  dashLengthConfig: DashMappingConfig;
  dashThicknessMode: DashMode;
  dashThicknessConfig: DashMappingConfig;
}

export interface PresetMotionConfig {
  animationType: AnimationType;
  duration: number;
  delayStep: number;
  easing: EasingType;
  amplitude: number;
  jitter: number;
  isPlaying: boolean;
}

export interface PresetColorConfig {
  primaryColor: string;
  backgroundColor: string;
  mappingMode: ColorMappingMode;
  gradient: GradientStop[];
  paletteStops?: string[];
  glowEnabled?: boolean;
  glowStrength?: number;
  blurAmount?: number;
}

export interface PresetMask {
  /** Sorted array of active cell IDs — round-trips to Record<string,boolean> */
  activeCells: string[];
  /** Phase 11: masked cells (optional for forward compat) */
  maskedCells?: string[];
}

// ── Full Preset type ────────────────────────────────────────────────────────

export interface Preset {
  id: string;
  name: string;
  category: string;
  createdAt: number;
  grid: PresetGridConfig;
  marks: PresetMarksConfig;
  field: FieldConfig;
  motion: PresetMotionConfig;
  color: PresetColorConfig;
  mask: PresetMask;
  thumbnail?: string; // base64 JPEG data URL, captured at save time
  geometry?: { geometryByType: GeometryByType }; // optional for backward compat
  repeat?: RepeatConfig;       // optional for backward compat
  transform?: TransformConfig; // optional for backward compat
  cellColors?: Record<string, string>; // optional per-cell color overrides
  network?: {                           // optional for backward compat — defaults to empty
    connections: string[];
    style: ConnectionStyle;
    blob?:  BlobConfig;
    merge?: MergeConfig;
  };
  text?: {                              // optional for backward compat
    mode:    'mask' | 'overlay';
    mask:    TextMaskConfig;
    overlay: TextOverlayConfig;
  };
}

// ── Slice type and defaults ─────────────────────────────────────────────────

export interface PresetSlice {
  presets: Preset[];
  savePreset: (name: string, category: string, thumbnail?: string) => void;
  loadPreset: (id: string) => void;
  removePreset: (id: string) => void;
}

export const presetDefaults = {
  presets: [] as Preset[],
};

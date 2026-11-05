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

/**
 * Where presets persist. The default writes this browser's localStorage (v1, local dev).
 * v2 swaps in the account's cloud storage after sign-in (src/v2/cloud/presets.ts).
 */
export interface PresetStorage {
  /** Persist a new preset; may return the stored version (e.g. with a server-issued id) */
  save: (preset: Preset) => Promise<Preset | void>;
  remove: (id: string) => Promise<void>;
}

export interface PresetSlice {
  presets: Preset[];
  /** The list is being fetched (cloud storage) */
  presetsLoading: boolean;
  /** Last save/delete/load failure, shown in the Presets tab; null when fine */
  presetsError: string | null;
  /** Saves are optimistic: the preset appears at once and is withdrawn if storage fails */
  savePreset: (name: string, category: string, thumbnail?: string) => void;
  loadPreset: (id: string) => void;
  /** Optimistic too: restored if storage fails */
  removePreset: (id: string) => void;
  setPresets: (presets: Preset[]) => void;
  setPresetsStatus: (status: { loading?: boolean; error?: string | null }) => void;
  setPresetStorage: (storage: PresetStorage) => void;
}

export const presetDefaults = {
  presets: [] as Preset[],
  presetsLoading: false,
  presetsError: null as string | null,
};

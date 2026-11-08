import type { MarkType, DashOptions } from '../../core/marks';
import type { SizeMode, SizeConfig } from '../../core/size';
import type { FieldConfig, FieldModifiers, NoiseConfig } from '../../core/field';
import { NOISE_DEFAULTS } from '../../core/field';
import type { AnimationType, EasingType } from '../../core/motion';
import type { ColorMappingMode, GradientStop } from './color';
import type { RepeatConfig } from '../../core/repeat';
import type { TransformConfig } from '../../core/transform';
import type { ConnectionStyle, BlobConfig, MergeConfig } from './network';
import type { TextMaskConfig, TextOverlayConfig } from './text';

// ── Sub-config types ────────────────────────────────────────────────────────

export interface TemplateMarksConfig {
  type: MarkType;
  rotation: number;
  opacity: number;
  dashOptions: DashOptions;
}

export interface TemplateSizeConfig {
  sizeMode: SizeMode;
  sizeConfig: SizeConfig;
}

export interface TemplateMotionConfig {
  animationType: AnimationType;
  duration: number;
  delayStep: number;
  easing: EasingType;
  amplitude: number;
  jitter: number;
}

export interface TemplateColorConfig {
  primaryColor: string;
  backgroundColor: string;
  mappingMode: ColorMappingMode;
  gradient: GradientStop[];
}

// ── Template type ───────────────────────────────────────────────────────────

export interface Template {
  id: string;
  name: string;
  category: 'A' | 'B';
  grid: { rows: number; cols: number };
  marks: TemplateMarksConfig;
  size: TemplateSizeConfig;
  field: FieldConfig;
  motion: TemplateMotionConfig;
  color: TemplateColorConfig;
  /** 'none' = all cells inactive (Type B); 'all' = all cells active (Type A) */
  activateMask: 'none' | 'all';
  /** Optional repeat config for templates that demonstrate the repeat system */
  repeat?: RepeatConfig;
  /** Optional transform config for templates that demonstrate the transform system */
  transform?: TransformConfig;
  /** Optional network config for templates that demonstrate connections */
  network?: { connections: string[]; style: ConnectionStyle; blob?: BlobConfig; mergeConfig?: MergeConfig };
  /** Optional text config for templates that use text mask or overlay */
  text?: {
    mode:    'mask' | 'overlay';
    mask?:   TextMaskConfig;
    overlay?: TextOverlayConfig;
  };
}

// ── Shared defaults (inline constants, not exported) ───────────────────────

const DEFAULT_COLOR: TemplateColorConfig = {
  primaryColor: '#ffffff',
  backgroundColor: '#000000',
  mappingMode: 'solid',
  gradient: [
    { position: 0, color: '#000000' },
    { position: 1, color: '#ffffff' },
  ],
};

const CENTER: FieldConfig['origin'] = { x: 0.5, y: 0.5 };

const NO_MODS: FieldModifiers = {
  invert: false,
  clampEnabled: false,
  clampMin: 0,
  clampMax: 1,
  quantize: 0,
};

const DASH_OPT: DashOptions = { length: 0.6, thickness: 2, cap: 'round' };

// ── Template definitions ────────────────────────────────────────────────────

export const TEMPLATES: readonly Template[] = [

  // ── Type B: configured blank grids ───────────────────────────────────────

  {
    id: 'dot-grid',
    name: 'Dot Grid',
    category: 'B',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.72, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 1.5, delayStep: 0.05, easing: 'ease-in-out', amplitude: 1, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'none',
  },

  {
    id: 'pixel-grid',
    name: 'Pixel Grid',
    category: 'B',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'pixel', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.95, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.95, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'directional-row', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'sweep', duration: 2, delayStep: 0.06, easing: 'ease-in-out', amplitude: 0.8, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'none',
  },

  {
    id: 'dash-grid',
    name: 'Dash Grid',
    category: 'B',
    grid: { rows: 30, cols: 30 },
    marks: { type: 'dash', rotation: 0, opacity: 1, dashOptions: { length: 0.7, thickness: 3, cap: 'round' } },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.2, maxSize: 0.9, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'directional-col', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'wave', duration: 1.5, delayStep: 0.08, easing: 'ease-in-out', amplitude: 0.9, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'none',
  },

  {
    id: 'triangle-grid',
    name: 'Triangle Grid',
    category: 'B',
    grid: { rows: 30, cols: 30 },
    marks: { type: 'triangle', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.72, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'radial-distance', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'ripple', duration: 2, delayStep: 0.05, easing: 'ease-in-out', amplitude: 0.9, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'none',
  },

  {
    id: 'diamond-grid',
    name: 'Diamond Grid',
    category: 'B',
    grid: { rows: 30, cols: 30 },
    marks: { type: 'diamond', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.15, maxSize: 0.9, sizeCurve: 'ease', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 1.5, delayStep: 0.05, easing: 'ease-in-out', amplitude: 0.9, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'none',
  },

  // ── Type A: the sign-in backgrounds (src/v2/components/auth/GridBackdrop.tsx) ──
  // The same looks in the editor's terms. The backgrounds also react to the pointer and
  // light only a band of marks at a time, which templates can't express.

  {
    id: 'backdrop-ripple',
    name: 'Ripple',
    category: 'A',
    grid: { rows: 48, cols: 48 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: { sizeMode: 'fixed', sizeConfig: { fixedSize: 0.4, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null } },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'ripple', duration: 4.8, delayStep: 0.55, easing: 'ease-out', amplitude: 1, jitter: 0.03 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'backdrop-flow',
    name: 'Flow',
    category: 'A',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'dash', rotation: 0, opacity: 1, dashOptions: { length: 0.7, thickness: 2, cap: 'round' } },
    size: { sizeMode: 'fixed', sizeConfig: { fixedSize: 0.85, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null } },
    field: {
      fieldType: 'flow-noise',
      origin: CENTER,
      modifiers: NO_MODS,
      flowNoise: { scale: 2.4, octaves: 3, persistence: 0.5, lacunarity: 2.0, seed: 11 },
    },
    motion: { animationType: 'wave', duration: 6, delayStep: 0.6, easing: 'ease-in-out', amplitude: 0.8, jitter: 0.06 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'backdrop-radar',
    name: 'Radar',
    category: 'A',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'cross', rotation: 0, opacity: 1, dashOptions: { length: 0.6, thickness: 2, cap: 'round' } },
    size: { sizeMode: 'fixed', sizeConfig: { fixedSize: 0.6, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null } },
    // A full turn per cycle (delay step 1), so the beam has no seam
    field: { fieldType: 'radial-angle', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'glow', duration: 6, delayStep: 1, easing: 'linear', amplitude: 1, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'backdrop-scan',
    name: 'Scan',
    category: 'A',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'pixel', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: { sizeMode: 'fixed', sizeConfig: { fixedSize: 0.4, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null } },
    field: { fieldType: 'directional-col', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'glow', duration: 5.5, delayStep: 0.55, easing: 'ease-in-out', amplitude: 1, jitter: 0.05 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'backdrop-clouds',
    name: 'Clouds',
    category: 'A',
    grid: { rows: 56, cols: 56 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.06, maxSize: 0.7, sizeCurve: 'ease', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: {
      fieldType: 'turbulence-noise',
      origin: CENTER,
      modifiers: NO_MODS,
      noiseConfig: { ...NOISE_DEFAULTS, scale: 0.35, swirl: 0.5, complexity: 3, seed: 5 },
    },
    motion: { animationType: 'pulse', duration: 8, delayStep: 1, easing: 'ease-in-out', amplitude: 0.8, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'backdrop-lattice',
    name: 'Lattice',
    category: 'A',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'diamond', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: { sizeMode: 'fixed', sizeConfig: { fixedSize: 0.45, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null } },
    field: { fieldType: 'distance-manhattan', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 5, delayStep: 0.6, easing: 'ease-in-out', amplitude: 0.9, jitter: 0.02 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  // ── Type A: pre-generated pattern templates ───────────────────────────────

  {
    id: 'flow-field-dashes',
    name: 'Flow Field Dashes',
    category: 'A',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'dash', rotation: 45, opacity: 0.9, dashOptions: { length: 0.7, thickness: 3, cap: 'round' } },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.25, maxSize: 0.9, sizeCurve: 'ease', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'radial-angle', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'wave', duration: 2.5, delayStep: 0.1, easing: 'ease-in-out', amplitude: 0.8, jitter: 0.1 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'radial-dash-rings',
    name: 'Radial Dash Rings',
    category: 'A',
    grid: { rows: 50, cols: 50 },
    marks: { type: 'dash', rotation: 0, opacity: 0.9, dashOptions: { length: 0.65, thickness: 2, cap: 'round' } },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: {
      fieldType: 'distance-euclidean',
      origin: CENTER,
      modifiers: { ...NO_MODS, quantize: 5 },
    },
    motion: { animationType: 'ripple', duration: 2.5, delayStep: 0.03, easing: 'ease-in-out', amplitude: 0.9, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'noise-flow-dashes',
    name: 'Noise Flow Dashes',
    category: 'A',
    grid: { rows: 30, cols: 30 },
    marks: { type: 'dash', rotation: 0, opacity: 0.9, dashOptions: { length: 0.7, thickness: 3, cap: 'round' } },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.85, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: {
      fieldType: 'flow-noise',
      origin: CENTER,
      modifiers: NO_MODS,
      flowNoise: { scale: 3.0, octaves: 4, persistence: 0.5, lacunarity: 2.0, seed: 42 },
    },
    motion: { animationType: 'wave', duration: 3, delayStep: 0.05, easing: 'ease-in-out', amplitude: 0.8, jitter: 0.05 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'noise-halftone',
    name: 'Noise Halftone Grid',
    category: 'A',
    grid: { rows: 60, cols: 60 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.05, maxSize: 0.95, sizeCurve: 'power', sizePowerGamma: 1.5, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: {
      fieldType: 'distance-euclidean',
      origin: CENTER,
      modifiers: { ...NO_MODS, invert: true },
    },
    motion: { animationType: 'pulse', duration: 2, delayStep: 0.04, easing: 'ease-in-out', amplitude: 0.9, jitter: 0.1 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'stem-bars',
    name: 'Stem Bars',
    category: 'A',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'stem', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.8, minSize: 0.05, maxSize: 0.9, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'directional-col', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'sweep', duration: 2, delayStep: 0.08, easing: 'ease-in-out', amplitude: 0.8, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
  },

  {
    id: 'radial-burst',
    name: 'Radial Burst',
    category: 'A',
    grid: { rows: 20, cols: 20 },
    marks: { type: 'dash', rotation: 0, opacity: 1, dashOptions: { length: 0.7, thickness: 3, cap: 'round' } },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.2, maxSize: 0.85, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 1.8, delayStep: 0.06, easing: 'ease-in-out', amplitude: 0.9, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
    repeat: { mode: 'radial', count: 8, spacing: 20, offset: 0 },
    transform: {
      scale:     { source: 'constant', min: 1, max: 1 },
      rotation:  { source: 'angle', min: 0, max: 360 },
      length:    { source: 'constant', min: 1, max: 1 },
      thickness: { source: 'constant', min: 1, max: 1 },
      opacity:   { source: 'distance', min: 0.2, max: 1 },
      color:     { source: 'constant', min: 0, max: 0 },
      offsetX:   { source: 'constant', min: 0, max: 0 },
      offsetY:   { source: 'constant', min: 0, max: 0 },
    },
  },

  {
    id: 'row-echo',
    name: 'Row Echo',
    category: 'A',
    grid: { rows: 30, cols: 30 },
    marks: { type: 'pixel', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.8, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'directional-row', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'sweep', duration: 2, delayStep: 0.06, easing: 'ease-in-out', amplitude: 0.8, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
    repeat: { mode: 'row', count: 4, spacing: 14, offset: 0 },
    transform: {
      scale:     { source: 'index', min: 0.3, max: 1 },
      rotation:  { source: 'constant', min: 0, max: 0 },
      length:    { source: 'constant', min: 1, max: 1 },
      thickness: { source: 'constant', min: 1, max: 1 },
      opacity:   { source: 'index', min: 0.2, max: 1 },
      color:     { source: 'constant', min: 0, max: 0 },
      offsetX:   { source: 'constant', min: 0, max: 0 },
      offsetY:   { source: 'constant', min: 0, max: 0 },
    },
  },

  {
    id: 'grid-flow',
    name: 'Grid Flow',
    category: 'A',
    grid: { rows: 12, cols: 12 },
    marks: { type: 'arrow', rotation: 0, opacity: 1, dashOptions: { length: 0.7, thickness: 2, cap: 'round' } },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.75, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.75, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'directional-row', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'sweep', duration: 2, delayStep: 0.06, easing: 'ease-in-out', amplitude: 0.8, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
    network: {
      connections: (() => {
        const edges: string[] = [];
        const rows = 12, cols = 12;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const id = `r${r}c${c}`;
            if (c + 1 < cols) edges.push(`${id}:r${r}c${c + 1}`);
            if (r + 1 < rows) edges.push(`${id}:r${r + 1}c${c}`);
          }
        }
        return edges;
      })(),
      style: { color: '#ffffff', opacity: 0.2, thickness: 1, lineStyle: 'solid', arrow: true },
    },
  },

  {
    id: 'node-network',
    name: 'Node Network',
    category: 'A',
    grid: { rows: 10, cols: 10 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'field',
      sizeConfig: { fixedSize: 0.72, minSize: 0.15, maxSize: 0.85, sizeCurve: 'ease', sizePowerGamma: 2, coverageBaseSize: 0.72, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'glow', duration: 2, delayStep: 0.05, easing: 'ease-in-out', amplitude: 0.9, jitter: 0 },
    color: DEFAULT_COLOR,
    activateMask: 'all',
    network: {
      connections: [
        'r0c0:r2c2', 'r0c5:r2c3', 'r0c9:r2c7',
        'r2c2:r5c0', 'r2c3:r5c5', 'r2c7:r5c9',
        'r5c0:r7c2', 'r5c5:r7c3', 'r5c9:r7c7',
        'r7c2:r9c0', 'r7c3:r9c5', 'r7c7:r9c9',
        'r2c2:r2c3', 'r2c3:r2c7', 'r5c0:r5c5', 'r5c5:r5c9',
        'r7c2:r7c3', 'r7c3:r7c7',
      ],
      style: { color: '#ffffff', opacity: 0.35, thickness: 1, lineStyle: 'dashed', arrow: false },
    },
  },

  // ── Blob presets ──────────────────────────────────────────────────────────

  {
    id: 'blob-liquid',
    name: 'Liquid Cells',
    category: 'A',
    grid: { rows: 8, cols: 8 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.8, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'none', duration: 1.5, delayStep: 0.05, easing: 'ease-in-out', amplitude: 1, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#111111', mappingMode: 'solid', gradient: [{ position: 0, color: '#111111' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
    network: { connections: [], style: { color: '#ffffff', opacity: 1, thickness: 1, lineStyle: 'solid', arrow: false }, blob: { enabled: true, blobRadius: 0.7, blurAmount: 0.25, color: '#ffffff' } },
  },

  {
    id: 'blob-flow',
    name: 'Path Flow',
    category: 'A',
    grid: { rows: 6, cols: 6 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.8, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'directional-col', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'sweep', duration: 1.2, delayStep: 0.06, easing: 'ease-in-out', amplitude: 0.8, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#111111', mappingMode: 'solid', gradient: [{ position: 0, color: '#111111' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
    network: { connections: [], style: { color: '#ffffff', opacity: 1, thickness: 1, lineStyle: 'solid', arrow: false }, blob: { enabled: true, blobRadius: 1.0, blurAmount: 0.55, color: '#ffffff' } },
  },

  {
    id: 'blob-bridges',
    name: 'Dot Bridges',
    category: 'A',
    grid: { rows: 4, cols: 4 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.8, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 1.5, delayStep: 0.05, easing: 'ease-in-out', amplitude: 1, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#111111', mappingMode: 'solid', gradient: [{ position: 0, color: '#111111' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
    network: { connections: [], style: { color: '#ffffff', opacity: 1, thickness: 1, lineStyle: 'solid', arrow: false }, blob: { enabled: true, blobRadius: 0.9, blurAmount: 0.45, color: '#ffffff' } },
  },

  // ── Text templates ──────────────────────────────────────────────────────

  {
    id: 'text-bold-m',
    name: 'Bold M',
    category: 'A',
    grid: { rows: 20, cols: 20 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.7, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 1.2, delayStep: 0.03, easing: 'ease-in-out', amplitude: 0.7, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#000000', mappingMode: 'solid', gradient: [{ position: 0, color: '#000000' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'none',
    text: {
      mode: 'mask',
      mask: { text: 'M', font: 'Space Grotesk', weight: 900, fontSize: 160, alignment: 'center', fillMode: 'filled' },
    },
  },

  {
    id: 'text-motif-overlay',
    name: 'Motif Overlay',
    category: 'A',
    grid: { rows: 30, cols: 30 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.5, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 1.4, delayStep: 0.02, easing: 'ease-in-out', amplitude: 0.8, jitter: 0.1 },
    color: { primaryColor: '#ffffff', backgroundColor: '#000000', mappingMode: 'solid', gradient: [{ position: 0, color: '#000000' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
    text: {
      mode: 'overlay',
      overlay: { content: 'Motif', font: 'DM Mono', weight: 400, fontSize: 20, color: '#ffffff', opacity: 0.6, alignment: 'left', positionX: 0.04, positionY: 0.9, visible: true },
    },
  },

  // ── Merge-mode templates ────────────────────────────────────────────────

  {
    id: 'merge-dot-bridges',
    name: 'Dot Bridges',
    category: 'A',
    grid: { rows: 6, cols: 6 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.7, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'none', duration: 1.2, delayStep: 0.05, easing: 'ease-in-out', amplitude: 0.5, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#111111', mappingMode: 'solid', gradient: [{ position: 0, color: '#111111' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
    network: {
      // Pre-computed horizontal connections for 6×6 grid (r{row}c{col}:r{row}c{col+1})
      connections: (() => {
        const edges: string[] = [];
        for (let r = 0; r < 6; r++)
          for (let c = 0; c < 5; c++) edges.push(`r${r}c${c}:r${r}c${c + 1}`);
        return edges;
      })(),
      style: { color: '#ffffff', opacity: 0.3, thickness: 1, lineStyle: 'solid', arrow: false },
      mergeConfig: { enabled: true, blobRadius: 0.85, blurAmount: 0.28, color: '#ffffff' },
    },
  },

  {
    id: 'merge-square-net',
    name: 'Square Network',
    category: 'A',
    grid: { rows: 8, cols: 8 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.6, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'none', duration: 1.2, delayStep: 0.04, easing: 'ease-in-out', amplitude: 0.5, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#0a0a0a', mappingMode: 'solid', gradient: [{ position: 0, color: '#0a0a0a' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'none',
    network: {
      connections: [],
      style: { color: '#ffffff', opacity: 0.3, thickness: 1, lineStyle: 'solid', arrow: false },
      mergeConfig: { enabled: true, blobRadius: 0.7, blurAmount: 0.22, color: '#ffffff' },
    },
  },

  {
    id: 'merge-breathing',
    name: 'Breathing Lattice',
    category: 'A',
    grid: { rows: 8, cols: 8 },
    marks: { type: 'dot', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.65, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: { fieldType: 'distance-euclidean', origin: CENTER, modifiers: NO_MODS },
    motion: { animationType: 'pulse', duration: 1.5, delayStep: 0.03, easing: 'ease-in-out', amplitude: 0.6, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#111111', mappingMode: 'solid', gradient: [{ position: 0, color: '#111111' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
    network: {
      // Pre-computed horizontal + vertical connections for 8×8 grid
      connections: (() => {
        const edges: string[] = [];
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if (c < 7) edges.push(`r${r}c${c}:r${r}c${c + 1}`);
            if (r < 7) edges.push(`r${r}c${c}:r${r + 1}c${c}`);
          }
        }
        return edges;
      })(),
      style: { color: '#ffffff', opacity: 0.3, thickness: 1, lineStyle: 'solid', arrow: false },
      mergeConfig: { enabled: true, blobRadius: 0.75, blurAmount: 0.32, color: '#ffffff' },
    },
  },

  // ── Noise templates ───────────────────────────────────────────────────────


  {
    id: 'wave-stripes',
    name: 'Wave Stripes',
    category: 'A',
    grid: { rows: 30, cols: 30 },
    marks: { type: 'dash', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.75, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: {
      fieldType: 'wave-noise',
      origin: CENTER,
      modifiers: NO_MODS,
      noiseConfig: { ...NOISE_DEFAULTS, strength: 0.9, frequency: 6, direction: 45, scale: 0.6, seed: 0 } as NoiseConfig,
    },
    motion: { animationType: 'sweep', duration: 1.8, delayStep: 0.04, easing: 'ease-in-out', amplitude: 0.6, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#111111', mappingMode: 'solid', gradient: [{ position: 0, color: '#111111' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
  },

  {
    id: 'turbulence-flow',
    name: 'Turbulence Flow',
    category: 'A',
    grid: { rows: 40, cols: 40 },
    marks: { type: 'dash', rotation: 0, opacity: 1, dashOptions: DASH_OPT },
    size: {
      sizeMode: 'fixed',
      sizeConfig: { fixedSize: 0.7, minSize: 0.1, maxSize: 1.0, sizeCurve: 'linear', sizePowerGamma: 2, coverageBaseSize: 0.8, coverageGamma: 1, coverageThreshold: null },
    },
    field: {
      fieldType: 'turbulence-noise',
      origin: CENTER,
      modifiers: NO_MODS,
      noiseConfig: { ...NOISE_DEFAULTS, strength: 0.9, complexity: 3, swirl: 0.4, intensity: 0.5, scale: 0.5, seed: 12 } as NoiseConfig,
    },
    motion: { animationType: 'wave', duration: 2.0, delayStep: 0.05, easing: 'ease-in-out', amplitude: 0.5, jitter: 0 },
    color: { primaryColor: '#ffffff', backgroundColor: '#111111', mappingMode: 'solid', gradient: [{ position: 0, color: '#111111' }, { position: 1, color: '#ffffff' }] },
    activateMask: 'all',
  },

];

// ── Slice type and defaults ─────────────────────────────────────────────────

export interface TemplateSlice {
  activeTemplate: string | null;
  loadTemplate: (id: string) => void;
}

export const templateDefaults = {
  activeTemplate: null as string | null,
};

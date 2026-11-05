import type { StoreState } from './index';
import type { Preset } from './slices/preset';
import { computeRendererMode } from './slices/grid';
import { FLOW_NOISE_DEFAULTS, NOISE_DEFAULTS } from './slices/field';
import type { Attractor, FlowNoiseConfig, NoiseConfig } from './slices/field';
import { colorDefaults } from './slices/color';
import { geometryDefaults } from './slices/geometry';
import { repeatDefaults } from './slices/repeat';
import { transformDefaults } from './slices/transform';
import { networkDefaults, MERGE_DEFAULTS } from './slices/network';
import { textDefaults } from './slices/text';

/**
 * A design: everything about the artwork, without a preset's name or thumbnail.
 * Presets store one; projects store one and save it as you work.
 */
export type Design = Omit<Preset, 'id' | 'name' | 'category' | 'createdAt' | 'thumbnail'>;

/** The design in the editor right now. Pure: reads the state it's given. */
export function captureDesign(s: StoreState): Design {
  return {
    grid: { rows: s.rows, cols: s.cols, cellSize: s.cellSize, rowGap: s.rowGap, colGap: s.colGap },
    marks: {
      markType: s.markType,
      rotation: s.rotation,
      opacity: s.opacity,
      markOptions: s.markOptions,
      sizeMode: s.sizeMode,
      sizeConfig: s.sizeConfig,
      dashLengthMode: s.dashLengthMode,
      dashLengthConfig: s.dashLengthConfig,
      dashThicknessMode: s.dashThicknessMode,
      dashThicknessConfig: s.dashThicknessConfig,
    },
    field: {
      fieldType: s.fieldType,
      origin: s.origin,
      modifiers: s.modifiers,
      flowNoise: s.flowNoiseConfig,
      noiseConfig: s.noiseConfig,
      attractors: s.attractors,
    },
    motion: {
      animationType: s.animationType,
      duration: s.duration,
      delayStep: s.delayStep,
      easing: s.easing,
      amplitude: s.amplitude,
      jitter: s.jitter,
      isPlaying: s.isPlaying,
    },
    color: {
      primaryColor: s.primaryColor,
      backgroundColor: s.backgroundColor,
      mappingMode: s.mappingMode,
      gradient: s.gradient,
      paletteStops: s.paletteStops,
      glowEnabled: s.glowEnabled,
      glowStrength: s.glowStrength,
      blurAmount: s.blurAmount,
    },
    mask: { activeCells: Object.keys(s.activeCells).sort() },
    geometry: { geometryByType: s.geometryByType },
    repeat: s.repeatConfig,
    transform: s.transformConfig,
    cellColors: Object.keys(s.cellColors).length > 0 ? s.cellColors : undefined,
    network: (s.connections.length > 0 || s.blobConfig.enabled || s.mergeConfig.enabled)
      ? {
          connections: s.connections,
          style: s.connectionStyle,
          blob:  s.blobConfig.enabled  ? s.blobConfig  : undefined,
          merge: s.mergeConfig.enabled ? s.mergeConfig : undefined,
        }
      : undefined,
    text: (s.maskConfig.text.trim() || s.overlayConfig.content.trim())
      ? { mask: s.maskConfig, overlay: s.overlayConfig, mode: s.textMode }
      : undefined,
  };
}

/** Store fields that load a design, defaulting what older designs lack. Pure. */
export function designToState(design: Design): Partial<StoreState> {
  // Rebuild activeCells map from sorted array — indexed loop, no allocation
  const activeCells: Record<string, boolean> = {};
  for (let i = 0; i < design.mask.activeCells.length; i++) {
    activeCells[design.mask.activeCells[i] ?? ''] = true;
  }
  // FieldConfig from old presets may not have flowNoise/noiseConfig/attractors — safe cast
  const pf = design.field as { flowNoise?: FlowNoiseConfig; noiseConfig?: NoiseConfig; attractors?: Attractor[] };
  return {
    // Grid
    rows: design.grid.rows,
    cols: design.grid.cols,
    cellSize: design.grid.cellSize,
    rowGap: design.grid.rowGap ?? 0,
    colGap: design.grid.colGap ?? 0,
    rendererMode: computeRendererMode(design.grid.rows, design.grid.cols),
    activeCells,
    // Marks
    markType: design.marks.markType,
    rotation: design.marks.rotation,
    opacity: design.marks.opacity,
    markOptions: design.marks.markOptions,
    sizeMode: design.marks.sizeMode,
    sizeConfig: design.marks.sizeConfig,
    dashLengthMode: design.marks.dashLengthMode,
    dashLengthConfig: design.marks.dashLengthConfig,
    dashThicknessMode: design.marks.dashThicknessMode,
    dashThicknessConfig: design.marks.dashThicknessConfig,
    // Field
    fieldType: design.field.fieldType,
    origin: design.field.origin,
    modifiers: design.field.modifiers,
    flowNoiseConfig: pf.flowNoise ?? { ...FLOW_NOISE_DEFAULTS },
    noiseConfig: pf.noiseConfig ?? { ...NOISE_DEFAULTS },
    attractors: pf.attractors ?? [],
    setOriginMode: false,
    movingAttractorId: null,
    // Motion — full restore including isPlaying
    animationType: design.motion.animationType,
    duration: design.motion.duration,
    delayStep: design.motion.delayStep,
    easing: design.motion.easing,
    amplitude: design.motion.amplitude,
    jitter: design.motion.jitter,
    isPlaying: design.motion.isPlaying,
    // Color
    primaryColor: design.color.primaryColor,
    backgroundColor: design.color.backgroundColor,
    mappingMode: design.color.mappingMode,
    gradient: design.color.gradient,
    paletteStops: design.color.paletteStops ?? colorDefaults.paletteStops,
    glowEnabled: design.color.glowEnabled ?? colorDefaults.glowEnabled,
    glowStrength: design.color.glowStrength ?? colorDefaults.glowStrength,
    blurAmount: design.color.blurAmount ?? colorDefaults.blurAmount,
    // Mask
    maskedCells: {},
    // Geometry — backward compat: old presets without geometry field use defaults
    geometryByType: (design as { geometry?: { geometryByType?: typeof geometryDefaults } }).geometry?.geometryByType ?? { ...geometryDefaults },
    // Repeat/Transform — backward compat: old presets without these fields use defaults
    repeatConfig: design.repeat ?? { ...repeatDefaults.repeatConfig },
    transformConfig: design.transform ?? { ...transformDefaults.transformConfig },
    // Cell colors — backward compat: old presets have no overrides
    cellColors: design.cellColors ?? {},
    // Network — backward compat: old presets have no connections
    connections:     design.network?.connections ?? [],
    connectionStyle: design.network?.style       ?? { ...networkDefaults.connectionStyle },
    blobConfig:      design.network?.blob         ?? { ...networkDefaults.blobConfig },
    mergeConfig:     design.network?.merge        ?? { ...MERGE_DEFAULTS },
    // Text — backward compat: old presets have no text
    textMode:      design.text?.mode    ?? textDefaults.textMode,
    maskConfig:    design.text?.mask    ?? { ...textDefaults.maskConfig },
    overlayConfig: design.text?.overlay ?? { ...textDefaults.overlayConfig },
  };
}

/**
 * The store keys a design is made of: what captureDesign reads, minus play/pause (playing
 * isn't an edit). Autosave watches these. design.test.ts checks this list against
 * captureDesign itself, so the two can't drift apart.
 */
export const DESIGN_KEYS = [
  'rows', 'cols', 'cellSize', 'rowGap', 'colGap',
  'markType', 'rotation', 'opacity', 'markOptions', 'sizeMode', 'sizeConfig',
  'dashLengthMode', 'dashLengthConfig', 'dashThicknessMode', 'dashThicknessConfig',
  'fieldType', 'origin', 'modifiers', 'flowNoiseConfig', 'noiseConfig', 'attractors',
  'animationType', 'duration', 'delayStep', 'easing', 'amplitude', 'jitter',
  'primaryColor', 'backgroundColor', 'mappingMode', 'gradient', 'paletteStops',
  'glowEnabled', 'glowStrength', 'blurAmount',
  'activeCells', 'geometryByType', 'repeatConfig', 'transformConfig', 'cellColors',
  'connections', 'connectionStyle', 'blobConfig', 'mergeConfig',
  'maskConfig', 'overlayConfig', 'textMode',
] as const satisfies readonly (keyof StoreState)[];

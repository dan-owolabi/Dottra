import { useStore } from '../../store';
import { generateGrid } from '../../core/grid';
import { computeField, computeNoise } from '../../core/field';
import { computeDelays } from '../../core/motion';
import {
  compileFormula,
  evaluateFormulaIntoArray,
  computeGeometryArrays,
} from '../../core/formula';
import type { ExportConfig } from '../../renderers/export/ExportRenderer';
import type {
  AnimatedExportConfig,
  AnimatedFrameConfig,
  AnimExportFormat,
  AnimExportFps,
  AnimExportScale,
} from '../../renderers/export/AnimatedExportRenderer';
import { parseEdge } from '../../store/slices/network';

// Shared by the v1 and v2 export panels so both export the editor state identically.

export type BgMode = 'solid' | 'transparent';

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ── Merge group computation ───────────────────────────────────────────────────

function buildMergeGroups(connections: string[]): { mergeGroups: string[][]; mergedCellIds: Set<string> } {
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    if (!parent.has(id)) parent.set(id, id);
    if (parent.get(id) !== id) parent.set(id, find(parent.get(id)!));
    return parent.get(id)!;
  };
  const union = (a: string, b: string) => { parent.set(find(a), find(b)); };
  for (let i = 0; i < connections.length; i++) {
    const [a, b] = parseEdge(connections[i]!);
    union(a, b);
  }
  const groupMap = new Map<string, Set<string>>();
  for (let i = 0; i < connections.length; i++) {
    const [a, b] = parseEdge(connections[i]!);
    for (const id of [a, b]) {
      const root = find(id);
      if (!groupMap.has(root)) groupMap.set(root, new Set());
      groupMap.get(root)!.add(id);
    }
  }
  const mergeGroups = [...groupMap.values()].map((s) => [...s]);
  return { mergeGroups, mergedCellIds: new Set(mergeGroups.flat()) };
}

// ── Formula array computation ─────────────────────────────────────────────────

interface FormulaArrays {
  formulaScaleValues?:    Float32Array;
  formulaOpacityValues?:  Float32Array;
  formulaRotationValues?: Float32Array;
  formulaDelayValues?:    Float32Array;
}

function buildFormulaArrays(
  cells: ReturnType<typeof generateGrid>,
  s: ReturnType<typeof useStore.getState>,
  t: number,
): FormulaArrays {
  if (!s.formulaMode) return {};

  const { dValues, aValues } = computeGeometryArrays(cells, s.origin, s.rows, s.cols);
  const result: FormulaArrays = {};

  const scaleFn = compileFormula(s.scaleFormula);
  if (scaleFn) {
    result.formulaScaleValues = new Float32Array(cells.length);
    evaluateFormulaIntoArray(scaleFn, cells, dValues, aValues, s.rows, s.cols, t, result.formulaScaleValues, false);
  }

  const opacityFn = compileFormula(s.opacityFormula);
  if (opacityFn) {
    result.formulaOpacityValues = new Float32Array(cells.length);
    evaluateFormulaIntoArray(opacityFn, cells, dValues, aValues, s.rows, s.cols, t, result.formulaOpacityValues, false);
  }

  const rotationFn = compileFormula(s.rotationFormula);
  if (rotationFn) {
    result.formulaRotationValues = new Float32Array(cells.length);
    evaluateFormulaIntoArray(rotationFn, cells, dValues, aValues, s.rows, s.cols, t, result.formulaRotationValues, true);
  }

  const delayFn = compileFormula(s.delayFormula);
  if (delayFn) {
    result.formulaDelayValues = new Float32Array(cells.length);
    evaluateFormulaIntoArray(delayFn, cells, dValues, aValues, s.rows, s.cols, t, result.formulaDelayValues, false);
  }

  return result;
}

// ── Config builders ───────────────────────────────────────────────────────────

type EditorState = ReturnType<typeof useStore.getState>;

/** Snapshot of the current editor state for the static exporters (PNG, SVG, CSS, React). */
export function buildExportConfig(bgMode: BgMode): ExportConfig {
  return buildExportConfigFrom(useStore.getState(), bgMode);
}

/** ExportConfig for any editor state, e.g. a template that isn't loaded (thumbnails). */
export function buildExportConfigFrom(s: EditorState, bgMode: BgMode): ExportConfig {

  // Build cells (nx/ny for field; col/row for export coords)
  const cells = generateGrid(s.rows, s.cols, 1);

  const fieldValues = computeField(cells, {
    fieldType: s.fieldType,
    origin: s.origin,
    modifiers: s.modifiers,
    flowNoise: s.flowNoiseConfig,
    noiseConfig: s.noiseConfig,
    attractors: s.attractors,
  });

  const needsCellsById = s.connections.length > 0;
  const cellsById: Record<string, (typeof cells)[0]> = {};
  if (needsCellsById) for (const c of cells) cellsById[c.id] = c;

  return {
    cells,
    activeCells: s.activeCells,
    rows: s.rows,
    cols: s.cols,
    cellSize: s.cellSize,
    rowGap: s.rowGap,
    colGap: s.colGap,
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
    markGeometryConfig: s.geometryByType[s.markType]!,
    fieldValues,
    fieldType: s.fieldType,
    backgroundColor: s.backgroundColor,
    colorMode: s.mappingMode,
    primaryColor: s.primaryColor,
    gradient: s.gradient,
    paletteStops: s.paletteStops,
    backgroundMode: bgMode,
    ...buildFormulaArrays(cells, s, 0),
    repeatConfig: s.repeatConfig,
    transformConfig: s.transformConfig,
    noiseValues: computeNoise(cells),
    originX: s.origin.x,
    originY: s.origin.y,
    cellColors: s.cellColors,
    blobConfig: s.blobConfig,
    ...(needsCellsById ? { connections: s.connections, connectionStyle: s.connectionStyle, cellsById } : {}),
    ...(s.mergeConfig.enabled && needsCellsById ? (() => {
      const { mergeGroups, mergedCellIds } = buildMergeGroups(s.connections);
      return { mergeConfig: s.mergeConfig, mergeGroups, mergedCellIds };
    })() : {}),
    textOverlayConfig: (s.textMode === 'overlay' && s.overlayConfig.visible) ? s.overlayConfig : undefined,
  };
}

/** Per-cell animation delays for exporters that animate (CSS, React, video). */
export function computeExportDelays(cfg: ExportConfig, s: EditorState = useStore.getState()): Float32Array {
  const randomValues = new Float32Array(cfg.cells.length).map(() => Math.random());
  return computeDelays(cfg.fieldValues, randomValues, s.delayStep, s.jitter);
}

export interface AnimatedExportOptions {
  animFormat: AnimExportFormat;
  exportDuration: number;
  fps: AnimExportFps;
  exportScale: AnimExportScale;
}

/** Any editor state, ready to draw at any time t (video export, live previews). */
export function buildAnimatedConfigFrom(s: EditorState, bgMode: BgMode): AnimatedFrameConfig {
  const cfg = buildExportConfigFrom(s, bgMode);
  return {
    ...cfg,
    animationType: s.animationType,
    animDuration: s.duration,
    delayValues: computeExportDelays(cfg, s),
    easing: s.easing,
    amplitude: s.amplitude,
  };
}

/** Snapshot of the current editor state plus video settings for the animated exporters. */
export function buildAnimatedExportConfig(bgMode: BgMode, options: AnimatedExportOptions): AnimatedExportConfig {
  return { ...buildAnimatedConfigFrom(useStore.getState(), bgMode), ...options };
}

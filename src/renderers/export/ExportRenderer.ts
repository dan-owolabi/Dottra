// Offscreen PNG renderer for static export.
// Never touches the main canvas. Pure function — returns a new HTMLCanvasElement.
// Reuses drawMark, resolveSize, resolveMapping, resolveColor from core.

import type { Cell } from '../../core/grid';
import { drawMark, type MarkType, type DashOptions, type MarkGeometry } from '../../core/marks';
import {
  resolveSize,
  resolveMapping,
  type SizeMode,
  type SizeConfig,
  type DashMode,
  type DashMappingConfig,
} from '../../core/size';
import { resolveColor } from '../../core/color';
import type { ColorMappingMode, GradientStop } from '../../store/slices/color';
import type { FieldType } from '../../core/field';
import type { MarkGeometryConfig } from '../../store/slices/geometry';
import { computeRepeat, type RepeatConfig, type RepeatInstance } from '../../core/repeat';
import { computeTransform, type TransformConfig } from '../../core/transform';
import type { ConnectionStyle, BlobConfig, MergeConfig } from '../../store/slices/network';
import type { TextOverlayConfig } from '../../store/slices/text';
import { drawConnectionLines } from '../standard/CanvasRenderer';

export interface ExportConfig {
  // Grid
  cells: Cell[];
  activeCells: Record<string, boolean>;
  rows: number;
  cols: number;
  cellSize: number;
  rowGap: number;
  colGap: number;
  // Mark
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
  markGeometryConfig: MarkGeometryConfig;
  // Field
  fieldValues: Float32Array;
  fieldType: FieldType;
  // Color
  backgroundColor: string;
  colorMode: ColorMappingMode;
  primaryColor: string;
  gradient: GradientStop[];
  paletteStops: string[];
  // Export options
  backgroundMode: 'solid' | 'transparent';
  // Formula overrides (optional — only present when formulaMode is on)
  formulaScaleValues?:    Float32Array;
  formulaOpacityValues?:  Float32Array;
  formulaRotationValues?: Float32Array;
  formulaDelayValues?:    Float32Array;
  // Repeat + Transform (optional — defaults to no repeat when absent)
  repeatConfig?: RepeatConfig;
  transformConfig?: TransformConfig;
  noiseValues?: Float32Array;
  originX?: number;
  originY?: number;
  // Per-cell overrides (optional)
  cellColors?: Record<string, string>;
  // Network connections (optional)
  connections?: string[];
  connectionStyle?: ConnectionStyle;
  cellsById?: Record<string, Cell>;
  // Blob mode (optional)
  blobConfig?: BlobConfig;
  // Merge mode (optional)
  mergeConfig?:   MergeConfig;
  mergeGroups?:   string[][];
  mergedCellIds?: Set<string>;
  // Text overlay (optional)
  textOverlayConfig?: TextOverlayConfig;
}

// Module-level scratch — zero allocation per cell
const _scratchDash: DashOptions = { length: 0.6, thickness: 2, cap: 'round' };
const _scratchGeom: MarkGeometry = {
  base_scale: 1, width: 1, height: 1, length: 0.6,
  thickness: 2, aspect_ratio: 1, head_size: 1, tail_size: 0,
};
const MAX_REPEAT = 24;
const _instancePool: RepeatInstance[] = Array.from({ length: MAX_REPEAT }, () => ({
  x: 0, y: 0, rotation: 0, scale: 1, opacity: 1,
  color: '#ffffff', length: 0.6, thickness: 2, colorOffset: 0,
}));
const _noRepeat: RepeatConfig = { mode: 'none', count: 1, spacing: 0, offset: 0 };
const _noTransform: TransformConfig = {
  scale:     { source: 'constant', min: 1, max: 1 },
  rotation:  { source: 'constant', min: 0, max: 0 },
  length:    { source: 'constant', min: 1, max: 1 },
  thickness: { source: 'constant', min: 1, max: 1 },
  opacity:   { source: 'constant', min: 1, max: 1 },
  color:     { source: 'constant', min: 0, max: 0 },
  offsetX:   { source: 'constant', min: 0, max: 0 },
  offsetY:   { source: 'constant', min: 0, max: 0 },
};

/**
 * Render active cells to an offscreen canvas at the specified resolution.
 *
 * scale > 1 produces a higher-resolution canvas:
 *   widthPx=1500, scale=2 → 3000×3000px output
 *
 * ctx.scale(scale, scale) is applied before drawing so all downstream
 * coordinates are expressed in 1× space. Never touches the main canvas.
 */
export function renderToCanvas(
  cfg: ExportConfig,
  widthPx: number,
  heightPx: number,
  scale: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(widthPx * scale);
  canvas.height = Math.round(heightPx * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);

  if (cfg.backgroundMode === 'solid') {
    ctx.fillStyle = cfg.backgroundColor;
    ctx.fillRect(0, 0, widthPx, heightPx);
  }

  const srcCols = cfg.cols;
  const srcRows = cfg.rows;
  const sourceTotalW = srcCols * cfg.cellSize + Math.max(0, srcCols - 1) * cfg.colGap;
  const sourceTotalH = srcRows * cfg.cellSize + Math.max(0, srcRows - 1) * cfg.rowGap;
  const fitScale = Math.min(widthPx / sourceTotalW, heightPx / sourceTotalH);

  const exportCellSize = cfg.cellSize * fitScale;
  const exportColGap   = cfg.colGap   * fitScale;
  const exportRowGap   = cfg.rowGap   * fitScale;
  const strideX = exportCellSize + exportColGap;
  const strideY = exportCellSize + exportRowGap;
  const gridW = srcCols * strideX - exportColGap;
  const gridH = srcRows * strideY - exportRowGap;
  const offsetX = (widthPx - gridW) / 2;
  const offsetY = (heightPx - gridH) / 2;

  const inset = 1;
  const s = Math.max(1, exportCellSize - inset * 2);
  const g = cfg.markGeometryConfig;

  const isFlowNoise = cfg.fieldType === 'flow-noise';

  // Draw connection lines before marks
  if (cfg.connections && cfg.connections.length > 0 && cfg.connectionStyle && cfg.cellsById) {
    const pairs: Array<[Cell, Cell]> = [];
    for (let ei = 0; ei < cfg.connections.length; ei++) {
      const edge = cfg.connections[ei];
      if (!edge) continue;
      const colon = edge.indexOf(':');
      const idA = edge.slice(0, colon);
      const idB = edge.slice(colon + 1);
      const cellA = cfg.cellsById[idA];
      const cellB = cfg.cellsById[idB];
      if (!cellA || !cellB) continue;
      pairs.push([cellA, cellB]);
    }
    drawConnectionLines(ctx, pairs, offsetX, offsetY, exportCellSize, exportColGap, exportRowGap, cfg.connectionStyle);
  }

  for (let i = 0; i < cfg.cells.length; i++) {
    const cell = cfg.cells[i];
    if (!cell) continue;
    if (cfg.activeCells[cell.id] !== true) continue;
    // Skip cells that will be rendered by the merge layer
    if (cfg.mergeConfig?.enabled && cfg.mergedCellIds?.has(cell.id)) continue;

    const cellX = offsetX + cell.col * strideX + inset;
    const cellY = offsetY + cell.row * strideY + inset;

    const fieldVal = i < cfg.fieldValues.length ? (cfg.fieldValues[i] ?? 0) : 0;

    const base_scale = cfg.formulaScaleValues && i < cfg.formulaScaleValues.length
      ? Math.max(1, (cfg.formulaScaleValues[i] ?? 0) * exportCellSize)
      : Math.max(1, resolveSize(cfg.sizeMode, cfg.sizeConfig, fieldVal, 1.0) * exportCellSize);

    _scratchDash.cap       = cfg.markOptions.cap;
    _scratchGeom.base_scale  = base_scale;
    _scratchGeom.width       = g.width;
    _scratchGeom.height      = g.height;
    _scratchGeom.length      = resolveMapping(cfg.dashLengthMode, g.length, cfg.dashLengthConfig, fieldVal);
    _scratchGeom.thickness   = resolveMapping(cfg.dashThicknessMode, g.thickness, cfg.dashThicknessConfig, fieldVal);
    _scratchGeom.aspect_ratio = g.aspect_ratio;
    _scratchGeom.head_size   = g.head_size;
    _scratchGeom.tail_size   = g.tail_size;
    _scratchGeom.cap_mode    = g.cap_mode;

    const resolvedColor = resolveColor(
      cfg.colorMode,
      fieldVal,
      cfg.primaryColor,
      cfg.gradient,
      cfg.paletteStops,
    );
    const cellColor = cfg.cellColors?.[cell.id] ?? resolvedColor;

    const cellRotation = cfg.formulaRotationValues && i < cfg.formulaRotationValues.length
      ? (cfg.formulaRotationValues[i] ?? 0)
      : (isFlowNoise ? fieldVal * 360 : cfg.rotation);

    const drawOpacity = cfg.formulaOpacityValues && i < cfg.formulaOpacityValues.length
      ? (cfg.formulaOpacityValues[i] ?? cfg.opacity)
      : cfg.opacity;

    const repCfg = cfg.repeatConfig ?? _noRepeat;
    const trCfg  = cfg.transformConfig ?? _noTransform;
    const noiseVal = cfg.noiseValues && i < cfg.noiseValues.length ? cfg.noiseValues[i] : 0;
    const origX = cfg.originX ?? 0.5;
    const origY = cfg.originY ?? 0.5;

    const instCount = computeRepeat(
      cellX + s / 2, cellY + s / 2, repCfg, _instancePool,
      cellRotation, _scratchGeom.base_scale, drawOpacity, cellColor,
      _scratchGeom.length, _scratchGeom.thickness,
    );
    for (let j = 0; j < instCount; j++) {
      const inst = _instancePool[j]!;
      computeTransform(inst, j, instCount, cell.nx, cell.ny, fieldVal, noiseVal ?? 0, origX, origY, trCfg);
      _scratchGeom.base_scale = Math.max(1, inst.scale);
      _scratchGeom.length     = inst.length;
      _scratchGeom.thickness  = inst.thickness;
      let drawColor = inst.color;
      if (inst.colorOffset !== 0) {
        drawColor = resolveColor(cfg.colorMode, Math.max(0, Math.min(1, fieldVal + inst.colorOffset)), cfg.primaryColor, cfg.gradient, cfg.paletteStops);
      }
      drawMark(ctx, cfg.markType, inst.x, inst.y, _scratchGeom, inst.rotation, inst.opacity, _scratchDash, drawColor);
    }
  }

  // ── Blob layer (optional) ─────────────────────────────────────────────────
  if (cfg.blobConfig?.enabled) {
    const blob = cfg.blobConfig;
    const strideX = exportCellSize + exportColGap;
    const strideY = exportCellSize + exportRowGap;
    const blobLayer = document.createElement('canvas');
    blobLayer.width  = Math.round(widthPx * scale);
    blobLayer.height = Math.round(heightPx * scale);
    const blobCtx = blobLayer.getContext('2d')!;
    const screenRadius = Math.max(1, exportCellSize * scale * blob.blobRadius);
    const blurPx = Math.max(0.5, exportCellSize * scale * blob.blurAmount * 0.5);
    const TWO_PI = Math.PI * 2;

    blobCtx.fillStyle = blob.color;
    for (let i = 0; i < cfg.cells.length; i++) {
      const cell = cfg.cells[i];
      if (!cell || cfg.activeCells[cell.id] !== true) continue;
      const screenX = (offsetX + cell.col * strideX + exportCellSize / 2) * scale;
      const screenY = (offsetY + cell.row * strideY + exportCellSize / 2) * scale;
      blobCtx.beginPath();
      blobCtx.arc(screenX, screenY, screenRadius, 0, TWO_PI);
      blobCtx.fill();
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // identity — blobLayer is already at full canvas resolution
    ctx.filter = `blur(${blurPx.toFixed(2)}px) contrast(20)`;
    ctx.drawImage(blobLayer, 0, 0);
    ctx.restore();
  }

  // ── Merge layer (optional) — per-group metaball compositing ─────────────
  if (cfg.mergeConfig?.enabled && cfg.mergeGroups && cfg.mergeGroups.length > 0) {
    const merge = cfg.mergeConfig;
    const mStrideX = exportCellSize + exportColGap;
    const mStrideY = exportCellSize + exportRowGap;
    const mergeLayer = document.createElement('canvas');
    mergeLayer.width  = Math.round(widthPx * scale);
    mergeLayer.height = Math.round(heightPx * scale);
    const mergeCtx = mergeLayer.getContext('2d')!;
    const screenRadius = Math.max(1, exportCellSize * scale * merge.blobRadius);
    const blurPx = Math.max(0.5, exportCellSize * scale * merge.blurAmount * 0.5);
    const TWO_PI2 = Math.PI * 2;

    mergeCtx.fillStyle = merge.color;

    const cellsById = cfg.cellsById ?? {};
    for (const group of cfg.mergeGroups) {
      mergeCtx.clearRect(0, 0, mergeLayer.width, mergeLayer.height);
      for (let gi = 0; gi < group.length; gi++) {
        const cellId = group[gi]!;
        const cell = cellsById[cellId];
        if (!cell || cfg.activeCells[cellId] !== true) continue;
        const screenX = (offsetX + cell.col * mStrideX + exportCellSize / 2) * scale;
        const screenY = (offsetY + cell.row * mStrideY + exportCellSize / 2) * scale;
        mergeCtx.beginPath();
        mergeCtx.arc(screenX, screenY, screenRadius, 0, TWO_PI2);
        mergeCtx.fill();
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.filter = `blur(${blurPx.toFixed(2)}px) contrast(20)`;
      ctx.drawImage(mergeLayer, 0, 0);
      ctx.restore();
    }
    ctx.filter = 'none';
  }

  // ── Text overlay (optional) ───────────────────────────────────────────────
  if (cfg.textOverlayConfig?.visible && cfg.textOverlayConfig.content.trim()) {
    const ov = cfg.textOverlayConfig;
    const gridW = cfg.cols * exportCellSize + Math.max(0, cfg.cols - 1) * exportColGap;
    const gridH = cfg.rows * exportCellSize + Math.max(0, cfg.rows - 1) * exportRowGap;
    const tx = (offsetX + ov.positionX * gridW) * scale;
    const ty = (offsetY + ov.positionY * gridH) * scale;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // draw in physical canvas pixels
    ctx.font = `${ov.weight} ${ov.fontSize * scale}px ${ov.font}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = ov.alignment === 'center' ? 'center' : ov.alignment === 'right' ? 'right' : 'left';
    ctx.fillStyle = ov.color;
    ctx.globalAlpha = ov.opacity;
    ctx.fillText(ov.content, tx, ty);
    ctx.restore();
  }

  return canvas;
}

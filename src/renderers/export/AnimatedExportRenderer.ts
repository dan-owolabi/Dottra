// Offscreen animated frame renderer.
// Never touches the main canvas. Renders each frame to a shared OffscreenCanvas,
// then transfers to an HTMLCanvasElement for the encoder.
// prepareFrame + drawFrame are also used by the live previews on the projects page.
// Animation math mirrors CanvasRenderer exactly.

import { drawMark, type DashOptions, type MarkGeometry } from '../../core/marks';
import { resolveSize, resolveMapping } from '../../core/size';
import { applyEasing, type AnimationType, type EasingType } from '../../core/motion';
import { resolveColor } from '../../core/color';
import type { ExportConfig } from './ExportRenderer';
import { computeRepeat, type RepeatInstance } from '../../core/repeat';
import { computeTransform } from '../../core/transform';
import { drawConnectionLines } from '../standard/CanvasRenderer';
import type { Cell } from '../../core/grid';

export type AnimExportFormat = 'webm' | 'mp4' | 'gif';
export type AnimExportFps = 24 | 30 | 60;
export type AnimExportScale = 1 | 2;

/** A design plus the motion state needed to draw it at any time t */
export interface AnimatedFrameConfig extends ExportConfig {
  // Motion state (from store) — needed to reproduce per-frame animation
  animationType: AnimationType;
  animDuration: number;        // store's `duration` — seconds per animation cycle
  delayValues: Float32Array;
  easing: EasingType;
  amplitude: number;
}

export interface AnimatedExportConfig extends AnimatedFrameConfig {
  animFormat: AnimExportFormat;
  exportDuration: number;      // total clip length in seconds (from UI)
  fps: AnimExportFps;
  exportScale: AnimExportScale;
}

const TWO_PI = Math.PI * 2;

// Module-level scratch — zero allocation per cell, per frame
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

/** Everything about a frame that doesn't change with time: computed once, reused every frame. */
export interface PreparedFrame {
  cfg: AnimatedFrameConfig;
  widthPx: number;
  heightPx: number;
  /** Pixels per CSS pixel: the export scale, or devicePixelRatio for a preview */
  scale: number;
  outputW: number;
  outputH: number;
  exportCellSize: number;
  exportColGap: number;
  exportRowGap: number;
  strideX: number;
  strideY: number;
  gridW: number;
  gridH: number;
  offsetX: number;
  offsetY: number;
  inset: number;
  s: number;
  safeDuration: number;
  animate: boolean;
  isFlowNoise: boolean;
  /** Skip cells outside the frame (a cropped preview); never for export, which fits everything */
  cull: boolean;
  cullMargin: number;
  /** Connection line endpoints, resolved once */
  pairs: Array<[Cell, Cell]>;
  /** Cell index by id, for merge + sweep (only when merge is on) */
  cellIndexById: Map<string, number> | null;
  blobLayer: HTMLCanvasElement | null;
  blobCtx: CanvasRenderingContext2D | null;
  mergeLayer: HTMLCanvasElement | null;
  mergeCtx: CanvasRenderingContext2D | null;
}

/** How the grid sits in the frame */
export interface FrameFit {
  /** 'contain' shows the whole design (export); 'cover' fills the frame, cropped from the centre */
  mode: 'contain' | 'cover';
  /** Smallest cell in CSS px: a denser design shows as a centre crop at this size, not shrunk */
  minCell?: number;
  /** Round cell size, gaps and offsets to whole device pixels */
  snap?: boolean;
}

const CONTAIN: FrameFit = { mode: 'contain' };

/** Round a CSS length to whole device pixels */
const toDevicePx = (v: number, scale: number) => Math.round(v * scale) / scale;

/**
 * Fit the grid into widthPx × heightPx and allocate the layers a frame needs.
 * Shared by the animated exporter (contain, the default) and the live previews on the
 * projects page (cover, a minimum cell size, snapped to device pixels).
 */
export function prepareFrame(
  cfg: AnimatedFrameConfig,
  widthPx: number,
  heightPx: number,
  scale: number,
  fit: FrameFit = CONTAIN,
): PreparedFrame {
  const outputW = Math.round(widthPx * scale);
  const outputH = Math.round(heightPx * scale);

  // ── Fit + gap geometry (identical to ExportRenderer) ──────────────────────
  const srcCols = cfg.cols;
  const srcRows = cfg.rows;
  const sourceTotalW = srcCols * cfg.cellSize + Math.max(0, srcCols - 1) * cfg.colGap;
  const sourceTotalH = srcRows * cfg.cellSize + Math.max(0, srcRows - 1) * cfg.rowGap;
  let fitScale = fit.mode === 'cover'
    ? Math.max(widthPx / sourceTotalW, heightPx / sourceTotalH)
    : Math.min(widthPx / sourceTotalW, heightPx / sourceTotalH);
  if (fit.minCell && cfg.cellSize * fitScale < fit.minCell) fitScale = fit.minCell / cfg.cellSize;

  let exportCellSize = cfg.cellSize * fitScale;
  let exportColGap   = cfg.colGap   * fitScale;
  let exportRowGap   = cfg.rowGap   * fitScale;
  if (fit.snap) {
    exportCellSize = Math.max(1 / scale, toDevicePx(exportCellSize, scale));
    exportColGap   = toDevicePx(exportColGap, scale);
    exportRowGap   = toDevicePx(exportRowGap, scale);
    // Rounding can leave a cover a pixel or two short of the frame: grow cells a device
    // pixel at a time until it covers again, so no bars come back
    if (fit.mode === 'cover') {
      while (srcCols * (exportCellSize + exportColGap) - exportColGap < widthPx
        || srcRows * (exportCellSize + exportRowGap) - exportRowGap < heightPx) {
        exportCellSize += 1 / scale;
      }
    }
  }
  const strideX = exportCellSize + exportColGap;
  const strideY = exportCellSize + exportRowGap;
  const gridW   = srcCols * strideX - exportColGap;
  const gridH   = srcRows * strideY - exportRowGap;
  let offsetX = (widthPx - gridW) / 2;
  let offsetY = (heightPx - gridH) / 2;
  if (fit.snap) {
    offsetX = toDevicePx(offsetX, scale);
    offsetY = toDevicePx(offsetY, scale);
  }

  const inset = 1;
  const s = Math.max(1, exportCellSize - inset * 2);

  // Connection lines: resolve each edge's cells once, not every frame
  const pairs: Array<[Cell, Cell]> = [];
  if (cfg.connections && cfg.connections.length > 0 && cfg.connectionStyle && cfg.cellsById) {
    for (let ei = 0; ei < cfg.connections.length; ei++) {
      const edge = cfg.connections[ei];
      if (!edge) continue;
      const colon = edge.indexOf(':');
      const cellA = cfg.cellsById[edge.slice(0, colon)];
      const cellB = cfg.cellsById[edge.slice(colon + 1)];
      if (!cellA || !cellB) continue;
      pairs.push([cellA, cellB]);
    }
  }

  // Blob layer — allocated once, reused each frame
  let blobLayer: HTMLCanvasElement | null = null;
  let blobCtx: CanvasRenderingContext2D | null = null;
  if (cfg.blobConfig?.enabled) {
    blobLayer = document.createElement('canvas');
    blobLayer.width  = outputW;
    blobLayer.height = outputH;
    blobCtx = blobLayer.getContext('2d');
  }

  // Merge layer — allocated once, reused each frame
  let mergeLayer: HTMLCanvasElement | null = null;
  let mergeCtx: CanvasRenderingContext2D | null = null;
  let cellIndexById: Map<string, number> | null = null;
  if (cfg.mergeConfig?.enabled && cfg.mergeGroups && cfg.mergeGroups.length > 0) {
    mergeLayer = document.createElement('canvas');
    mergeLayer.width  = outputW;
    mergeLayer.height = outputH;
    mergeCtx = mergeLayer.getContext('2d');
    cellIndexById = new Map();
    for (let i = 0; i < cfg.cells.length; i++) {
      const id = cfg.cells[i]?.id;
      if (id !== undefined && !cellIndexById.has(id)) cellIndexById.set(id, i);
    }
  }

  return {
    cfg, widthPx, heightPx, scale, outputW, outputH,
    exportCellSize, exportColGap, exportRowGap, strideX, strideY, gridW, gridH, offsetX, offsetY,
    inset, s,
    safeDuration: cfg.animDuration > 0 ? cfg.animDuration : 1,
    animate: cfg.animationType !== 'none',
    isFlowNoise: cfg.fieldType === 'flow-noise',
    // A cover fit crops, so marks wholly outside the frame are skipped. Two strides of margin
    // keep repeats and transforms that reach past their cell. Contain (export) never culls.
    cull: fit.mode === 'cover',
    cullMargin: 2 * Math.max(strideX, strideY),
    pairs, cellIndexById, blobLayer, blobCtx, mergeLayer, mergeCtx,
  };
}

/**
 * Draw the design at t seconds into ctx (sized outputW × outputH). `rest` draws it without
 * motion, like a static export (a preview's still frame).
 * Animation math mirrors CanvasRenderer exactly. No allocation per cell.
 */
export function drawFrame(ctx: CanvasRenderingContext2D, p: PreparedFrame, t: number, rest = false): void {
  const { cfg, widthPx, heightPx, scale, outputW, outputH, exportCellSize, exportColGap, exportRowGap,
    strideX, strideY, gridW, gridH, offsetX, offsetY, inset, s, safeDuration, isFlowNoise, cull, cullMargin } = p;
  const animate = p.animate && !rest;
  const minX = -cullMargin, maxX = widthPx + cullMargin;
  const minY = -cullMargin, maxY = heightPx + cullMargin;

  // Clear frame
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (cfg.backgroundMode === 'solid') {
    ctx.fillStyle = cfg.backgroundColor;
    ctx.fillRect(0, 0, widthPx, heightPx);
  } else {
    ctx.clearRect(0, 0, widthPx, heightPx);
  }

  // Draw connection lines before marks
  if (p.pairs.length > 0 && cfg.connectionStyle) {
    drawConnectionLines(ctx, p.pairs, offsetX, offsetY, exportCellSize, exportColGap, exportRowGap, cfg.connectionStyle);
  }

  for (let i = 0; i < cfg.cells.length; i++) {
    const cell = cfg.cells[i];
    if (!cell) continue;
    if (cfg.activeCells[cell.id] !== true) continue;
    // Skip cells rendered by merge mode
    if (cfg.mergeConfig?.enabled && cfg.mergedCellIds?.has(cell.id)) continue;

    const cellX = offsetX + cell.col * strideX + inset;
    const cellY = offsetY + cell.row * strideY + inset;
    if (cull && (cellX + s < minX || cellX > maxX || cellY + s < minY || cellY > maxY)) continue;

    const fieldVal = i < cfg.fieldValues.length ? (cfg.fieldValues[i] ?? 0) : 0;

    const base_scale = cfg.formulaScaleValues && i < cfg.formulaScaleValues.length
      ? Math.max(1, (cfg.formulaScaleValues[i] ?? 0) * exportCellSize)
      : Math.max(1, resolveSize(cfg.sizeMode, cfg.sizeConfig, fieldVal, 1.0) * exportCellSize);

    const g = cfg.markGeometryConfig;
    _scratchGeom.base_scale  = base_scale;
    _scratchGeom.width       = g.width;
    _scratchGeom.height      = g.height;
    _scratchGeom.length      = resolveMapping(cfg.dashLengthMode, g.length, cfg.dashLengthConfig, fieldVal);
    _scratchGeom.thickness   = resolveMapping(cfg.dashThicknessMode, g.thickness, cfg.dashThicknessConfig, fieldVal);
    _scratchGeom.aspect_ratio = g.aspect_ratio;
    _scratchGeom.head_size   = g.head_size;
    _scratchGeom.tail_size   = g.tail_size;
    _scratchGeom.cap_mode    = g.cap_mode;
    _scratchDash.cap = cfg.markOptions.cap;

    const resolvedColor = resolveColor(
      cfg.colorMode, fieldVal, cfg.primaryColor, cfg.gradient, cfg.paletteStops,
    );
    const cellColor = cfg.cellColors?.[cell.id] ?? resolvedColor;

    const cellRotation = cfg.formulaRotationValues && i < cfg.formulaRotationValues.length
      ? (cfg.formulaRotationValues[i] ?? 0)
      : (isFlowNoise ? fieldVal * 360 : cfg.rotation);

    const baseOpacity = cfg.formulaOpacityValues && i < cfg.formulaOpacityValues.length
      ? (cfg.formulaOpacityValues[i] ?? cfg.opacity)
      : cfg.opacity;

    let drawOpacity = baseOpacity;

    if (animate) {
      const delay = cfg.formulaDelayValues && i < cfg.formulaDelayValues.length
        ? (cfg.formulaDelayValues[i] ?? 0)
        : (i < cfg.delayValues.length ? (cfg.delayValues[i] ?? 0) : 0);
      const rawPhase = (t / safeDuration) - delay;
      const phase = ((rawPhase % 1) + 1) % 1;
      const easedT = applyEasing(phase, cfg.easing);

      let scaleMult = 1;
      let opacityMult = 1;

      switch (cfg.animationType) {
        case 'pulse':
          scaleMult = 1 + cfg.amplitude * Math.sin(easedT * TWO_PI) * 0.5;
          break;
        case 'wave':
          scaleMult = 1 + cfg.amplitude * (easedT < 0.5 ? easedT * 2 - 0.5 : 1.5 - easedT * 2) * 0.5;
          break;
        case 'ripple':
          scaleMult = 1 + cfg.amplitude * Math.sin(easedT * TWO_PI * 2) * Math.exp(-3 * easedT) * 0.5;
          break;
        case 'sweep':
          scaleMult = easedT < 0.5 ? 1 + cfg.amplitude * 0.5 : 1 - cfg.amplitude * 0.4;
          break;
        case 'glow':
          scaleMult = 1;
          opacityMult = 0.15 + 0.85 * Math.sin(easedT * Math.PI);
          break;
        case 'spiral':
          scaleMult = 1 + cfg.amplitude * Math.sin(easedT * TWO_PI) * 0.5;
          break;
        default:
          break;
      }

      scaleMult = Math.max(0.05, Math.min(2.0, scaleMult));
      _scratchGeom.base_scale = Math.max(1, base_scale * scaleMult);
      drawOpacity = Math.max(0, Math.min(1, baseOpacity * opacityMult));
    }

    const repCfg = cfg.repeatConfig;
    const trCfg  = cfg.transformConfig;
    const noiseVal = cfg.noiseValues && i < cfg.noiseValues.length ? cfg.noiseValues[i] : 0;
    const origX = cfg.originX ?? 0.5;
    const origY = cfg.originY ?? 0.5;

    if (repCfg && trCfg) {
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
    } else {
      drawMark(
        ctx,
        cfg.markType,
        cellX + s / 2,
        cellY + s / 2,
        _scratchGeom,
        cellRotation,
        drawOpacity,
        _scratchDash,
        cellColor,
      );
    }
  }

  // Blob layer (optional) — same technique as ExportRenderer
  if (cfg.blobConfig?.enabled && p.blobLayer && p.blobCtx) {
    const blob = cfg.blobConfig;
    const blobCtx = p.blobCtx;
    const screenRadius = Math.max(1, exportCellSize * scale * blob.blobRadius);
    const blurPx = Math.max(0.5, exportCellSize * scale * blob.blurAmount * 0.5);
    blobCtx.clearRect(0, 0, outputW, outputH);
    blobCtx.fillStyle = blob.color;
    for (let i = 0; i < cfg.cells.length; i++) {
      const cell = cfg.cells[i];
      if (!cell || cfg.activeCells[cell.id] !== true) continue;
      const blobX = offsetX + cell.col * strideX + exportCellSize / 2;
      const blobY = offsetY + cell.row * strideY + exportCellSize / 2;
      if (cull && (blobX < minX || blobX > maxX || blobY < minY || blobY > maxY)) continue;
      const screenX = blobX * scale;
      const screenY = blobY * scale;
      blobCtx.beginPath();
      blobCtx.arc(screenX, screenY, screenRadius, 0, TWO_PI);
      blobCtx.fill();
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.filter = `blur(${blurPx.toFixed(2)}px) contrast(20)`;
    ctx.drawImage(p.blobLayer, 0, 0);
    ctx.restore();
  }

  // ── Merge layer per frame ───────────────────────────────────────────────
  if (cfg.mergeConfig?.enabled && cfg.mergeGroups && cfg.mergeGroups.length > 0 && p.mergeLayer && p.mergeCtx && cfg.cellsById) {
    const merge = cfg.mergeConfig;
    const mergeCtx = p.mergeCtx;
    const screenRadius = Math.max(1, exportCellSize * scale * merge.blobRadius);
    let effectiveBlur = exportCellSize * scale * merge.blurAmount * 0.5;
    if (animate && cfg.animationType === 'pulse') {
      const phase = applyEasing((t / safeDuration) % 1, cfg.easing);
      effectiveBlur *= 1 + cfg.amplitude * Math.sin(phase * TWO_PI) * 0.5;
    }
    const blurPx2 = Math.max(0.5, effectiveBlur);
    mergeCtx.fillStyle = merge.color;

    const groups: string[][] = cfg.mergeGroups;
    for (let gIdx = 0; gIdx < groups.length; gIdx++) {
      const group = groups[gIdx]!;
      mergeCtx.clearRect(0, 0, outputW, outputH);
      for (let gi = 0; gi < group.length; gi++) {
        const cellId = group[gi]!;
        const cell2 = cfg.cellsById[cellId];
        if (!cell2 || cfg.activeCells[cellId] !== true) continue;
        let cellOpacity = 1;
        if (animate && cfg.animationType === 'sweep') {
          const cellIdx = p.cellIndexById?.get(cellId) ?? -1;
          if (cellIdx >= 0) {
            const delay = cellIdx < cfg.delayValues.length ? (cfg.delayValues[cellIdx] ?? 0) : 0;
            const rawPhase = (t / safeDuration) - delay;
            cellOpacity = applyEasing(((rawPhase % 1) + 1) % 1, cfg.easing);
          }
        }
        mergeCtx.globalAlpha = cellOpacity;
        const screenX2 = (offsetX + cell2.col * strideX + exportCellSize / 2) * scale;
        const screenY2 = (offsetY + cell2.row * strideY + exportCellSize / 2) * scale;
        mergeCtx.beginPath();
        mergeCtx.arc(screenX2, screenY2, screenRadius, 0, TWO_PI);
        mergeCtx.fill();
      }
      mergeCtx.globalAlpha = 1;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.filter = `blur(${blurPx2.toFixed(2)}px) contrast(20)`;
      ctx.drawImage(p.mergeLayer, 0, 0);
      ctx.restore();
    }
    ctx.filter = 'none';
  }

  // ── Text overlay per frame ──────────────────────────────────────────────
  if (cfg.textOverlayConfig?.visible && cfg.textOverlayConfig.content.trim()) {
    const ov = cfg.textOverlayConfig;
    const tx = (offsetX + ov.positionX * gridW) * scale;
    const ty = (offsetY + ov.positionY * gridH) * scale;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = `${ov.weight} ${ov.fontSize * scale}px ${ov.font}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = ov.alignment === 'center' ? 'center' : ov.alignment === 'right' ? 'right' : 'left';
    ctx.fillStyle = ov.color;
    ctx.globalAlpha = ov.opacity;
    ctx.fillText(ov.content, tx, ty);
    ctx.restore();
  }
}

/**
 * Render all animation frames offscreen and return them as HTMLCanvasElement[].
 *
 * Yields to the event loop every 10 frames to keep the editor responsive.
 * Checks signal.aborted after each batch — throws AbortError if cancelled.
 *
 * onProgress receives values 0..0.6 (rendering phase).
 * The remaining 0.6..1.0 is reserved for the encoding phase.
 */
export async function renderFrames(
  cfg: AnimatedExportConfig,
  widthPx: number,
  heightPx: number,
  onProgress: (p: number) => void,
  signal: AbortSignal,
): Promise<HTMLCanvasElement[]> {
  const totalFrames = Math.ceil(cfg.exportDuration * cfg.fps);
  const prepared = prepareFrame(cfg, widthPx, heightPx, cfg.exportScale);
  const { outputW, outputH } = prepared;

  // One OffscreenCanvas reused for all frames (clear each frame, no new allocation)
  const offscreen = new OffscreenCanvas(outputW, outputH);
  const ctx = offscreen.getContext('2d') as OffscreenCanvasRenderingContext2D;
  if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');

  const frames: HTMLCanvasElement[] = [];

  for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
    if (signal.aborted) {
      const err = new Error('Export cancelled');
      err.name = 'AbortError';
      throw err;
    }

    // t = seconds into the clip for this frame
    drawFrame(ctx as unknown as CanvasRenderingContext2D, prepared, frameIndex / cfg.fps);

    // Transfer offscreen frame to HTMLCanvasElement for encoder
    const frameCanvas = document.createElement('canvas');
    frameCanvas.width  = outputW;
    frameCanvas.height = outputH;
    const frameCtx = frameCanvas.getContext('2d')!;
    // OffscreenCanvas must be drawn at identity scale
    frameCtx.drawImage(offscreen, 0, 0);
    frames.push(frameCanvas);

    // Yield every 10 frames — keeps editor interactive during export
    if ((frameIndex + 1) % 10 === 0) {
      await new Promise<void>((r) => setTimeout(r, 0));
      onProgress(((frameIndex + 1) / totalFrames) * 0.6);
    }
  }

  // Final progress update after last batch
  onProgress(0.6);
  return frames;
}

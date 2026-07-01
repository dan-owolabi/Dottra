// Offscreen animated frame renderer.
// Never touches the main canvas. Renders each frame to a shared OffscreenCanvas,
// then transfers to an HTMLCanvasElement for the encoder.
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

export interface AnimatedExportConfig extends ExportConfig {
  animFormat: AnimExportFormat;
  exportDuration: number;      // total clip length in seconds (from UI)
  fps: AnimExportFps;
  exportScale: AnimExportScale;
  // Motion state (from store) — needed to reproduce per-frame animation
  animationType: AnimationType;
  animDuration: number;        // store's `duration` — seconds per animation cycle
  delayValues: Float32Array;
  easing: EasingType;
  amplitude: number;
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
  const outputW = Math.round(widthPx * cfg.exportScale);
  const outputH = Math.round(heightPx * cfg.exportScale);

  // One OffscreenCanvas reused for all frames (clear each frame, no new allocation)
  const offscreen = new OffscreenCanvas(outputW, outputH);
  const ctx = offscreen.getContext('2d') as OffscreenCanvasRenderingContext2D;
  if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');

  // Apply scale so all downstream coordinates stay in 1× space
  ctx.scale(cfg.exportScale, cfg.exportScale);

  // ── Fit + gap geometry (identical to ExportRenderer) ──────────────────────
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
  const gridW   = srcCols * strideX - exportColGap;
  const gridH   = srcRows * strideY - exportRowGap;
  const offsetX = (widthPx - gridW) / 2;
  const offsetY = (heightPx - gridH) / 2;

  const inset = 1;
  const s = Math.max(1, exportCellSize - inset * 2);

  const safeDuration = cfg.animDuration > 0 ? cfg.animDuration : 1;
  const animate = cfg.animationType !== 'none';
  const isFlowNoise = cfg.fieldType === 'flow-noise';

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
  if (cfg.mergeConfig?.enabled && cfg.mergeGroups && cfg.mergeGroups.length > 0) {
    mergeLayer = document.createElement('canvas');
    mergeLayer.width  = outputW;
    mergeLayer.height = outputH;
    mergeCtx = mergeLayer.getContext('2d');
  }

  const frames: HTMLCanvasElement[] = [];

  for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
    if (signal.aborted) {
      const err = new Error('Export cancelled');
      err.name = 'AbortError';
      throw err;
    }

    // Clear frame
    ctx.setTransform(cfg.exportScale, 0, 0, cfg.exportScale, 0, 0);
    if (cfg.backgroundMode === 'solid') {
      ctx.fillStyle = cfg.backgroundColor;
      ctx.fillRect(0, 0, widthPx, heightPx);
    } else {
      ctx.clearRect(0, 0, widthPx, heightPx);
    }

    // t = seconds into the clip for this frame
    const t = frameIndex / cfg.fps;

    // Draw connection lines before marks
    if (cfg.connections && cfg.connections.length > 0 && cfg.connectionStyle && cfg.cellsById) {
      const pairs: Array<[Cell, Cell]> = [];
      for (let ei = 0; ei < cfg.connections.length; ei++) {
        const edge = cfg.connections[ei];
        if (!edge) continue;
        const colon = edge.indexOf(':');
        const cellA = cfg.cellsById[edge.slice(0, colon)];
        const cellB = cfg.cellsById[edge.slice(colon + 1)];
        if (!cellA || !cellB) continue;
        pairs.push([cellA, cellB]);
      }
      drawConnectionLines(
        ctx as unknown as CanvasRenderingContext2D,
        pairs, offsetX, offsetY, exportCellSize, exportColGap, exportRowGap, cfg.connectionStyle,
      );
    }

    for (let i = 0; i < cfg.cells.length; i++) {
      const cell = cfg.cells[i];
      if (!cell) continue;
      if (cfg.activeCells[cell.id] !== true) continue;
      // Skip cells rendered by merge mode
      if (cfg.mergeConfig?.enabled && cfg.mergedCellIds?.has(cell.id)) continue;

      const cellX = offsetX + cell.col * strideX + inset;
      const cellY = offsetY + cell.row * strideY + inset;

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
          drawMark(ctx as unknown as CanvasRenderingContext2D, cfg.markType, inst.x, inst.y, _scratchGeom, inst.rotation, inst.opacity, _scratchDash, drawColor);
        }
      } else {
        drawMark(
          ctx as unknown as CanvasRenderingContext2D,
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
    if (cfg.blobConfig?.enabled && blobLayer && blobCtx) {
      const blob = cfg.blobConfig;
      const screenRadius = Math.max(1, exportCellSize * cfg.exportScale * blob.blobRadius);
      const blurPx = Math.max(0.5, exportCellSize * cfg.exportScale * blob.blurAmount * 0.5);
      blobCtx.clearRect(0, 0, outputW, outputH);
      blobCtx.fillStyle = blob.color;
      for (let i = 0; i < cfg.cells.length; i++) {
        const cell = cfg.cells[i];
        if (!cell || cfg.activeCells[cell.id] !== true) continue;
        const screenX = (offsetX + cell.col * strideX + exportCellSize / 2) * cfg.exportScale;
        const screenY = (offsetY + cell.row * strideY + exportCellSize / 2) * cfg.exportScale;
        blobCtx.beginPath();
        blobCtx.arc(screenX, screenY, screenRadius, 0, TWO_PI);
        blobCtx.fill();
      }
      const mainCtx2d = ctx as unknown as CanvasRenderingContext2D;
      mainCtx2d.save();
      mainCtx2d.setTransform(1, 0, 0, 1, 0, 0);
      mainCtx2d.filter = `blur(${blurPx.toFixed(2)}px) contrast(20)`;
      mainCtx2d.drawImage(blobLayer, 0, 0);
      mainCtx2d.restore();
    }

    // ── Merge layer per frame ───────────────────────────────────────────────
    if (cfg.mergeConfig?.enabled && cfg.mergeGroups && cfg.mergeGroups.length > 0 && mergeLayer && mergeCtx && cfg.cellsById) {
      const merge = cfg.mergeConfig;
      const screenRadius = Math.max(1, exportCellSize * cfg.exportScale * merge.blobRadius);
      let effectiveBlur = exportCellSize * cfg.exportScale * merge.blurAmount * 0.5;
      if (cfg.animationType === 'pulse') {
        const phase = applyEasing((t / safeDuration) % 1, cfg.easing);
        effectiveBlur *= 1 + cfg.amplitude * Math.sin(phase * TWO_PI) * 0.5;
      }
      const blurPx2 = Math.max(0.5, effectiveBlur);
      const mainCtx2d2 = ctx as unknown as CanvasRenderingContext2D;
      mergeCtx.fillStyle = merge.color;

      for (const group of cfg.mergeGroups) {
        mergeCtx.clearRect(0, 0, outputW, outputH);
        for (let gi = 0; gi < group.length; gi++) {
          const cellId = group[gi]!;
          const cell2 = cfg.cellsById[cellId];
          if (!cell2 || cfg.activeCells[cellId] !== true) continue;
          let cellOpacity = 1;
          if (cfg.animationType === 'sweep') {
            const cellIdx = cfg.cells.findIndex((c) => c?.id === cellId);
            if (cellIdx >= 0) {
              const delay = cellIdx < cfg.delayValues.length ? (cfg.delayValues[cellIdx] ?? 0) : 0;
              const rawPhase = (t / safeDuration) - delay;
              cellOpacity = applyEasing(((rawPhase % 1) + 1) % 1, cfg.easing);
            }
          }
          mergeCtx.globalAlpha = cellOpacity;
          const screenX2 = (offsetX + cell2.col * strideX + exportCellSize / 2) * cfg.exportScale;
          const screenY2 = (offsetY + cell2.row * strideY + exportCellSize / 2) * cfg.exportScale;
          mergeCtx.beginPath();
          mergeCtx.arc(screenX2, screenY2, screenRadius, 0, TWO_PI);
          mergeCtx.fill();
        }
        mergeCtx.globalAlpha = 1;
        mainCtx2d2.save();
        mainCtx2d2.setTransform(1, 0, 0, 1, 0, 0);
        mainCtx2d2.filter = `blur(${blurPx2.toFixed(2)}px) contrast(20)`;
        mainCtx2d2.drawImage(mergeLayer, 0, 0);
        mainCtx2d2.restore();
      }
      mainCtx2d2.filter = 'none';
    }

    // ── Text overlay per frame ──────────────────────────────────────────────
    if (cfg.textOverlayConfig?.visible && cfg.textOverlayConfig.content.trim()) {
      const ov = cfg.textOverlayConfig;
      const tx = (offsetX + ov.positionX * gridW) * cfg.exportScale;
      const ty = (offsetY + ov.positionY * gridH) * cfg.exportScale;
      const mainCtx2d = ctx as unknown as CanvasRenderingContext2D;
      mainCtx2d.save();
      mainCtx2d.setTransform(1, 0, 0, 1, 0, 0);
      mainCtx2d.font = `${ov.weight} ${ov.fontSize * cfg.exportScale}px ${ov.font}`;
      mainCtx2d.textBaseline = 'top';
      mainCtx2d.textAlign = ov.alignment === 'center' ? 'center' : ov.alignment === 'right' ? 'right' : 'left';
      mainCtx2d.fillStyle = ov.color;
      mainCtx2d.globalAlpha = ov.opacity;
      mainCtx2d.fillText(ov.content, tx, ty);
      mainCtx2d.restore();
    }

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

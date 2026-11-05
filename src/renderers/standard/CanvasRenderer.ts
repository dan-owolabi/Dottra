import type { Cell } from '../../core/grid';
import { drawMark, type MarkType, type DashOptions, type MarkGeometry } from '../../core/marks';
import type { ConnectionStyle } from '../../store/slices/network';
import {
  resolveSize,
  resolveMapping,
  type SizeMode,
  type SizeConfig,
  type DashMode,
  type DashMappingConfig,
} from '../../core/size';
import { applyEasing, type AnimationType, type EasingType } from '../../core/motion';
import { resolveColor } from '../../core/color';
import type { ColorMappingMode, GradientStop } from '../../store/slices/color';
import type { FieldType } from '../../core/field';
import type { MarkGeometryConfig } from '../../store/slices/geometry';
import { computeRepeat, type RepeatConfig, type RepeatInstance } from '../../core/repeat';
import { computeTransform, type TransformConfig } from '../../core/transform';

export interface SelectionRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** How empty (inactive) cells are marked: v1 outlines them, v2 shows a small dot. */
export type EmptyCellStyle = 'outline' | 'dot';

// UI overlay colours — defined outside render, no allocation per call
const COLOR_INACTIVE_STROKE = 'rgba(255,255,255,0.12)';
const COLOR_INACTIVE_DOT = '#c4c4c4';
const COLOR_PENDING_STROKE = 'rgba(99,102,241,0.9)';
const COLOR_PENDING_FILL = 'rgba(99,102,241,0.15)';
const COLOR_SEL_RECT_STROKE = 'rgba(99,102,241,0.8)';
const COLOR_SEL_RECT_FILL = 'rgba(99,102,241,0.06)';

const TWO_PI = Math.PI * 2;

// Module-level scratch — reused every frame, zero allocation per cell
const _scratchDash: DashOptions = { length: 0.6, thickness: 2, cap: 'round' };
const _scratchGeom: MarkGeometry = {
  base_scale: 1, width: 1, height: 1, length: 0.6,
  thickness: 2, aspect_ratio: 1, head_size: 1, tail_size: 0,
};

// Pre-allocated instance pool for repeat system — zero allocation in rAF
const MAX_REPEAT = 24;
const _instancePool: RepeatInstance[] = Array.from({ length: MAX_REPEAT }, () => ({
  x: 0, y: 0, rotation: 0, scale: 1, opacity: 1,
  color: '#ffffff', length: 0.6, thickness: 2, colorOffset: 0,
}));

/**
 * Draw connection lines between paired cell centers.
 * Called inside viewport transform (before marks loop) — zero allocation.
 */
export function drawConnectionLines(
  ctx: CanvasRenderingContext2D,
  pairs: Array<[Cell, Cell]>,
  offsetX: number,
  offsetY: number,
  cellSize: number,
  colGap: number,
  rowGap: number,
  style: ConnectionStyle,
): void {
  if (pairs.length === 0) return;

  ctx.save();
  ctx.globalAlpha = style.opacity;
  ctx.strokeStyle = style.color;
  ctx.lineWidth   = style.thickness;
  ctx.lineCap     = 'round';
  if (style.lineStyle === 'dashed') {
    ctx.setLineDash([4, 4]);
  } else {
    ctx.setLineDash([]);
  }

  const strideX = cellSize + colGap;
  const strideY = cellSize + rowGap;
  const halfCell = cellSize / 2;

  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    if (!pair) continue;
    const [a, b] = pair;
    const ax = offsetX + a.col * strideX + halfCell;
    const ay = offsetY + a.row * strideY + halfCell;
    const bx = offsetX + b.col * strideX + halfCell;
    const by = offsetY + b.row * strideY + halfCell;

    ctx.beginPath();
    ctx.moveTo(ax, ay);

    if (style.arrow) {
      // Draw shaft up to ~85% then arrowhead
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 2) continue;
      const ux = dx / len;
      const uy = dy / len;
      const headLen = Math.min(10, len * 0.25);
      const shaftEnd = len - headLen;
      ctx.lineTo(ax + ux * shaftEnd, ay + uy * shaftEnd);
      ctx.stroke();
      // Arrowhead
      ctx.beginPath();
      const ex = ax + ux * len;
      const ey = ay + uy * len;
      const px = -uy * headLen * 0.4;
      const py =  ux * headLen * 0.4;
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - ux * headLen + px, ey - uy * headLen + py);
      ctx.lineTo(ex - ux * headLen - px, ey - uy * headLen - py);
      ctx.closePath();
      ctx.fillStyle = style.color;
      ctx.globalAlpha = style.opacity;
      ctx.fill();
    } else {
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }

  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * Pure render function — no side effects, no allocations per frame.
 * Called from the rAF loop in CanvasPanel.
 *
 * Render sequence:
 *  1. Identity transform → clear + fill background (full canvas, screen space)
 *  2. Viewport transform → draw all grid cells
 *  3. Identity transform → draw screen-space overlays (selection rect)
 */
export function renderStandard(
  ctx: CanvasRenderingContext2D,
  cells: Cell[],
  activeCells: Record<string, boolean>,
  pendingCells: Record<string, boolean>,
  cellSize: number,
  offsetX: number,
  offsetY: number,
  selectionRect: SelectionRect | null,
  // Precomputed per-cell field values (indexed same as cells[])
  fieldValues: Float32Array,
  // Mark type + global
  markType: MarkType,
  rotation: number,
  opacity: number,
  dashOptions: DashOptions,
  // Size
  sizeMode: SizeMode,
  sizeConfig: SizeConfig,
  // Dash mapping
  dashLengthMode: DashMode,
  dashLengthConfig: DashMappingConfig,
  dashThicknessMode: DashMode,
  dashThicknessConfig: DashMappingConfig,
  // Animation
  isPlaying: boolean,
  elapsed: number,
  duration: number,
  animationType: AnimationType,
  amplitude: number,
  easing: EasingType,
  delayValues: Float32Array,
  // Color
  backgroundColor: string,
  colorMode: ColorMappingMode,
  primaryColor: string,
  gradient: GradientStop[],
  paletteStops: string[],
  // Cell gap (visual spacing between cells)
  rowGap: number,
  colGap: number,
  // Field type (used to override rotation for flow-noise)
  fieldType: FieldType,
  // Viewport transform
  vpScale: number,
  vpOffsetX: number,
  vpOffsetY: number,
  // Formula overrides — null means use normal store-driven values
  formulaScaleValues: Float32Array | null,
  formulaOpacityValues: Float32Array | null,
  formulaRotationValues: Float32Array | null,
  formulaDelayValues: Float32Array | null,
  // Geometry for current mark type
  markGeometryConfig: MarkGeometryConfig,
  // Repeat + Transform
  repeatConfig: RepeatConfig,
  transformConfig: TransformConfig,
  noiseValues: Float32Array,
  originX: number,
  originY: number,
  // Per-cell overrides
  cellColors: Record<string, string>,
  lassoSelectedCells: Record<string, boolean>,
  // Connections
  connectionPairs: Array<[Cell, Cell]>,
  connectionStyle: ConnectionStyle,
  connectionAwareRotation: boolean,
  cellConnectionAngles: Record<string, number>,
  // When true, skip mark drawing (blob mode renders marks separately)
  skipMarks: boolean = false,
  // Skip specific cells by ID (merge mode renders connected cells separately)
  skipCellIds?: ReadonlySet<string>,
  // Viewport culling — when provided, cells outside the visible row/col range are skipped
  cullBounds?: { minRow: number; maxRow: number; minCol: number; maxCol: number },
  emptyCellStyle: EmptyCellStyle = 'outline',
  // Device pixels per CSS pixel — viewport and overlay coordinates are CSS pixels
  pixelRatio: number = 1,
): void {
  const { canvas } = ctx;

  // ── 1. Identity — clear full canvas in screen space ───────────────────────
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // ── 2. Viewport transform — draw grid ─────────────────────────────────────
  const pr = pixelRatio;
  ctx.setTransform(vpScale * pr, 0, 0, vpScale * pr, vpOffsetX * pr, vpOffsetY * pr);

  const inset = 1; // 1px visual separator between cells
  // Gap is space BETWEEN cells (adds to stride). Mark fills cell's own area unchanged.
  const s = Math.max(1, cellSize - inset * 2);
  const emptyDotRadius = Math.max(1, cellSize * 0.125);

  const animate = isPlaying && animationType !== 'none';
  const safeDuration = duration > 0 ? duration : 1;
  const isFlowNoise = fieldType === 'flow-noise';

  // Draw connection lines before marks so they appear behind
  drawConnectionLines(ctx, connectionPairs, offsetX, offsetY, cellSize, colGap, rowGap, connectionStyle);

  // Viewport culling: pre-compute row/col bounds to skip off-screen cells.
  // When cullBounds is provided, cells outside the range skip all draw calls.
  const useCull = cullBounds !== undefined;
  const cullMinRow = useCull ? cullBounds!.minRow : 0;
  const cullMaxRow = useCull ? cullBounds!.maxRow : Infinity;
  const cullMinCol = useCull ? cullBounds!.minCol : 0;
  const cullMaxCol = useCull ? cullBounds!.maxCol : Infinity;

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (!cell) continue;
    // Cull off-screen cells — skip expensive draw calls (but keep iteration O(n))
    if (useCull && (cell.row < cullMinRow || cell.row > cullMaxRow ||
                    cell.col < cullMinCol || cell.col > cullMaxCol)) continue;
    // Stride = cellSize + gap so each cell is pushed apart by the gap amount
    const cx = offsetX + cell.col * (cellSize + colGap) + inset;
    const cy = offsetY + cell.row * (cellSize + rowGap) + inset;
    const isActive = activeCells[cell.id] === true;
    const isPending = pendingCells[cell.id] === true;

    if (isPending) {
      ctx.fillStyle = COLOR_PENDING_FILL;
      ctx.fillRect(cx, cy, s, s);
      ctx.strokeStyle = COLOR_PENDING_STROKE;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, s - 1, s - 1);
    } else if (isActive && !skipMarks && !skipCellIds?.has(cell.id)) {
      // Resolve per-cell field value
      const fieldVal = i < fieldValues.length ? fieldValues[i] : 0;
      const coverageVal = 1.0;

      // base_scale: formula overrides resolveSize when provided
      const base_scale = formulaScaleValues && i < formulaScaleValues.length
        ? Math.max(1, formulaScaleValues[i] * cellSize)
        : Math.max(1, resolveSize(sizeMode, sizeConfig, fieldVal, coverageVal) * cellSize);

      // Fill scratch geometry from config + resolved values (zero allocation)
      _scratchGeom.base_scale  = base_scale;
      _scratchGeom.width       = markGeometryConfig.width;
      _scratchGeom.height      = markGeometryConfig.height;
      _scratchGeom.length      = resolveMapping(dashLengthMode, markGeometryConfig.length, dashLengthConfig, fieldVal);
      _scratchGeom.thickness   = resolveMapping(dashThicknessMode, markGeometryConfig.thickness, dashThicknessConfig, fieldVal);
      _scratchGeom.aspect_ratio = markGeometryConfig.aspect_ratio;
      _scratchGeom.head_size   = markGeometryConfig.head_size;
      _scratchGeom.tail_size   = markGeometryConfig.tail_size;
      _scratchGeom.cap_mode    = markGeometryConfig.cap_mode;

      // Populate scratch DashOptions (only cap is used by drawMark now)
      _scratchDash.cap = dashOptions.cap;

      // Resolve per-cell color — per-cell override takes priority
      const resolvedColor = resolveColor(colorMode, fieldVal, primaryColor, gradient, paletteStops);
      const cellColor = cellColors[cell.id] ?? resolvedColor;

      // Rotation: formula > connectionAware > flow-noise > global rotation
      const connAngle = connectionAwareRotation ? cellConnectionAngles[cell.id] : undefined;
      const cellRotation = formulaRotationValues && i < formulaRotationValues.length
        ? formulaRotationValues[i]
        : connAngle !== undefined
          ? connAngle
          : (isFlowNoise ? fieldVal * 360 : rotation);

      // Opacity base: formula overrides store value (animation multiplier still applies)
      const baseOpacity = formulaOpacityValues && i < formulaOpacityValues.length
        ? formulaOpacityValues[i]
        : opacity;

      let drawOpacity = baseOpacity;

      if (animate) {
        // Compute per-cell phase (0..1 within one cycle)
        const delay = formulaDelayValues && i < formulaDelayValues.length
          ? formulaDelayValues[i]
          : (i < delayValues.length ? delayValues[i] : 0);
        const rawPhase = (elapsed / safeDuration) - delay;
        const phase = ((rawPhase % 1) + 1) % 1;
        const t = applyEasing(phase, easing);

        // Compute scale and opacity multipliers — no allocation
        let scaleMult = 1;
        let opacityMult = 1;

        switch (animationType) {
          case 'pulse':
            scaleMult = 1 + amplitude * Math.sin(t * TWO_PI) * 0.5;
            break;
          case 'wave':
            scaleMult = 1 + amplitude * (t < 0.5 ? t * 2 - 0.5 : 1.5 - t * 2) * 0.5;
            break;
          case 'ripple':
            scaleMult = 1 + amplitude * Math.sin(t * TWO_PI * 2) * Math.exp(-3 * t) * 0.5;
            break;
          case 'sweep':
            scaleMult = t < 0.5 ? 1 + amplitude * 0.5 : 1 - amplitude * 0.4;
            break;
          case 'glow':
            scaleMult = 1;
            opacityMult = 0.15 + 0.85 * Math.sin(t * Math.PI);
            break;
          case 'spiral':
            scaleMult = 1 + amplitude * Math.sin(t * TWO_PI) * 0.5;
            break;
          default:
            break;
        }

        // Clamp scale to avoid mark disappearing entirely
        scaleMult = Math.max(0.05, Math.min(2.0, scaleMult));
        _scratchGeom.base_scale = Math.max(1, base_scale * scaleMult);
        drawOpacity = Math.max(0, Math.min(1, baseOpacity * opacityMult));
      }

      // ── Repeat + Transform loop ────────────────────────────────────────────
      const noiseVal = i < noiseValues.length ? noiseValues[i] : 0;
      const instCount = computeRepeat(
        cx + s / 2, cy + s / 2, repeatConfig, _instancePool,
        cellRotation, _scratchGeom.base_scale, drawOpacity, cellColor,
        _scratchGeom.length, _scratchGeom.thickness,
      );
      for (let j = 0; j < instCount; j++) {
        const inst = _instancePool[j]!;
        computeTransform(inst, j, instCount, cell.nx, cell.ny, fieldVal, noiseVal, originX, originY, transformConfig);
        _scratchGeom.base_scale = Math.max(1, inst.scale);
        _scratchGeom.length = inst.length;
        _scratchGeom.thickness = inst.thickness;
        let drawColor = inst.color;
        if (inst.colorOffset !== 0) {
          drawColor = resolveColor(colorMode, Math.max(0, Math.min(1, fieldVal + inst.colorOffset)), primaryColor, gradient, paletteStops);
        }
        drawMark(ctx, markType, inst.x, inst.y, _scratchGeom, inst.rotation, inst.opacity, _scratchDash, drawColor);
      }
    } else if (emptyCellStyle === 'dot') {
      ctx.fillStyle = COLOR_INACTIVE_DOT;
      ctx.beginPath();
      ctx.arc(cx + s / 2, cy + s / 2, emptyDotRadius, 0, TWO_PI);
      ctx.fill();
    } else {
      ctx.strokeStyle = COLOR_INACTIVE_STROKE;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, s - 1, s - 1);
    }

    // Lasso selection highlight — drawn over active and inactive cells
    if (lassoSelectedCells[cell.id] === true) {
      ctx.fillStyle = 'rgba(99,102,241,0.25)';
      ctx.fillRect(cx, cy, s, s);
    }
  }

  // ── 3. Screen space (CSS pixels) — draw overlays ──────────────────────────
  ctx.setTransform(pr, 0, 0, pr, 0, 0);

  if (selectionRect !== null) {
    const rx = Math.min(selectionRect.x1, selectionRect.x2);
    const ry = Math.min(selectionRect.y1, selectionRect.y2);
    const rw = Math.abs(selectionRect.x2 - selectionRect.x1);
    const rh = Math.abs(selectionRect.y2 - selectionRect.y1);

    ctx.fillStyle = COLOR_SEL_RECT_FILL;
    ctx.fillRect(rx, ry, rw, rh);

    ctx.strokeStyle = COLOR_SEL_RECT_STROKE;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
    ctx.setLineDash([]);
  }
}

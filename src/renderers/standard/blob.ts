// Metaball blob renderer using the blur+contrast CSS filter technique.
//
// How it works:
//   1. Draw solid filled circles for each active cell onto a separate blobCtx.
//   2. Composite the blobCtx onto the main canvas with:
//      ctx.filter = 'blur(Npx) contrast(20)'
//   3. The blur spreads each circle's edges; the high contrast snaps partial
//      alphas back to 0 or 1 — overlapping circles merge smoothly.
//
// All positions are in screen space (accounting for viewport zoom/pan).
// Zero JS object allocations inside this function.

import type { Cell } from '../../core/grid';

const TWO_PI = Math.PI * 2;

/**
 * Render a metaball blob layer onto mainCtx.
 *
 * @param mainCtx       Main canvas rendering context (receives the composited result)
 * @param blobCtx       Pre-allocated offscreen canvas context for circle drawing
 * @param cells         Full cell array (same order as activeCells keys)
 * @param activeCells   Which cells are active
 * @param vpScale       Viewport scale (zoom)
 * @param vpOffsetX     Viewport pan X
 * @param vpOffsetY     Viewport pan Y
 * @param offsetX       Grid centering offset X (world space)
 * @param offsetY       Grid centering offset Y (world space)
 * @param cellSize      Cell size in world units
 * @param colGap        Column gap in world units
 * @param rowGap        Row gap in world units
 * @param blobRadius    Circle radius as a multiple of cellSize
 * @param blurPx        Blur radius in screen pixels (pre-computed by caller)
 * @param color         Fill color for all blobs
 * @param cellOpacities Per-cell opacity multiplier (null = all 1.0, for Sweep animation)
 * @param glowPx        Optional glow radius for Glow animation (0 = no glow)
 */
export function renderBlobLayer(
  mainCtx: CanvasRenderingContext2D,
  blobCtx: CanvasRenderingContext2D,
  cells: Cell[],
  activeCells: Record<string, boolean>,
  vpScale: number,
  vpOffsetX: number,
  vpOffsetY: number,
  offsetX: number,
  offsetY: number,
  cellSize: number,
  colGap: number,
  rowGap: number,
  blobRadius: number,
  blurPx: number,
  color: string,
  cellOpacities: Float32Array | null,
  glowPx?: number,
): void {
  const strideX = cellSize + colGap;
  const strideY = cellSize + rowGap;
  const screenRadius = Math.max(1, cellSize * vpScale * blobRadius);
  const hasPerCellOpacity = cellOpacities !== null && cellOpacities.length > 0;
  const hasGlow = glowPx !== undefined && glowPx > 0;

  // Clear the blob layer
  blobCtx.clearRect(0, 0, blobCtx.canvas.width, blobCtx.canvas.height);

  // Draw all active-cell circles onto the blob layer
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (!cell || activeCells[cell.id] !== true) continue;

    const worldX = offsetX + cell.col * strideX + cellSize / 2;
    const worldY = offsetY + cell.row * strideY + cellSize / 2;
    const screenX = vpOffsetX + worldX * vpScale;
    const screenY = vpOffsetY + worldY * vpScale;

    const opacity = hasPerCellOpacity ? (cellOpacities[i] ?? 1) : 1;
    if (opacity <= 0) continue;

    blobCtx.globalAlpha = opacity;
    blobCtx.fillStyle   = color;
    blobCtx.beginPath();
    blobCtx.arc(screenX, screenY, screenRadius, 0, TWO_PI);
    blobCtx.fill();
  }

  // Reset globalAlpha before composite
  blobCtx.globalAlpha = 1;

  // Composite blob layer onto main canvas with blur+contrast filter
  const clampedBlur = Math.max(0.5, blurPx);
  let filterStr = `blur(${clampedBlur.toFixed(2)}px) contrast(20)`;
  if (hasGlow) {
    filterStr += ` drop-shadow(0 0 ${glowPx!.toFixed(2)}px ${color})`;
  }

  mainCtx.save();
  mainCtx.filter = filterStr;
  mainCtx.drawImage(blobCtx.canvas, 0, 0);
  mainCtx.restore();
}

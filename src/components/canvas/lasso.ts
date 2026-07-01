// Lasso hit detection — pure functions, no React, no DOM, no store.
// All coordinates must be in the same space (grid space recommended).

import type { Cell } from '../../core/grid';

export interface Point { x: number; y: number; }

/**
 * Ray-casting point-in-polygon test.
 * Returns true if (px, py) is inside the closed polygon defined by `poly`.
 */
export function pointInPolygon(px: number, py: number, poly: Point[]): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i]!.x;
    const yi = poly[i]!.y;
    const xj = poly[j]!.x;
    const yj = poly[j]!.y;
    if (((yi > py) !== (yj > py)) &&
        px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Compute which cells have their centre inside the lasso polygon.
 *
 * Both the polygon points and the cell centres must be in the same
 * coordinate space (pass lasso path in grid space, i.e. collected via
 * `toGrid()` in CanvasPanel).
 *
 * Uses a bounding-box pre-check for performance on large grids
 * (500×500 = 250k cells checked in ~5ms with the optimisation).
 *
 * @param cells       Full cell array from cellsRef
 * @param lassoPath   Closed polygon in grid space
 * @param offsetX     Grid canvas offsetX (pixels)
 * @param offsetY     Grid canvas offsetY (pixels)
 * @param cellSize    Cell size in pixels
 * @param colGap      Column gap in pixels
 * @param rowGap      Row gap in pixels
 * @returns           Map of cell.id → true for cells inside the path
 */
export function computeLassoSelection(
  cells: Cell[],
  lassoPath: Point[],
  offsetX: number,
  offsetY: number,
  cellSize: number,
  colGap: number,
  rowGap: number,
): Record<string, boolean> {
  if (lassoPath.length < 3) return {};

  const strideX = cellSize + colGap;
  const strideY = cellSize + rowGap;
  const inset = 1;
  const s = Math.max(1, cellSize - inset * 2);
  const halfS = s / 2;

  // Bounding box for fast rejection
  let bbMinX = Infinity;
  let bbMaxX = -Infinity;
  let bbMinY = Infinity;
  let bbMaxY = -Infinity;
  for (let k = 0; k < lassoPath.length; k++) {
    const p = lassoPath[k]!;
    if (p.x < bbMinX) bbMinX = p.x;
    if (p.x > bbMaxX) bbMaxX = p.x;
    if (p.y < bbMinY) bbMinY = p.y;
    if (p.y > bbMaxY) bbMaxY = p.y;
  }

  const result: Record<string, boolean> = {};
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]!;
    const cx = offsetX + cell.col * strideX + inset + halfS;
    const cy = offsetY + cell.row * strideY + inset + halfS;
    // Bounding-box rejection
    if (cx < bbMinX || cx > bbMaxX || cy < bbMinY || cy > bbMaxY) continue;
    if (pointInPolygon(cx, cy, lassoPath)) {
      result[cell.id] = true;
    }
  }
  return result;
}

// Grid model and cell generation

export const PERFORMANCE_THRESHOLD = 10_000;

export interface Cell {
  id: string;
  row: number;
  col: number;
  /** Pixel center relative to grid top-left origin */
  x: number;
  y: number;
  /** Normalised 0..1 position */
  nx: number;
  ny: number;
}

/** Canonical cell ID — single source of truth for the r${row}c${col} format */
export function cellId(row: number, col: number): string {
  return `r${row}c${col}`;
}

/**
 * Generate flat cell array in row-major order.
 * x/y are pixel centers relative to the grid's own origin (not the canvas).
 */
export function generateGrid(rows: number, cols: number, cellSize: number): Cell[] {
  const cells: Cell[] = [];
  const colsM1 = Math.max(1, cols - 1);
  const rowsM1 = Math.max(1, rows - 1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        id: cellId(r, c),
        row: r,
        col: c,
        x: c * cellSize + cellSize / 2,
        y: r * cellSize + cellSize / 2,
        nx: c / colsM1,
        ny: r / rowsM1,
      });
    }
  }
  return cells;
}

/**
 * Map canvas pixel coordinates to a cell ID.
 * Returns null if the point is outside the grid.
 */
export function getCellAt(
  px: number,
  py: number,
  offsetX: number,
  offsetY: number,
  cellSize: number,
  rows: number,
  cols: number,
  colGap = 0,
  rowGap = 0,
): string | null {
  const strideX = cellSize + colGap;
  const strideY = cellSize + rowGap;
  const col = Math.floor((px - offsetX) / strideX);
  const row = Math.floor((py - offsetY) / strideY);
  if (col < 0 || col >= cols || row < 0 || row >= rows) return null;
  return cellId(row, col);
}

/**
 * Collect all cell IDs that fall inside the selection rectangle.
 * rect coords are in canvas pixel space.
 */
export function getCellsInRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  offsetX: number,
  offsetY: number,
  cellSize: number,
  rows: number,
  cols: number,
  colGap = 0,
  rowGap = 0,
): string[] {
  const strideX = cellSize + colGap;
  const strideY = cellSize + rowGap;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);

  const colStart = Math.max(0, Math.floor((minX - offsetX) / strideX));
  const colEnd = Math.min(cols - 1, Math.floor((maxX - offsetX) / strideX));
  const rowStart = Math.max(0, Math.floor((minY - offsetY) / strideY));
  const rowEnd = Math.min(rows - 1, Math.floor((maxY - offsetY) / strideY));

  const ids: string[] = [];
  for (let r = rowStart; r <= rowEnd; r++) {
    for (let c = colStart; c <= colEnd; c++) {
      ids.push(cellId(r, c));
    }
  }
  return ids;
}

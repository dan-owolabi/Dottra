import type { Cell } from '../../core/grid';

export interface SelectionRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// Colours — defined outside render to avoid allocation per call
const COLOR_BG = '#0a0a0a';
const COLOR_INACTIVE_STROKE = 'rgba(255,255,255,0.12)';
const COLOR_ACTIVE_FILL = 'rgba(255,255,255,0.85)';
const COLOR_ACTIVE_STROKE = 'rgba(255,255,255,0.9)';
const COLOR_PENDING_STROKE = 'rgba(99,102,241,0.9)';
const COLOR_PENDING_FILL = 'rgba(99,102,241,0.15)';
const COLOR_SEL_RECT_STROKE = 'rgba(99,102,241,0.8)';
const COLOR_SEL_RECT_FILL = 'rgba(99,102,241,0.06)';

/**
 * Pure render function — no side effects, no allocations per frame.
 * Called from the rAF loop in CanvasPanel.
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
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Background
  ctx.fillStyle = COLOR_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const inset = 1; // 1px gap between cells
  const s = cellSize - inset * 2;

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    if (!cell) continue;
    const cx = offsetX + cell.col * cellSize + inset;
    const cy = offsetY + cell.row * cellSize + inset;
    const isActive = activeCells[cell.id] === true;
    const isPending = pendingCells[cell.id] === true;

    if (isPending) {
      ctx.fillStyle = COLOR_PENDING_FILL;
      ctx.fillRect(cx, cy, s, s);
      ctx.strokeStyle = COLOR_PENDING_STROKE;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, s - 1, s - 1);
    } else if (isActive) {
      ctx.fillStyle = COLOR_ACTIVE_FILL;
      ctx.fillRect(cx, cy, s, s);
      ctx.strokeStyle = COLOR_ACTIVE_STROKE;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, s - 1, s - 1);
    } else {
      ctx.strokeStyle = COLOR_INACTIVE_STROKE;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, s - 1, s - 1);
    }
  }

  // Selection rectangle overlay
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

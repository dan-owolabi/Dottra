// Pure text-rasterisation utility.
// No React, no DOM side-effects — uses an OffscreenCanvas (or HTMLCanvasElement
// fallback) to measure and draw text, then samples cell centres from getImageData.

import { cellId } from './grid';

/**
 * Rasterise `text` onto a virtual grid and return the IDs of cells whose
 * centres fall inside (or on the edge of) the glyph.
 *
 * Caller must ensure the font is loaded before calling this function.
 * For non-system fonts: `await document.fonts.load(weight + ' ' + fontSize + 'px ' + font)`
 */
export function rasteriseText(
  text:      string,
  font:      string,
  weight:    number | string,
  fontSize:  number,
  gridCols:  number,
  gridRows:  number,
  cellSize:  number,
  rowGap:    number,
  colGap:    number,
  alignment: 'left' | 'center' | 'right',
  fillMode:  'filled' | 'outline',
): string[] {
  if (!text.trim()) return [];

  const strideX = cellSize + colGap;
  const strideY = cellSize + rowGap;
  const canvasW = Math.max(1, Math.round(gridCols * strideX - colGap));
  const canvasH = Math.max(1, Math.round(gridRows * strideY - rowGap));

  // Use OffscreenCanvas when available (workers / modern browsers), fall back to DOM canvas.
  let canvas: HTMLCanvasElement | OffscreenCanvas;
  let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

  if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(canvasW, canvasH);
    ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
  } else {
    canvas = document.createElement('canvas');
    (canvas as HTMLCanvasElement).width  = canvasW;
    (canvas as HTMLCanvasElement).height = canvasH;
    ctx = (canvas as HTMLCanvasElement).getContext('2d') as CanvasRenderingContext2D;
  }

  if (!ctx) return [];

  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.fillStyle = '#ffffff';
  ctx.font = `${weight} ${fontSize}px ${font}`;
  ctx.textBaseline = 'middle';

  let textX: number;
  switch (alignment) {
    case 'left':   ctx.textAlign = 'left';   textX = 0;          break;
    case 'right':  ctx.textAlign = 'right';  textX = canvasW;    break;
    default:       ctx.textAlign = 'center'; textX = canvasW / 2; break;
  }

  ctx.fillText(text, textX, canvasH / 2);

  // Single getImageData call — no per-cell reads.
  const imageData = ctx.getImageData(0, 0, canvasW, canvasH);
  const data = imageData.data; // RGBA, row-major

  // Sample each cell centre.
  const filledSet = new Set<string>();

  for (let row = 0; row < gridRows; row++) {
    for (let col = 0; col < gridCols; col++) {
      // Centre of cell in canvas pixels.
      const px = Math.round(col * strideX + cellSize / 2);
      const py = Math.round(row * strideY + cellSize / 2);

      if (px < 0 || px >= canvasW || py < 0 || py >= canvasH) continue;

      const idx = (py * canvasW + px) * 4 + 3; // alpha channel
      if (data[idx]! > 128) {
        filledSet.add(cellId(row, col));
      }
    }
  }

  if (fillMode === 'filled') {
    return Array.from(filledSet);
  }

  // Outline mode: keep only cells that have at least one unfilled 4-neighbour.
  const result: string[] = [];
  for (let row = 0; row < gridRows; row++) {
    for (let col = 0; col < gridCols; col++) {
      const id = cellId(row, col);
      if (!filledSet.has(id)) continue;

      const hasEmptyNeighbour =
        !filledSet.has(cellId(row - 1, col)) ||
        !filledSet.has(cellId(row + 1, col)) ||
        !filledSet.has(cellId(row, col - 1)) ||
        !filledSet.has(cellId(row, col + 1));

      if (hasEmptyNeighbour) result.push(id);
    }
  }
  return result;
}

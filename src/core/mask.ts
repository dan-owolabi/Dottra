// Mask generation from text and images.
// Both functions rasterise to an offscreen canvas, sample a pixel per cell,
// and return the cell IDs whose center pixel passes the luminance threshold.

import { cellId } from './grid';

/** Luminance of an RGB triple (0–255 each), result in 0–255. */
function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Generate a list of cell IDs whose center pixel falls within rendered text.
 * Renders black text on a white background; cells where luminance < threshold
 * are considered "inside" the text shape.
 *
 * @param text       The string to render (multi-line supported via \n)
 * @param fontFamily CSS font-family string, e.g. "sans-serif"
 * @param rows       Grid row count
 * @param cols       Grid column count
 * @param cellSize   Pixel size of each cell
 * @param threshold  Luminance threshold 0–255; default 128
 */
export function generateTextMask(
  text: string,
  fontFamily: string,
  rows: number,
  cols: number,
  cellSize: number,
  threshold = 128,
): string[] {
  const w = cols * cellSize;
  const h = rows * cellSize;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Auto-size font to fit grid with padding
  const lines = text.split('\n').filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  const padX = cellSize;
  const padY = cellSize;
  const maxW = w - padX * 2;
  const maxH = h - padY * 2;

  // Start with a large size and binary-search downwards
  let fontSize = Math.min(w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let size = fontSize; size >= 4; size -= 2) {
    ctx.font = `bold ${size}px ${fontFamily}`;
    const lineH = size * 1.2;
    const totalH = lineH * lines.length;
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (maxLineW <= maxW && totalH <= maxH) {
      fontSize = size;
      break;
    }
  }

  // Draw text
  ctx.fillStyle = '#000000';
  ctx.font = `bold ${fontSize}px ${fontFamily}`;
  const lineH = fontSize * 1.2;
  const totalH = lineH * lines.length;
  const startY = h / 2 - totalH / 2 + lineH / 2;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], w / 2, startY + i * lineH);
  }

  return sampleCells(ctx, rows, cols, cellSize, threshold, false);
}

/**
 * Generate a list of cell IDs whose center pixel falls within an image.
 * For PNG: cells where alpha >= 128 AND luminance < threshold are "inside".
 * For JPEG (no alpha): cells where luminance < threshold are "inside".
 *
 * @param img       Loaded HTMLImageElement
 * @param rows      Grid row count
 * @param cols      Grid column count
 * @param cellSize  Pixel size of each cell
 * @param threshold Luminance threshold 0–255; default 128
 * @param invert    When true, activates cells OUTSIDE the shape
 */
export function generateImageMask(
  img: HTMLImageElement,
  rows: number,
  cols: number,
  cellSize: number,
  threshold = 128,
  invert = false,
): string[] {
  const w = cols * cellSize;
  const h = rows * cellSize;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // White background (matters for JPEGs and semi-transparent images)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Scale image to fit while preserving aspect ratio (contain)
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);

  return sampleCells(ctx, rows, cols, cellSize, threshold, invert);
}

/**
 * Sample the center pixel of each cell and return IDs that pass the threshold.
 * A pixel is "inside" if: alpha >= 128 AND luminance < threshold (or inverted).
 */
function sampleCells(
  ctx: CanvasRenderingContext2D,
  rows: number,
  cols: number,
  cellSize: number,
  threshold: number,
  invert: boolean,
): string[] {
  const w = cols * cellSize;
  const h = rows * cellSize;
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data; // RGBA, row-major

  const ids: string[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Center pixel of this cell
      const px = Math.floor(c * cellSize + cellSize / 2);
      const py = Math.floor(r * cellSize + cellSize / 2);
      const idx = (py * w + px) * 4;

      const alpha = data[idx + 3]!;
      const lum = luminance(data[idx]!, data[idx + 1]!, data[idx + 2]!);

      // Transparent pixels are never "inside"
      const inside = alpha >= 128 && lum < threshold;

      if (invert ? !inside : inside) {
        ids.push(cellId(r, c));
      }
    }
  }

  return ids;
}

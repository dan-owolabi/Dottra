import { describe, expect, it } from 'vitest';
import { prepareFrame, type AnimatedFrameConfig } from './AnimatedExportRenderer';

// Only what prepareFrame reads: grid geometry, plus no connections, blobs or merge
const design = (rows: number, cols: number, cellSize = 10, gap = 2) => ({
  rows, cols, cellSize, rowGap: gap, colGap: gap, cells: [],
  animDuration: 1, animationType: 'pulse', fieldType: 'distance-euclidean',
}) as unknown as AnimatedFrameConfig;

const PREVIEW = { mode: 'cover', minCell: 7, snap: true } as const;
const isWhole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;

describe('prepareFrame fit', () => {
  it('contains the whole design by default (export), touching two edges, never culling', () => {
    const p = prepareFrame(design(20, 20), 320, 180, 1);
    expect(p.gridW).toBeLessThanOrEqual(320 + 1e-9);
    expect(p.gridH).toBeCloseTo(180);
    expect(p.offsetX).toBeGreaterThan(0); // bars at the sides: the whole design shows
    expect(p.cull).toBe(false);
  });

  it('covers the tile in preview mode: no bars, cropped from the centre', () => {
    const p = prepareFrame(design(20, 20), 320, 180, 2, PREVIEW);
    expect(p.gridW).toBeGreaterThanOrEqual(320);
    expect(p.gridH).toBeGreaterThanOrEqual(180);
    expect(p.offsetX).toBeLessThanOrEqual(0);
    expect(p.offsetY).toBeLessThanOrEqual(0);
    expect(Math.abs(p.offsetX + p.gridW / 2 - 160)).toBeLessThan(1); // centred
    expect(p.cull).toBe(true);
  });

  it('never draws cells below the minimum size: a dense design shows as a centre crop', () => {
    const p = prepareFrame(design(200, 200), 240, 170, 2, PREVIEW);
    expect(p.exportCellSize).toBeGreaterThanOrEqual(7);
    expect(p.gridW).toBeGreaterThan(240 * 5);
    expect(Math.abs(p.offsetY + p.gridH / 2 - 85)).toBeLessThan(1);
  });

  it('snaps cells, gaps and offsets to whole device pixels', () => {
    const p = prepareFrame(design(33, 47, 9.3, 1.7), 251.5, 177.25, 2, PREVIEW);
    for (const v of [p.exportCellSize, p.exportColGap, p.exportRowGap, p.offsetX, p.offsetY]) {
      expect(isWhole(v * 2)).toBe(true);
    }
  });
});

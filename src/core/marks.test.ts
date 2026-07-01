import { describe, it, expect, vi } from 'vitest';
import {
  drawMark,
  markFamily,
  MARK_FAMILIES,
  type MarkType,
  type MarkGeometry,
  type DashOptions,
} from './marks';

// ── Mock canvas context ────────────────────────────────────────────────────

function makeMockCtx(): CanvasRenderingContext2D {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    setLineDash: vi.fn(),
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt' as CanvasLineCap,
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

// ── Fixtures ───────────────────────────────────────────────────────────────

const ALL_TYPES: MarkType[] = [
  'dot', 'ellipse', 'pixel',
  'dash', 'long-dash', 'bar', 'tapered-bar', 'arrow',
  'triangle', 'diamond', 'hexagon',
  'corner-pair', 'cross', 'stem',
];

const DEFAULT_GEOM: MarkGeometry = {
  base_scale:   20,
  width:        1,
  height:       1,
  length:       0.6,
  thickness:    2,
  aspect_ratio: 1,
  head_size:    0.3,
  tail_size:    0.05,
};

const DEFAULT_OPTS: DashOptions = { length: 0.6, thickness: 2, cap: 'round' };

// ── drawMark ───────────────────────────────────────────────────────────────

describe('drawMark', () => {
  it('draws all 14 mark types without throwing', () => {
    for (const type of ALL_TYPES) {
      const ctx = makeMockCtx();
      expect(() =>
        drawMark(ctx, type, 50, 50, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff'),
      ).not.toThrow();
    }
  });

  it('calls ctx.save() and ctx.restore() once per call for every mark', () => {
    for (const type of ALL_TYPES) {
      const ctx = makeMockCtx();
      drawMark(ctx, type, 0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
      expect(ctx.save).toHaveBeenCalledTimes(1);
      expect(ctx.restore).toHaveBeenCalledTimes(1);
    }
  });

  it('applies rotation via ctx.rotate', () => {
    const ctx = makeMockCtx();
    drawMark(ctx, 'dot', 0, 0, DEFAULT_GEOM, 90, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.rotate).toHaveBeenCalledWith((90 * Math.PI) / 180);
  });

  it('zero rotation still calls ctx.rotate(0)', () => {
    const ctx = makeMockCtx();
    drawMark(ctx, 'dot', 0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.rotate).toHaveBeenCalledWith(0);
  });

  it('sets globalAlpha = opacity', () => {
    const ctx = makeMockCtx();
    drawMark(ctx, 'dot', 0, 0, DEFAULT_GEOM, 0, 0.5, DEFAULT_OPTS, '#ffffff');
    expect(ctx.globalAlpha).toBe(0.5);
  });

  it('dot: calls ctx.arc with radius = base_scale / 2', () => {
    const ctx = makeMockCtx();
    const geom = { ...DEFAULT_GEOM, base_scale: 40 };
    drawMark(ctx, 'dot', 0, 0, geom, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.arc).toHaveBeenCalledWith(0, 0, 20, 0, expect.any(Number));
  });

  it('ellipse: calls ctx.ellipse with rx = width*bs/2, ry = height*bs/2', () => {
    const ctx = makeMockCtx();
    const geom = { ...DEFAULT_GEOM, base_scale: 40, width: 1, height: 0.5 };
    drawMark(ctx, 'ellipse', 0, 0, geom, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.ellipse).toHaveBeenCalledWith(0, 0, 20, 10, 0, 0, expect.any(Number));
  });

  it('dash and long-dash make the same number of moveTo/lineTo calls', () => {
    const ctxDash     = makeMockCtx();
    const ctxLongDash = makeMockCtx();
    drawMark(ctxDash,     'dash',      0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
    drawMark(ctxLongDash, 'long-dash', 0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect((ctxDash.moveTo as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      (ctxLongDash.moveTo as ReturnType<typeof vi.fn>).mock.calls.length,
    );
    expect((ctxDash.lineTo as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      (ctxLongDash.lineTo as ReturnType<typeof vi.fn>).mock.calls.length,
    );
  });

  it('bar: calls fillRect (filled, not stroked)', () => {
    const ctx = makeMockCtx();
    drawMark(ctx, 'bar', 0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.fillRect).toHaveBeenCalledTimes(1);
    expect(ctx.stroke).not.toHaveBeenCalled();
  });

  it('corner-pair: calls stroke (not fill)', () => {
    const ctx = makeMockCtx();
    drawMark(ctx, 'corner-pair', 0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.fill).not.toHaveBeenCalled();
  });

  it('cross: calls stroke (not fill)', () => {
    const ctx = makeMockCtx();
    drawMark(ctx, 'cross', 0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.fill).not.toHaveBeenCalled();
  });

  it('triangle, diamond, hexagon: calls fill (not stroke)', () => {
    for (const type of ['triangle', 'diamond', 'hexagon'] as MarkType[]) {
      const ctx = makeMockCtx();
      drawMark(ctx, type, 0, 0, DEFAULT_GEOM, 0, 1, DEFAULT_OPTS, '#ffffff');
      expect(ctx.fill).toHaveBeenCalled();
      expect(ctx.stroke).not.toHaveBeenCalled();
    }
  });

  it('stem: calls fillRect (not stroke), exactly 3 times when cap_mode=both', () => {
    const ctx = makeMockCtx();
    const geom = { ...DEFAULT_GEOM, cap_mode: 'both' as const };
    drawMark(ctx, 'stem', 0, 0, geom, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.fillRect).toHaveBeenCalledTimes(3);
    expect(ctx.stroke).not.toHaveBeenCalled();
  });

  it('stem: cap_mode=none draws only 1 rect (stem only)', () => {
    const ctx = makeMockCtx();
    const geom = { ...DEFAULT_GEOM, cap_mode: 'none' as const };
    drawMark(ctx, 'stem', 0, 0, geom, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.fillRect).toHaveBeenCalledTimes(1);
  });

  it('stem: cap_mode=top draws exactly 2 rects', () => {
    const ctx = makeMockCtx();
    const geom = { ...DEFAULT_GEOM, cap_mode: 'top' as const };
    drawMark(ctx, 'stem', 0, 0, geom, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.fillRect).toHaveBeenCalledTimes(2);
  });

  it('stem: cap_mode=bottom draws exactly 2 rects', () => {
    const ctx = makeMockCtx();
    const geom = { ...DEFAULT_GEOM, cap_mode: 'bottom' as const };
    drawMark(ctx, 'stem', 0, 0, geom, 0, 1, DEFAULT_OPTS, '#ffffff');
    expect(ctx.fillRect).toHaveBeenCalledTimes(2);
  });
});

// ── markFamily ─────────────────────────────────────────────────────────────

describe('markFamily', () => {
  it('returns correct family for all 14 mark types', () => {
    expect(markFamily('dot')).toBe('point');
    expect(markFamily('ellipse')).toBe('point');
    expect(markFamily('pixel')).toBe('point');
    expect(markFamily('dash')).toBe('line');
    expect(markFamily('long-dash')).toBe('line');
    expect(markFamily('bar')).toBe('line');
    expect(markFamily('tapered-bar')).toBe('line');
    expect(markFamily('arrow')).toBe('line');
    expect(markFamily('triangle')).toBe('polygon');
    expect(markFamily('diamond')).toBe('polygon');
    expect(markFamily('hexagon')).toBe('polygon');
    expect(markFamily('corner-pair')).toBe('composite');
    expect(markFamily('cross')).toBe('composite');
    expect(markFamily('stem')).toBe('composite');
  });
});

// ── MARK_FAMILIES ──────────────────────────────────────────────────────────

describe('MARK_FAMILIES', () => {
  it('covers all 14 mark types with no duplicates', () => {
    const all = Object.values(MARK_FAMILIES).flat();
    expect(all).toHaveLength(14);
    const unique = new Set(all);
    expect(unique.size).toBe(14);
    for (const type of ALL_TYPES) {
      expect(unique.has(type)).toBe(true);
    }
  });

  it('has exactly 4 families', () => {
    expect(Object.keys(MARK_FAMILIES)).toHaveLength(4);
  });
});

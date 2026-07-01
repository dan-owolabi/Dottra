import { describe, it, expect } from 'vitest';
import { applyEasing, computeDelays, type EasingType } from './motion';

const EASINGS: EasingType[] = ['linear', 'ease-in', 'ease-out', 'ease-in-out'];

// ── applyEasing ───────────────────────────────────────────────────────────────

describe('applyEasing', () => {
  it('linear: identity', () => {
    expect(applyEasing(0.5, 'linear')).toBeCloseTo(0.5);
    expect(applyEasing(0.25, 'linear')).toBeCloseTo(0.25);
  });

  it('ease-in: t=0 → 0, t=1 → 1', () => {
    expect(applyEasing(0, 'ease-in')).toBeCloseTo(0);
    expect(applyEasing(1, 'ease-in')).toBeCloseTo(1);
  });

  it('ease-in: accelerates (mid < 0.5)', () => {
    expect(applyEasing(0.5, 'ease-in')).toBeLessThan(0.5);
  });

  it('ease-out: t=0 → 0, t=1 → 1', () => {
    expect(applyEasing(0, 'ease-out')).toBeCloseTo(0);
    expect(applyEasing(1, 'ease-out')).toBeCloseTo(1);
  });

  it('ease-out: decelerates (mid > 0.5)', () => {
    expect(applyEasing(0.5, 'ease-out')).toBeGreaterThan(0.5);
  });

  it('ease-in-out: t=0 → 0, t=1 → 1', () => {
    expect(applyEasing(0, 'ease-in-out')).toBeCloseTo(0);
    expect(applyEasing(1, 'ease-in-out')).toBeCloseTo(1);
  });

  it('ease-in-out: symmetric at midpoint', () => {
    expect(applyEasing(0.5, 'ease-in-out')).toBeCloseTo(0.5);
  });

  it('ease-in-out: early half < 0.5, late half > 0.5', () => {
    expect(applyEasing(0.3, 'ease-in-out')).toBeLessThan(0.5);
    expect(applyEasing(0.7, 'ease-in-out')).toBeGreaterThan(0.5);
  });

  it('all easings: output in [0,1] for t in [0,1]', () => {
    const inputs = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
    for (const easing of EASINGS) {
      for (const t of inputs) {
        const out = applyEasing(t, easing);
        expect(out).toBeGreaterThanOrEqual(-0.0001);
        expect(out).toBeLessThanOrEqual(1.0001);
      }
    }
  });

  it('ease-in-out: quarter-points not equal to linear', () => {
    expect(applyEasing(0.25, 'ease-in-out')).not.toBeCloseTo(0.25, 1);
    expect(applyEasing(0.75, 'ease-in-out')).not.toBeCloseTo(0.75, 1);
  });
});

// ── computeDelays ─────────────────────────────────────────────────────────────

describe('computeDelays', () => {
  it('all zeros when delayStep=0 and jitter=0', () => {
    const field = new Float32Array([0.2, 0.5, 0.8]);
    const rand  = new Float32Array([0.1, 0.4, 0.7]);
    const out   = computeDelays(field, rand, 0, 0);
    expect(Array.from(out)).toEqual([0, 0, 0]);
  });

  it('mirrors fieldValues when delayStep=1 and jitter=0', () => {
    const field = new Float32Array([0.1, 0.5, 0.9]);
    const rand  = new Float32Array([0.3, 0.3, 0.3]);
    const out   = computeDelays(field, rand, 1, 0);
    expect(out[0]).toBeCloseTo(0.1);
    expect(out[1]).toBeCloseTo(0.5);
    expect(out[2]).toBeCloseTo(0.9);
  });

  it('mirrors randomValues when delayStep=0 and jitter=1', () => {
    const field = new Float32Array([0.9, 0.9, 0.9]);
    const rand  = new Float32Array([0.2, 0.6, 0.4]);
    const out   = computeDelays(field, rand, 0, 1);
    expect(out[0]).toBeCloseTo(0.2);
    expect(out[1]).toBeCloseTo(0.6);
    expect(out[2]).toBeCloseTo(0.4);
  });

  it('output length = min of both input lengths', () => {
    const field = new Float32Array(5);
    const rand  = new Float32Array(3);
    const out   = computeDelays(field, rand, 0.1, 0.1);
    expect(out.length).toBe(3);
  });

  it('mixed: spot-check value = field*delayStep + rand*jitter', () => {
    const field = new Float32Array([0.4, 0.8]);
    const rand  = new Float32Array([0.5, 0.2]);
    const out   = computeDelays(field, rand, 0.5, 0.3);
    // [0]: 0.4*0.5 + 0.5*0.3 = 0.2 + 0.15 = 0.35
    expect(out[0]).toBeCloseTo(0.35);
    // [1]: 0.8*0.5 + 0.2*0.3 = 0.4 + 0.06 = 0.46
    expect(out[1]).toBeCloseTo(0.46);
  });

  it('zero-length inputs → zero-length output', () => {
    const out = computeDelays(new Float32Array(0), new Float32Array(0), 1, 1);
    expect(out.length).toBe(0);
  });

  it('delayStep scales field contribution independently of jitter', () => {
    const field = new Float32Array([1.0]);
    const rand  = new Float32Array([0.0]);
    const a = computeDelays(field, rand, 0.1, 0);
    const b = computeDelays(field, rand, 0.5, 0);
    expect(b[0]).toBeGreaterThan(a[0]);
  });

  it('jitter scales random contribution independently of delayStep', () => {
    const field = new Float32Array([0.0]);
    const rand  = new Float32Array([1.0]);
    const a = computeDelays(field, rand, 0, 0.1);
    const b = computeDelays(field, rand, 0, 0.5);
    expect(b[0]).toBeGreaterThan(a[0]);
  });
});

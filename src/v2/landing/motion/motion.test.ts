import { describe, expect, it } from 'vitest';
import { damp, glide, glideMs, wheelPixels } from './smoothScroll';
import { groupLines } from './split';
import { waveDelays } from './reveal';

describe('smoothed scrolling', () => {
  it('reads wheel deltas in pixels, lines or pages', () => {
    expect(wheelPixels(100, 0, 800)).toBe(100);
    expect(wheelPixels(3, 1, 800)).toBe(48);
    expect(wheelPixels(1, 2, 800)).toBe(800);
  });

  it('eases the same distance in one long frame as in two short ones', () => {
    const once = damp(0, 100, 1 / 30);
    const twice = damp(damp(0, 100, 1 / 60), 100, 1 / 60);
    expect(once).toBeCloseTo(twice, 10);
  });

  it('closes about a tenth of the gap in a 60Hz frame, as Lenis does', () => {
    expect(damp(0, 100, 1 / 60)).toBeCloseTo(10, 0);
  });

  it('glides on an ease-in-out from start to end', () => {
    expect(glide(0)).toBe(0);
    expect(glide(0.5)).toBeCloseTo(0.5, 10);
    expect(glide(1)).toBe(1);
    expect(glide(0.25)).toBeLessThan(0.25);
    expect(glide(0.75)).toBeGreaterThan(0.75);
  });

  it('takes longer to glide further, between 600ms and 1.2s', () => {
    expect(glideMs(0)).toBe(600);
    expect(glideMs(-800)).toBe(800);
    expect(glideMs(10_000)).toBe(1200);
  });
});

describe('splitting a heading into lines', () => {
  it('starts a line where a word sits lower than the one before', () => {
    expect(groupLines(['Your', 'ideas,', 'shaped', 'into', 'motion.'], [0, 0, 0, 44, 44])).toEqual(['Your ideas, shaped', 'into motion.']);
  });

  it('keeps words a subpixel apart on one line', () => {
    expect(groupLines(['One', 'tool.'], [10, 10.4])).toEqual(['One tool.']);
  });

  it('keeps every word when one has no position yet', () => {
    expect(groupLines(['a', 'b', 'c'], [0, 0])).toEqual(['a b c']);
  });
});

describe('reveal waves', () => {
  it('plays each arrival after the ones before it in the page, by their stagger', () => {
    expect(waveDelays([80, 80, 80])).toEqual([0, 80, 160]);
    expect(waveDelays([40, 40, 80, 80])).toEqual([0, 40, 80, 160]);
    expect(waveDelays([])).toEqual([]);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { placePopover } from './placement';
import { hasSeenOnboarding, markOnboardingSeen } from './seen';

const VIEW = { width: 1280, height: 800 };

describe('placePopover', () => {
  it('goes on the preferred side when it fits, centred on the target', () => {
    // The left column: tall, at the window's left edge
    const p = placePopover({ left: 8, top: 60, width: 320, height: 732 }, 260, 140, VIEW, 'right');
    expect(p).toEqual({ side: 'right', left: 340, top: 60 + 366 - 70 });
  });

  it('flips to the opposite side when the preferred one has no room', () => {
    // A sidebar section at the right edge, preferring right
    const p = placePopover({ left: 932, top: 300, width: 340, height: 280 }, 260, 140, VIEW, 'right');
    expect(p.side).toBe('left');
    expect(p.left).toBe(932 - 12 - 260);
  });

  it('opens above a tab bar at the bottom of a phone, kept inside the screen', () => {
    const phone = { width: 375, height: 812 };
    const p = placePopover({ left: 8, top: 756, width: 60, height: 48 }, 260, 140, phone, 'above');
    expect(p).toEqual({ side: 'above', left: 8, top: 756 - 12 - 140 });
  });

  it('keeps the popover inside the viewport when clamped', () => {
    // Export at the top right, below it
    const p = placePopover({ left: 1034, top: 17, width: 223, height: 30 }, 260, 140, VIEW, 'below');
    expect(p.side).toBe('below');
    expect(p.left).toBe(1280 - 260 - 8);
    expect(p.top).toBe(17 + 30 + 12);
  });

  it('falls back to the preferred side when nothing fits', () => {
    const tiny = { width: 200, height: 200 };
    const p = placePopover({ left: 50, top: 50, width: 100, height: 100 }, 260, 140, tiny, 'right');
    expect(p.side).toBe('right');
    expect(p.left).toBe(8);
  });
});

describe('onboarding seen flag', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is per account and remembered', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    expect(hasSeenOnboarding('a')).toBe(false);
    markOnboardingSeen('a');
    expect(hasSeenOnboarding('a')).toBe(true);
    expect(hasSeenOnboarding('b')).toBe(false);
  });

  it('treats blocked storage as not seen, without throwing', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    expect(() => markOnboardingSeen('a')).not.toThrow();
    expect(hasSeenOnboarding('a')).toBe(false);
  });
});

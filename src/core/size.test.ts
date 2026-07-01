import { describe, it, expect } from 'vitest';
import {
  applyCurve,
  lerp,
  resolveSize,
  resolveMapping,
  type SizeConfig,
  type DashMappingConfig,
} from './size';

// ── applyCurve ──────────────────────────────────────────────────────────────

describe('applyCurve', () => {
  it('linear returns t unchanged', () => {
    expect(applyCurve(0, 'linear', 2)).toBe(0);
    expect(applyCurve(0.5, 'linear', 2)).toBe(0.5);
    expect(applyCurve(1, 'linear', 2)).toBe(1);
  });

  it('ease is symmetric around 0.5', () => {
    const mid = applyCurve(0.5, 'ease', 2);
    expect(mid).toBeCloseTo(0.5, 10);
  });

  it('ease at 0 and 1 returns 0 and 1', () => {
    expect(applyCurve(0, 'ease', 2)).toBe(0);
    expect(applyCurve(1, 'ease', 2)).toBe(1);
  });

  it('ease is S-shaped: value at 0.25 < 0.25 (slow start)', () => {
    expect(applyCurve(0.25, 'ease', 2)).toBeLessThan(0.25);
  });

  it('power gamma=1 equals linear', () => {
    expect(applyCurve(0.5, 'power', 1)).toBeCloseTo(0.5, 10);
    expect(applyCurve(0.3, 'power', 1)).toBeCloseTo(0.3, 10);
  });

  it('power gamma=2 at 0.5 equals 0.25', () => {
    expect(applyCurve(0.5, 'power', 2)).toBeCloseTo(0.25, 10);
  });

  it('power gamma=3 at 0.5 equals 0.125', () => {
    expect(applyCurve(0.5, 'power', 3)).toBeCloseTo(0.125, 10);
  });
});

// ── lerp ────────────────────────────────────────────────────────────────────

describe('lerp', () => {
  it('t=0 returns a', () => expect(lerp(10, 20, 0)).toBe(10));
  it('t=1 returns b', () => expect(lerp(10, 20, 1)).toBe(20));
  it('t=0.5 returns midpoint', () => expect(lerp(10, 20, 0.5)).toBeCloseTo(15));
  it('works with a > b', () => expect(lerp(20, 10, 0.5)).toBeCloseTo(15));
});

// ── resolveSize ─────────────────────────────────────────────────────────────

const baseConfig: SizeConfig = {
  fixedSize: 0.72,
  minSize: 0.1,
  maxSize: 1.0,
  sizeCurve: 'linear',
  sizePowerGamma: 2,
  coverageBaseSize: 0.72,
  coverageGamma: 1,
  coverageThreshold: null,
};

describe('resolveSize — fixed mode', () => {
  it('always returns fixedSize regardless of field/coverage values', () => {
    expect(resolveSize('fixed', baseConfig, 0, 0)).toBe(0.72);
    expect(resolveSize('fixed', baseConfig, 0.5, 0.5)).toBe(0.72);
    expect(resolveSize('fixed', baseConfig, 1, 1)).toBe(0.72);
  });
});

describe('resolveSize — field mode (linear)', () => {
  const cfg: SizeConfig = { ...baseConfig, sizeCurve: 'linear' };

  it('returns minSize at fieldValue=0', () => {
    expect(resolveSize('field', cfg, 0, 0)).toBeCloseTo(cfg.minSize);
  });

  it('returns maxSize at fieldValue=1', () => {
    expect(resolveSize('field', cfg, 1, 0)).toBeCloseTo(cfg.maxSize);
  });

  it('returns midpoint at fieldValue=0.5', () => {
    expect(resolveSize('field', cfg, 0.5, 0)).toBeCloseTo(lerp(cfg.minSize, cfg.maxSize, 0.5));
  });

  it('clamps fieldValue below 0 to minSize', () => {
    expect(resolveSize('field', cfg, -1, 0)).toBeCloseTo(cfg.minSize);
  });

  it('clamps fieldValue above 1 to maxSize', () => {
    expect(resolveSize('field', cfg, 2, 0)).toBeCloseTo(cfg.maxSize);
  });
});

describe('resolveSize — field mode (power)', () => {
  const cfg: SizeConfig = { ...baseConfig, sizeCurve: 'power', sizePowerGamma: 2 };

  it('gamma=2 at fieldValue=0.5: size is 25% of range from min', () => {
    const expected = lerp(cfg.minSize, cfg.maxSize, 0.25); // curve(0.5)^2 = 0.25
    expect(resolveSize('field', cfg, 0.5, 0)).toBeCloseTo(expected);
  });

  it('gamma=1 equals linear', () => {
    const cfgG1: SizeConfig = { ...cfg, sizePowerGamma: 1 };
    const linear: SizeConfig = { ...cfg, sizeCurve: 'linear' };
    expect(resolveSize('field', cfgG1, 0.7, 0)).toBeCloseTo(
      resolveSize('field', linear, 0.7, 0), 10,
    );
  });
});

describe('resolveSize — coverage mode', () => {
  it('returns coverageBaseSize at coverage=1.0 (gamma=1)', () => {
    const cfg: SizeConfig = { ...baseConfig, coverageGamma: 1 };
    expect(resolveSize('coverage', cfg, 0, 1.0)).toBeCloseTo(cfg.coverageBaseSize);
  });

  it('returns smaller size at coverage=0.5 (gamma=1)', () => {
    const cfg: SizeConfig = { ...baseConfig, coverageGamma: 1 };
    expect(resolveSize('coverage', cfg, 0, 0.5)).toBeCloseTo(cfg.coverageBaseSize * 0.5);
  });

  it('returns 0 at coverage=0', () => {
    expect(resolveSize('coverage', baseConfig, 0, 0)).toBe(0);
  });

  it('gamma=2 curves correctly', () => {
    const cfg: SizeConfig = { ...baseConfig, coverageGamma: 2 };
    expect(resolveSize('coverage', cfg, 0, 0.5)).toBeCloseTo(cfg.coverageBaseSize * 0.25);
  });
});

describe('resolveSize — coverage threshold', () => {
  const cfg: SizeConfig = { ...baseConfig, coverageThreshold: 0.3 };

  it('returns 0 when coverageValue < threshold', () => {
    expect(resolveSize('coverage', cfg, 0, 0.1)).toBe(0);
    expect(resolveSize('coverage', cfg, 0, 0.29)).toBe(0);
  });

  it('returns normal size at threshold', () => {
    expect(resolveSize('coverage', cfg, 0, 0.3)).toBeGreaterThan(0);
  });

  it('returns normal size above threshold', () => {
    expect(resolveSize('coverage', cfg, 0, 1.0)).toBeCloseTo(cfg.coverageBaseSize);
  });
});

// ── resolveMapping ───────────────────────────────────────────────────────────

const dashCfg: DashMappingConfig = {
  minVal: 0.1,
  maxVal: 1.0,
  curve: 'linear',
  gamma: 2,
};

describe('resolveMapping — fixed mode', () => {
  it('returns fixedValue ignoring config and fieldValue', () => {
    expect(resolveMapping('fixed', 0.6, dashCfg, 0)).toBe(0.6);
    expect(resolveMapping('fixed', 0.6, dashCfg, 1)).toBe(0.6);
    expect(resolveMapping('fixed', 2.5, dashCfg, 0.5)).toBe(2.5);
  });
});

describe('resolveMapping — field mode', () => {
  it('maps fieldValue=0 to minVal', () => {
    expect(resolveMapping('field', 0, dashCfg, 0)).toBeCloseTo(dashCfg.minVal);
  });

  it('maps fieldValue=1 to maxVal', () => {
    expect(resolveMapping('field', 0, dashCfg, 1)).toBeCloseTo(dashCfg.maxVal);
  });

  it('maps fieldValue=0.5 to midpoint (linear)', () => {
    expect(resolveMapping('field', 0, dashCfg, 0.5)).toBeCloseTo(
      lerp(dashCfg.minVal, dashCfg.maxVal, 0.5),
    );
  });

  it('power curve gamma=2 at 0.5 = 25% of range from min', () => {
    const cfg: DashMappingConfig = { ...dashCfg, curve: 'power', gamma: 2 };
    expect(resolveMapping('field', 0, cfg, 0.5)).toBeCloseTo(
      lerp(dashCfg.minVal, dashCfg.maxVal, 0.25),
    );
  });
});

import { describe, it, expect } from 'vitest';
import { computeField, type FieldConfig, type FieldType, NOISE_DEFAULTS } from './field';
import type { Cell } from './grid';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeGrid(rows: number, cols: number): Cell[] {
  const cells: Cell[] = [];
  const colsM1 = Math.max(1, cols - 1);
  const rowsM1 = Math.max(1, rows - 1);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        id: `r${r}c${c}`,
        row: r, col: c,
        x: c + 0.5, y: r + 0.5,
        nx: c / colsM1,
        ny: r / rowsM1,
      });
    }
  }
  return cells;
}

const CENTER: FieldConfig['origin'] = { x: 0.5, y: 0.5 };
const NO_MODS: FieldConfig['modifiers'] = {
  invert: false, clampEnabled: false, clampMin: 0, clampMax: 1, quantize: 0,
};

function cfg(type: FieldType, overrides: Partial<FieldConfig> = {}): FieldConfig {
  return { fieldType: type, origin: CENTER, modifiers: NO_MODS, ...overrides };
}

function allInRange(arr: Float32Array): boolean {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] < -1e-9 || arr[i] > 1 + 1e-9) return false;
  }
  return true;
}

// ── All field types: values strictly in [0, 1] ────────────────────────────

const ALL_TYPES: FieldType[] = [
  'distance-euclidean', 'distance-manhattan', 'distance-chebyshev',
  'directional-row', 'directional-col', 'directional-diagonal',
  'radial-distance', 'radial-angle', 'radial-tangent',
];

describe('computeField — all types in [0, 1]', () => {
  const cells = makeGrid(10, 10);
  for (const type of ALL_TYPES) {
    it(`${type}`, () => {
      const out = computeField(cells, cfg(type));
      expect(allInRange(out)).toBe(true);
      expect(out.length).toBe(cells.length);
    });
  }
});

// ── Distance fields ────────────────────────────────────────────────────────

describe('distance-euclidean', () => {
  it('center cell ≈ min value (≈ 0) with center origin', () => {
    const cells = makeGrid(11, 11); // odd so center cell exists
    const out = computeField(cells, cfg('distance-euclidean'));
    const centerIdx = 5 * 11 + 5; // row 5, col 5 → nx=0.5, ny=0.5
    expect(out[centerIdx]).toBeCloseTo(0, 5);
  });

  it('corner cell ≈ max value (≈ 1) with center origin', () => {
    const cells = makeGrid(11, 11);
    const out = computeField(cells, cfg('distance-euclidean'));
    expect(out[0]).toBeCloseTo(1, 5); // top-left corner is furthest
  });
});

describe('distance-manhattan vs euclidean', () => {
  it('produce different distributions', () => {
    const cells = makeGrid(5, 5);
    const eucl = computeField(cells, cfg('distance-euclidean'));
    const manh = computeField(cells, cfg('distance-manhattan'));
    // At least some values differ (distributions are different)
    let hasDiff = false;
    for (let i = 0; i < cells.length; i++) {
      if (Math.abs(eucl[i] - manh[i]) > 0.01) { hasDiff = true; break; }
    }
    expect(hasDiff).toBe(true);
  });
});

describe('distance-chebyshev', () => {
  it('differs from both euclidean and manhattan', () => {
    const cells = makeGrid(5, 5);
    const eucl = computeField(cells, cfg('distance-euclidean'));
    const cheb = computeField(cells, cfg('distance-chebyshev'));
    let hasDiff = false;
    for (let i = 0; i < cells.length; i++) {
      if (Math.abs(eucl[i] - cheb[i]) > 0.01) { hasDiff = true; break; }
    }
    expect(hasDiff).toBe(true);
  });

  it('top-left origin: chebyshev at (1,0) === chebyshev at (0,1) (symmetry)', () => {
    const cells = makeGrid(3, 3);
    // nx/ny: [0, 0.5, 1]
    const out = computeField(cells, {
      ...cfg('distance-chebyshev'),
      origin: { x: 0, y: 0 },
    });
    // cell(0,1): nx=0.5, ny=0 → dx=0.5, dy=0 → cheb=0.5
    // cell(1,0): nx=0, ny=0.5 → dx=0, dy=0.5 → cheb=0.5
    const cell01 = out[0 * 3 + 1]; // row 0, col 1
    const cell10 = out[1 * 3 + 0]; // row 1, col 0
    expect(cell01).toBeCloseTo(cell10, 5);
  });
});

// ── Directional fields ─────────────────────────────────────────────────────

describe('directional-row', () => {
  it('top row = 0, bottom row = 1 (single-column grid)', () => {
    const cells = makeGrid(5, 1);
    const out = computeField(cells, cfg('directional-row'));
    expect(out[0]).toBeCloseTo(0, 5);
    expect(out[4]).toBeCloseTo(1, 5);
  });

  it('monotonically increases top to bottom', () => {
    const cells = makeGrid(5, 1);
    const out = computeField(cells, cfg('directional-row'));
    for (let i = 1; i < 5; i++) expect(out[i]).toBeGreaterThan(out[i - 1]);
  });
});

describe('directional-col', () => {
  it('left col = 0, right col = 1 (single-row grid)', () => {
    const cells = makeGrid(1, 5);
    const out = computeField(cells, cfg('directional-col'));
    expect(out[0]).toBeCloseTo(0, 5);
    expect(out[4]).toBeCloseTo(1, 5);
  });
});

describe('directional-diagonal', () => {
  it('top-left = 0, bottom-right = 1', () => {
    const cells = makeGrid(5, 5);
    const out = computeField(cells, cfg('directional-diagonal'));
    expect(out[0]).toBeCloseTo(0, 5);      // nx=0, ny=0 → (0+0)/2 = 0
    expect(out[5 * 5 - 1]).toBeCloseTo(1, 5); // nx=1, ny=1 → (1+1)/2 = 1
  });
});

// ── Radial fields ──────────────────────────────────────────────────────────

describe('radial-angle', () => {
  it('produces continuous values in [0, 1] (wraps around)', () => {
    const cells = makeGrid(10, 10);
    const out = computeField(cells, cfg('radial-angle'));
    expect(allInRange(out)).toBe(true);
  });

  it('all 4 quadrants have different angle values', () => {
    // 2×2 grid: TL, TR, BL, BR with center origin
    const cells = makeGrid(3, 3);
    const out = computeField(cells, cfg('radial-angle'));
    // Corner values should differ (different angles)
    const tl = out[0]; // row 0, col 0
    const tr = out[2]; // row 0, col 2
    const bl = out[6]; // row 2, col 0
    const br = out[8]; // row 2, col 2
    expect(tl).not.toBeCloseTo(tr, 2);
    expect(tr).not.toBeCloseTo(bl, 2);
    expect(bl).not.toBeCloseTo(br, 2);
  });
});

describe('radial-tangent', () => {
  it('produces values in [0, 1]', () => {
    const cells = makeGrid(10, 10);
    const out = computeField(cells, cfg('radial-tangent'));
    expect(allInRange(out)).toBe(true);
  });

  it('differs from radial-angle', () => {
    const cells = makeGrid(5, 5);
    const angle = computeField(cells, cfg('radial-angle'));
    const tangent = computeField(cells, cfg('radial-tangent'));
    let hasDiff = false;
    for (let i = 0; i < cells.length; i++) {
      if (Math.abs(angle[i] - tangent[i]) > 0.05) { hasDiff = true; break; }
    }
    expect(hasDiff).toBe(true);
  });
});

// ── Modifiers ─────────────────────────────────────────────────────────────

describe('invert modifier', () => {
  it('flips all values: inverted[i] ≈ 1 - original[i]', () => {
    const cells = makeGrid(5, 5);
    const base = computeField(cells, cfg('distance-euclidean'));
    const inv = computeField(cells, {
      ...cfg('distance-euclidean'),
      modifiers: { ...NO_MODS, invert: true },
    });
    for (let i = 0; i < cells.length; i++) {
      expect(inv[i]).toBeCloseTo(1 - base[i], 5);
    }
  });
});

describe('clamp modifier', () => {
  it('all output values are in [0, 1] after clamp+renorm', () => {
    const cells = makeGrid(5, 5);
    const out = computeField(cells, {
      ...cfg('distance-euclidean'),
      modifiers: { ...NO_MODS, clampEnabled: true, clampMin: 0.2, clampMax: 0.8 },
    });
    expect(allInRange(out)).toBe(true);
  });

  it('clamp to 0..1 with clampEnabled=true is a no-op (values already 0..1)', () => {
    const cells = makeGrid(5, 5);
    const base = computeField(cells, cfg('distance-euclidean'));
    const clamped = computeField(cells, {
      ...cfg('distance-euclidean'),
      modifiers: { ...NO_MODS, clampEnabled: true, clampMin: 0, clampMax: 1 },
    });
    for (let i = 0; i < cells.length; i++) {
      expect(clamped[i]).toBeCloseTo(base[i], 5);
    }
  });

  it('clamp with narrow range: output fills 0..1', () => {
    const cells = makeGrid(5, 5);
    const out = computeField(cells, {
      ...cfg('distance-euclidean'),
      modifiers: { ...NO_MODS, clampEnabled: true, clampMin: 0.3, clampMax: 0.7 },
    });
    // After renorm, should span 0..1
    let min = 1, max = 0;
    for (let i = 0; i < out.length; i++) {
      if (out[i] < min) min = out[i];
      if (out[i] > max) max = out[i];
    }
    expect(min).toBeCloseTo(0, 3);
    expect(max).toBeCloseTo(1, 3);
  });
});

describe('quantize modifier', () => {
  it('steps=4 produces only values 0, 0.25, 0.5, 0.75, 1.0', () => {
    const cells = makeGrid(10, 10);
    const out = computeField(cells, {
      ...cfg('distance-euclidean'),
      modifiers: { ...NO_MODS, quantize: 4 },
    });
    // floor(v * 4) / 4 → valid outputs: 0, 0.25, 0.5, 0.75, 1.0
    const valid = new Set([0, 0.25, 0.5, 0.75, 1.0]);
    for (let i = 0; i < out.length; i++) {
      const rounded = Math.round(out[i] * 100) / 100;
      expect(valid.has(rounded)).toBe(true);
    }
  });

  it('quantize=0 means no quantisation (values vary continuously)', () => {
    const cells = makeGrid(10, 10);
    const out = computeField(cells, cfg('distance-euclidean'));
    const uniqueValues = new Set<number>();
    for (let i = 0; i < out.length; i++) {
      uniqueValues.add(Math.round(out[i] * 1000));
    }
    expect(uniqueValues.size).toBeGreaterThan(4);
  });
});

// ── Edge cases ────────────────────────────────────────────────────────────

describe('edge cases', () => {
  it('1×1 grid returns [0.5] — no division by zero', () => {
    const cells = makeGrid(1, 1);
    const out = computeField(cells, cfg('distance-euclidean'));
    expect(out.length).toBe(1);
    expect(out[0]).toBeCloseTo(0.5, 5);
  });

  it('empty cells returns empty array', () => {
    const out = computeField([], cfg('distance-euclidean'));
    expect(out.length).toBe(0);
  });

  it('values are stable — same config produces same output', () => {
    const cells = makeGrid(5, 5);
    const a = computeField(cells, cfg('distance-euclidean'));
    const b = computeField(cells, cfg('distance-euclidean'));
    for (let i = 0; i < a.length; i++) expect(a[i]).toBe(b[i]);
  });
});

// ── Grain noise ───────────────────────────────────────────────────────────────

describe('grain-noise', () => {
  const cells = makeGrid(10, 10);

  it('values in [0, 1]', () => {
    const out = computeField(cells, cfg('grain-noise', { noiseConfig: { ...NOISE_DEFAULTS } }));
    expect(allInRange(out)).toBe(true);
  });

  it('deterministic — same config produces identical output', () => {
    const nc = { ...NOISE_DEFAULTS, seed: 42 };
    const a = computeField(cells, cfg('grain-noise', { noiseConfig: nc }));
    const b = computeField(cells, cfg('grain-noise', { noiseConfig: nc }));
    for (let i = 0; i < a.length; i++) expect(a[i]).toBe(b[i]);
  });

  it('different seeds produce different output', () => {
    const a = computeField(cells, cfg('grain-noise', { noiseConfig: { ...NOISE_DEFAULTS, seed: 1 } }));
    const b = computeField(cells, cfg('grain-noise', { noiseConfig: { ...NOISE_DEFAULTS, seed: 2 } }));
    let differs = false;
    for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) { differs = true; break; } }
    expect(differs).toBe(true);
  });

  it('strength=0 collapses range to ~0.5', () => {
    const out = computeField(cells, cfg('grain-noise', { noiseConfig: { ...NOISE_DEFAULTS, strength: 0 } }));
    // After normalise with all-same values, everything should be 0.5
    for (let i = 0; i < out.length; i++) expect(out[i]).toBeCloseTo(0.5, 3);
  });
});

// ── Wave noise ────────────────────────────────────────────────────────────────

describe('wave-noise', () => {
  const cells = makeGrid(10, 10);

  it('values in [0, 1]', () => {
    const out = computeField(cells, cfg('wave-noise', { noiseConfig: { ...NOISE_DEFAULTS } }));
    expect(allInRange(out)).toBe(true);
  });

  it('deterministic', () => {
    const nc = { ...NOISE_DEFAULTS, frequency: 4, direction: 30 };
    const a = computeField(cells, cfg('wave-noise', { noiseConfig: nc }));
    const b = computeField(cells, cfg('wave-noise', { noiseConfig: nc }));
    for (let i = 0; i < a.length; i++) expect(a[i]).toBe(b[i]);
  });

  it('different directions produce different output', () => {
    const a = computeField(cells, cfg('wave-noise', { noiseConfig: { ...NOISE_DEFAULTS, direction: 0 } }));
    const b = computeField(cells, cfg('wave-noise', { noiseConfig: { ...NOISE_DEFAULTS, direction: 90 } }));
    let differs = false;
    for (let i = 0; i < a.length; i++) { if (Math.abs(a[i] - b[i]) > 0.01) { differs = true; break; } }
    expect(differs).toBe(true);
  });

  it('phase shift does not change min/max range', () => {
    const nc0 = { ...NOISE_DEFAULTS, phase: 0 };
    const nc1 = { ...NOISE_DEFAULTS, phase: 0.5 };
    const a = computeField(cells, cfg('wave-noise', { noiseConfig: nc0 }));
    const b = computeField(cells, cfg('wave-noise', { noiseConfig: nc1 }));
    const minA = Math.min(...Array.from(a));
    const maxA = Math.max(...Array.from(a));
    const minB = Math.min(...Array.from(b));
    const maxB = Math.max(...Array.from(b));
    expect(Math.abs(maxA - minA - (maxB - minB))).toBeLessThan(0.01);
  });
});

// ── Turbulence noise ──────────────────────────────────────────────────────────

describe('turbulence-noise', () => {
  const cells = makeGrid(10, 10);

  it('values in [0, 1]', () => {
    const out = computeField(cells, cfg('turbulence-noise', { noiseConfig: { ...NOISE_DEFAULTS } }));
    expect(allInRange(out)).toBe(true);
  });

  it('deterministic', () => {
    const nc = { ...NOISE_DEFAULTS, complexity: 3, swirl: 0.4, seed: 7 };
    const a = computeField(cells, cfg('turbulence-noise', { noiseConfig: nc }));
    const b = computeField(cells, cfg('turbulence-noise', { noiseConfig: nc }));
    for (let i = 0; i < a.length; i++) expect(a[i]).toBe(b[i]);
  });

  it('different seeds produce different output', () => {
    const a = computeField(cells, cfg('turbulence-noise', { noiseConfig: { ...NOISE_DEFAULTS, seed: 3 } }));
    const b = computeField(cells, cfg('turbulence-noise', { noiseConfig: { ...NOISE_DEFAULTS, seed: 4 } }));
    let differs = false;
    for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) { differs = true; break; } }
    expect(differs).toBe(true);
  });

  it('complexity capped at 4 for large grids', () => {
    // >10k cells: complexity=6 should be capped at 4 (same result as complexity=4)
    const bigCells = makeGrid(110, 110); // 12100 > 10000
    const nc6 = { ...NOISE_DEFAULTS, complexity: 6, seed: 0 };
    const nc4 = { ...NOISE_DEFAULTS, complexity: 4, seed: 0 };
    const a = computeField(bigCells, cfg('turbulence-noise', { noiseConfig: nc6 }));
    const b = computeField(bigCells, cfg('turbulence-noise', { noiseConfig: nc4 }));
    for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i], 4);
  });

  it('swirl=0 and swirl>0 produce different output', () => {
    const a = computeField(cells, cfg('turbulence-noise', { noiseConfig: { ...NOISE_DEFAULTS, swirl: 0 } }));
    const b = computeField(cells, cfg('turbulence-noise', { noiseConfig: { ...NOISE_DEFAULTS, swirl: 0.8 } }));
    let differs = false;
    for (let i = 0; i < a.length; i++) { if (Math.abs(a[i] - b[i]) > 0.01) { differs = true; break; } }
    expect(differs).toBe(true);
  });
});

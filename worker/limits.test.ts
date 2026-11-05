import { describe, expect, it } from 'vitest';
import { LIMITS, newShareId, presetImport, presetInput, projectCreate, projectPatch, SHARE_ID, shareInput } from './limits';

const ok = { name: 'Rings', category: 'Radial', data: 'N4IgbiBcCMA0IBc' };
const jpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

describe('presetInput', () => {
  it('accepts a normal preset and trims the name', () => {
    const r = presetInput.safeParse({ ...ok, name: '  Rings  ', thumbnail: jpeg });
    expect(r.success && r.data.name).toBe('Rings');
  });

  it('defaults a missing category to empty', () => {
    const r = presetInput.safeParse({ name: 'x', data: 'abc' });
    expect(r.success && r.data.category).toBe('');
  });

  it.each([
    ['empty name', { ...ok, name: '   ' }],
    ['long name', { ...ok, name: 'x'.repeat(LIMITS.nameMax + 1) }],
    ['long category', { ...ok, category: 'x'.repeat(LIMITS.categoryMax + 1) }],
    ['design outside the lz alphabet', { ...ok, data: '<script>alert(1)</script>' }],
    ['empty design', { ...ok, data: '' }],
    ['oversized design', { ...ok, data: 'A'.repeat(LIMITS.designMax + 1) }],
    ['non-JPEG thumbnail', { ...ok, thumbnail: 'data:image/svg+xml;base64,PHN2Zz4=' }],
    ['script URL thumbnail', { ...ok, thumbnail: 'javascript:alert(1)' }],
    ['oversized thumbnail', { ...ok, thumbnail: 'data:image/jpeg;base64,' + 'A'.repeat(LIMITS.thumbnailMax) }],
  ])('rejects %s', (_, input) => {
    expect(presetInput.safeParse(input).success).toBe(false);
  });
});

describe('presetImport', () => {
  it('caps a batch', () => {
    expect(presetImport.safeParse({ presets: [ok] }).success).toBe(true);
    expect(presetImport.safeParse({ presets: [] }).success).toBe(false);
    expect(presetImport.safeParse({ presets: Array(LIMITS.importBatch + 1).fill(ok) }).success).toBe(false);
  });
});

describe('shareInput', () => {
  it('takes an lz design only', () => {
    expect(shareInput.safeParse({ payload: 'N4IgbiBcCMA0IBc' }).success).toBe(true);
    expect(shareInput.safeParse({ payload: '{"v":1}' }).success).toBe(false);
  });
});

describe('newShareId', () => {
  it('makes 10-character base62 ids that pass SHARE_ID', () => {
    for (let i = 0; i < 200; i++) expect(newShareId()).toMatch(SHARE_ID);
  });

  it('does not repeat', () => {
    const ids = new Set(Array.from({ length: 2000 }, () => newShareId()));
    expect(ids.size).toBe(2000);
  });

  it('uses the whole alphabet roughly evenly', () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 3000; i++) for (const ch of newShareId()) counts.set(ch, (counts.get(ch) ?? 0) + 1);
    expect(counts.size).toBe(62);
    // 30,000 characters over 62 symbols ≈ 484 each
    for (const n of counts.values()) expect(n).toBeGreaterThan(350);
  });
});

describe('projectCreate', () => {
  it('names a new project "Untitled project" by default', () => {
    const r = projectCreate.safeParse({ data: 'N4IgbiBcCMA0IBc' });
    expect(r.success && r.data.name).toBe('Untitled project');
  });

  it('needs a design', () => {
    expect(projectCreate.safeParse({ name: 'x' }).success).toBe(false);
    expect(projectCreate.safeParse({ name: 'x', data: '{"v":1}' }).success).toBe(false);
  });
});

describe('projectPatch', () => {
  it('takes any one of name, design, thumbnail', () => {
    expect(projectPatch.safeParse({ name: 'Rings' }).success).toBe(true);
    expect(projectPatch.safeParse({ data: 'N4IgbiBcCMA0IBc' }).success).toBe(true);
    expect(projectPatch.safeParse({ thumbnail: jpeg }).success).toBe(true);
  });

  it.each([
    ['nothing', {}],
    ['a blank name', { name: '  ' }],
    ['a long name', { name: 'x'.repeat(LIMITS.nameMax + 1) }],
    ['a design outside the lz alphabet', { data: '<svg/>' }],
    ['a non-JPEG thumbnail', { thumbnail: 'data:image/png;base64,AA==' }],
  ])('rejects %s', (_, input) => {
    expect(projectPatch.safeParse(input).success).toBe(false);
  });
});

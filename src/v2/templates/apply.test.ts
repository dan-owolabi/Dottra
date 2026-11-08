import { describe, expect, it } from 'vitest';
import { useStore } from '../../store';
import { applyTemplate, findTemplate, V2_TEMPLATES } from './apply';
import { HIDDEN_TEMPLATES } from './groups';

describe('findTemplate (/new?template=<id>)', () => {
  it('finds a v2 template by id', () => {
    expect(findTemplate('dot-grid')?.name).toBe('Dot Grid');
  });

  it('ignores unknown, empty and hidden ids', () => {
    expect(findTemplate('nope')).toBeUndefined();
    expect(findTemplate(null)).toBeUndefined();
    expect(findTemplate('')).toBeUndefined();
    const hidden = [...HIDDEN_TEMPLATES][0]!;
    expect(findTemplate(hidden)).toBeUndefined();
    expect(V2_TEMPLATES.some((t) => t.id === hidden)).toBe(false);
  });
});

describe('applyTemplate', () => {
  it('loads the template playing, in the theme colours, with cells showing', async () => {
    await applyTemplate(findTemplate('dot-grid')!, 'dark');
    const s = useStore.getState();
    expect(s.activeTemplate).toBe('dot-grid');
    expect(s.isPlaying).toBe(true);
    expect(s.backgroundColor).toBe('#111111');
    expect(Object.values(s.activeCells).filter(Boolean).length).toBe(s.rows * s.cols);
  });
});

import { describe, expect, it } from 'vitest';
import { buildAnimatedConfigFrom } from '../../components/export/exportConfig';
import { GRAPH_FIELDS, GRAPH_MARKS, GRAPH_MOTIONS, graphState, templateState } from './previewState';

describe('landing previews', () => {
  it('every graph combination builds a playable design', () => {
    for (const theme of ['light', 'dark'] as const)
      for (const mark of GRAPH_MARKS)
        for (const field of GRAPH_FIELDS)
          for (const motion of GRAPH_MOTIONS) {
            const state = graphState(mark, field, motion, theme);
            expect(state.markType).toBe(mark);
            expect(state.fieldType).toBe(field);
            expect(state.animationType).toBe(motion);
            const cfg = buildAnimatedConfigFrom(state, 'solid');
            expect(cfg.cells.length).toBe(28 * 28);
          }
  });

  it("the editor shot's template loads in each theme", () => {
    expect(templateState('backdrop-ripple', 'light')?.backgroundColor).toBe('#f6f6f6');
    expect(templateState('backdrop-ripple', 'dark')?.backgroundColor).toBe('#111111');
    expect(templateState('no-such-template', 'light')).toBeNull();
  });
});

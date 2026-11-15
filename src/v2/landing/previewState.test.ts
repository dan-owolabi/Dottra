import { describe, expect, it } from 'vitest';
import { buildAnimatedConfigFrom } from '../../components/export/exportConfig';
import { GRAPH_FIELDS, GRAPH_MARKS, GRAPH_MOTIONS, graphState } from './previewState';
import { findTemplate } from '../templates/apply';
import { MARK_OPTIONS } from '../components/ui/complex/IconPicker';
import { DEMO_DESIGN, DEMO_MARKS } from './editorDemo';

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

  it("the hero editor's design and the marks its cursor picks exist", () => {
    // The script works the Field section, which only shows when size follows the field
    expect(findTemplate(DEMO_DESIGN)?.size.sizeMode).toBe('field');
    const labels = MARK_OPTIONS.map((o) => o.label);
    for (const mark of DEMO_MARKS) expect(labels).toContain(mark);
  });
});

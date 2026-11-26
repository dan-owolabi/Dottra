import { describe, expect, it } from 'vitest';
import { buildAnimatedConfigFrom } from '../../components/export/exportConfig';
import { FEATURE_LOOKS, USE_CASE_LOOKS, lookState, type Look } from './previewState';
import { findTemplate } from '../templates/apply';
import { MARK_OPTIONS } from '../components/ui/complex/IconPicker';
import { DEMO_DESIGN, DEMO_MARKS } from './editorDemo';

describe('landing previews', () => {
  it("the hero editor's design and the marks its cursor picks exist", () => {
    // The script works the Field section, which only shows when size follows the field
    expect(findTemplate(DEMO_DESIGN)?.size.sizeMode).toBe('field');
    const labels = MARK_OPTIONS.map((o) => o.label);
    for (const mark of DEMO_MARKS) expect(labels).toContain(mark);
  });

  it('every section look builds a playable design in its own colours', () => {
    const looks: Look[] = [...Object.values(USE_CASE_LOOKS), ...Object.values(FEATURE_LOOKS)];
    for (const look of looks) {
      const state = lookState(look);
      expect(state.backgroundColor).toBe(look.background);
      expect(state.paletteStops[0]).toBe(look.marks[0]!.toLowerCase());
      const cfg = buildAnimatedConfigFrom(state, 'solid');
      expect(cfg.cells.length).toBe(look.side * look.side);
      const on = Object.keys(state.activeCells).length;
      if (look.mask) {
        expect(on).toBeGreaterThan(0);
        expect(on).toBeLessThan(look.side * look.side);
      } else expect(on).toBe(look.side * look.side);
    }
  });
});

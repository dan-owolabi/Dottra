import { useStore } from '../../store';
import { allActive } from '../../store/slices/grid';
import type { UiTheme } from '../../store/slices/ui';
import type { FieldType } from '../../core/field';
import type { MarkType } from '../../core/marks';
import type { AnimationType } from '../../core/motion';
import { THEME_ARTWORK } from '../templates/themeColors';
import { V2_START } from '../projects/defaultDesign';
import type { EditorState } from './LivePattern';

/** The landing graph's choices: a few of each, picked to look different from each other */
export const GRAPH_MARKS = ['dot', 'dash', 'cross', 'diamond'] as const satisfies readonly MarkType[];
export const GRAPH_FIELDS = ['distance-euclidean', 'radial-angle', 'flow-noise'] as const satisfies readonly FieldType[];
export const GRAPH_MOTIONS = ['ripple', 'wave', 'spiral'] as const satisfies readonly AnimationType[];
export type GraphMark = (typeof GRAPH_MARKS)[number];
export type GraphField = (typeof GRAPH_FIELDS)[number];
export type GraphMotion = (typeof GRAPH_MOTIONS)[number];

/**
 * A new pattern (the default design: every cell on, playing) with the graph's mark, field and
 * motion, in the accent on the page colour. `side` cells square: 28 reads well in a square
 * preview; wide panels (cover-fitted, cropped) want more so the marks stay small.
 */
export function graphState(mark: GraphMark, field: GraphField, motion: GraphMotion, theme: UiTheme, side = 28): EditorState {
  const base = useStore.getInitialState();
  return {
    ...base,
    rows: side,
    cols: side,
    activeCells: allActive(side, side),
    isPlaying: true,
    markType: mark,
    fieldType: field,
    animationType: motion,
    backgroundColor: THEME_ARTWORK[theme].backgroundColor,
    primaryColor: V2_START.primaryColor,
  };
}

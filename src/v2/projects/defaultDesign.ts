import { useStore } from '../../store';
import { allActive } from '../../store/slices/grid';
import { captureDesign, type Design } from '../../store/design';

/** v2's starting look: the design's light colours, every cell on, playing */
export const V2_START = { backgroundColor: '#f6f6f6', primaryColor: '#ff4800' } as const;

/**
 * A new project's design. Every cell starts on: an empty grid shows only placeholder dots,
 * so the first mark, colour or size change would look like it did nothing.
 */
export function defaultDesign(): Design {
  const base = useStore.getInitialState();
  return captureDesign({ ...base, ...V2_START, activeCells: allActive(base.rows, base.cols), isPlaying: true });
}

import { useStore } from './index';

export type MaskApplyMode = 'replace' | 'add' | 'subtract';

/**
 * Apply cell ids from a text/image mask to the active cells.
 * Used by v1's MaskControls. Replace is one store update.
 */
export function applyMaskIds(ids: string[], mode: MaskApplyMode): void {
  const { activateCells, deactivateCells } = useStore.getState();
  if (mode === 'replace') {
    const activeCells: Record<string, boolean> = {};
    for (const id of ids) activeCells[id] = true;
    useStore.setState({ activeCells });
  } else if (mode === 'add') {
    activateCells(ids);
  } else {
    deactivateCells(ids);
  }
}

// Lasso tool state and per-cell color overrides.

export type ToolMode = 'select' | 'lasso';

export interface LassoSlice {
  toolMode:           ToolMode;
  lassoSelectedCells: Record<string, boolean>;
  /** Per-cell color overrides — applied before resolveColor in all renderers. */
  cellColors:         Record<string, string>;

  setToolMode:            (mode: ToolMode) => void;
  setLassoSelectedCells:  (cells: Record<string, boolean>) => void;
  clearLassoSelection:    () => void;
  /** Applies primaryColor override to the given cell IDs and clears lasso selection. */
  applyColorToSelection:  (ids: string[], color: string) => void;
  clearCellColors:        () => void;
}

export const lassoDefaults: Pick<LassoSlice, 'toolMode' | 'lassoSelectedCells' | 'cellColors'> = {
  toolMode:           'select',
  lassoSelectedCells: {},
  cellColors:         {},
};

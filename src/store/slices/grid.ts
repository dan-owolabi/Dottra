import { PERFORMANCE_THRESHOLD, cellId } from '../../core/grid';

export type RendererMode = 'standard' | 'performance';

export interface GridSlice {
  rows: number;
  cols: number;
  cellSize: number;
  rowGap: number;
  colGap: number;
  rendererMode: RendererMode;
  /** Sparse map — only active cells are keyed */
  activeCells: Record<string, boolean>;
  /** Incremented by loadTemplate so CanvasPanel can reset viewport to fit */
  viewportResetCount: number;

  setRows: (rows: number) => void;
  setCols: (cols: number) => void;
  setCellSize: (size: number) => void;
  setRowGap: (gap: number) => void;
  setColGap: (gap: number) => void;
  setRendererMode: (mode: RendererMode) => void;

  setActive: (id: string) => void;
  setInactive: (id: string) => void;
  toggleCell: (id: string) => void;
  activateCells: (ids: string[]) => void;
  deactivateCells: (ids: string[]) => void;
  activateAll: () => void;
  clearAll: () => void;
  invertAll: () => void;
}

export const gridDefaults = {
  rows: 20,
  cols: 20,
  cellSize: 24,
  rowGap: 0,
  colGap: 0,
  rendererMode: 'standard' as RendererMode,
  activeCells: {} as Record<string, boolean>,
  viewportResetCount: 0,
};

export function computeRendererMode(rows: number, cols: number): RendererMode {
  return rows * cols > PERFORMANCE_THRESHOLD ? 'performance' : 'standard';
}

/** Build a full activeCells map for the current grid dimensions */
export function allActive(rows: number, cols: number): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      map[cellId(r, c)] = true;
  return map;
}

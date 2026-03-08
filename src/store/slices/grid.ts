import { PERFORMANCE_THRESHOLD, cellId } from '../../core/grid';

export type RendererMode = 'standard' | 'performance';

export interface GridSlice {
  rows: number;
  cols: number;
  cellSize: number;
  rendererMode: RendererMode;
  /** Sparse map — only active cells are keyed */
  activeCells: Record<string, boolean>;

  setRows: (rows: number) => void;
  setCols: (cols: number) => void;
  setCellSize: (size: number) => void;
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
  rendererMode: 'standard' as RendererMode,
  activeCells: {} as Record<string, boolean>,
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

export interface MaskSlice {
  // Sparse map: cellId -> true means cell is masked (inactive)
  maskedCells: Record<string, boolean>;
  setMaskedCells: (cells: Record<string, boolean>) => void;
  toggleMaskedCell: (cellId: string) => void;
  clearMask: () => void;
}

export const maskDefaults = {
  maskedCells: {} as Record<string, boolean>,
};

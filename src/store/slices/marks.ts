export type MarkType =
  | 'dot'
  | 'circle'
  | 'square'
  | 'cross'
  | 'dash'
  | 'line'
  | 'triangle'
  | 'arrow';

export interface MarkOptions {
  dashLength: number;
  thickness: number;
}

export interface MarksSlice {
  markType: MarkType;
  rotation: number;
  opacity: number;
  markOptions: MarkOptions;
  setMarkType: (type: MarkType) => void;
  setRotation: (deg: number) => void;
  setOpacity: (opacity: number) => void;
  setMarkOptions: (opts: Partial<MarkOptions>) => void;
}

export const marksDefaults = {
  markType: 'dot' as MarkType,
  rotation: 0,
  opacity: 1,
  markOptions: {
    dashLength: 0.6,
    thickness: 2,
  },
};

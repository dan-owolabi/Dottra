export type FieldType =
  | 'distance-euclidean'
  | 'distance-manhattan'
  | 'distance-chebyshev'
  | 'directional-row'
  | 'directional-col'
  | 'directional-diagonal'
  | 'radial-distance'
  | 'radial-angle';

export interface FieldOrigin {
  x: number;
  y: number;
}

export interface FieldModifiers {
  invert: boolean;
  clampMin: number;
  clampMax: number;
  quantize: number; // 0 = off
}

export interface FieldSlice {
  fieldType: FieldType;
  origin: FieldOrigin;
  modifiers: FieldModifiers;
  setFieldType: (type: FieldType) => void;
  setOrigin: (origin: FieldOrigin) => void;
  setModifiers: (mods: Partial<FieldModifiers>) => void;
}

export const fieldDefaults = {
  fieldType: 'distance-euclidean' as FieldType,
  origin: { x: 0.5, y: 0.5 },
  modifiers: {
    invert: false,
    clampMin: 0,
    clampMax: 1,
    quantize: 0,
  },
};

export type ColorMappingMode = 'solid' | 'field-gradient' | 'custom';

export interface GradientStop {
  position: number; // 0..1
  color: string;    // hex
}

export interface ColorSlice {
  primaryColor: string;
  backgroundColor: string;
  mappingMode: ColorMappingMode;
  gradient: GradientStop[];
  setPrimaryColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setMappingMode: (mode: ColorMappingMode) => void;
  setGradient: (stops: GradientStop[]) => void;
}

export const colorDefaults = {
  primaryColor: '#ffffff',
  backgroundColor: '#000000',
  mappingMode: 'solid' as ColorMappingMode,
  gradient: [
    { position: 0, color: '#000000' },
    { position: 1, color: '#ffffff' },
  ],
};

export type ColorMappingMode = 'solid' | 'field-gradient' | 'palette-steps';

export interface GradientStop {
  position: number; // 0..1
  color: string;    // hex
}

export interface ColorSlice {
  primaryColor: string;
  backgroundColor: string;
  mappingMode: ColorMappingMode;
  gradient: GradientStop[];
  paletteStops: string[];
  glowEnabled: boolean;
  glowStrength: number;   // 0..20 px
  blurAmount: number;     // 0..10 px
  effectsDisabledForPerf: boolean;
  setPrimaryColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setMappingMode: (mode: ColorMappingMode) => void;
  setGradient: (stops: GradientStop[]) => void;
  setPaletteStops: (stops: string[]) => void;
  setGlowEnabled: (enabled: boolean) => void;
  setGlowStrength: (strength: number) => void;
  setBlurAmount: (amount: number) => void;
  setEffectsDisabledForPerf: (disabled: boolean) => void;
}

export const colorDefaults = {
  primaryColor: '#ffffff',
  backgroundColor: '#000000',
  mappingMode: 'solid' as ColorMappingMode,
  gradient: [
    { position: 0, color: '#000000' },
    { position: 1, color: '#ffffff' },
  ],
  paletteStops: ['#3b82f6', '#8b5cf6', '#ec4899', '#ef4444'] as string[],
  glowEnabled: false,
  glowStrength: 8,
  blurAmount: 0,
  effectsDisabledForPerf: false,
};

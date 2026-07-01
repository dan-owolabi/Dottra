// Text slice — Grid Mask mode and Canvas Overlay mode.

export interface TextMaskConfig {
  text:      string;
  font:      string;
  weight:    number;
  fontSize:  number;
  alignment: 'left' | 'center' | 'right';
  fillMode:  'filled' | 'outline';
}

export interface TextOverlayConfig {
  content:   string;
  font:      string;
  weight:    number;
  fontSize:  number;
  color:     string;
  opacity:   number;
  alignment: 'left' | 'center' | 'right';
  positionX: number; // normalised 0..1 within grid width
  positionY: number; // normalised 0..1 within grid height
  visible:   boolean;
}

export interface TextSlice {
  textMode:      'mask' | 'overlay';
  maskConfig:    TextMaskConfig;
  overlayConfig: TextOverlayConfig;

  setTextMode:      (mode: 'mask' | 'overlay') => void;
  setMaskConfig:    (patch: Partial<TextMaskConfig>) => void;
  setOverlayConfig: (patch: Partial<TextOverlayConfig>) => void;
  convertToGrid:    () => Promise<void>;
}

export const TEXT_MASK_DEFAULTS: TextMaskConfig = {
  text:      '',
  font:      'sans-serif',
  weight:    700,
  fontSize:  80,
  alignment: 'center',
  fillMode:  'filled',
};

export const TEXT_OVERLAY_DEFAULTS: TextOverlayConfig = {
  content:   '',
  font:      'DM Mono',
  weight:    400,
  fontSize:  24,
  color:     '#ffffff',
  opacity:   0.6,
  alignment: 'left',
  positionX: 0.05,
  positionY: 0.92,
  visible:   true,
};

export const textDefaults = {
  textMode:      'mask' as const,
  maskConfig:    { ...TEXT_MASK_DEFAULTS },
  overlayConfig: { ...TEXT_OVERLAY_DEFAULTS },
};

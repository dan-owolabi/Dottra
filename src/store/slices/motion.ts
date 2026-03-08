export type AnimationType = 'pulse' | 'wave' | 'ripple' | 'sweep' | 'none';
export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';

export interface MotionSlice {
  animationType: AnimationType;
  duration: number;    // seconds per cycle
  delayStep: number;   // delay multiplier per field unit
  easing: EasingType;
  amplitude: number;   // 0..1
  isPlaying: boolean;
  setAnimationType: (type: AnimationType) => void;
  setDuration: (s: number) => void;
  setDelayStep: (step: number) => void;
  setEasing: (easing: EasingType) => void;
  setAmplitude: (amp: number) => void;
  setIsPlaying: (playing: boolean) => void;
}

export const motionDefaults = {
  animationType: 'pulse' as AnimationType,
  duration: 1,
  delayStep: 0.05,
  easing: 'ease-in-out' as EasingType,
  amplitude: 1,
  isPlaying: false,
};

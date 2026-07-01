export type { AnimationType, EasingType } from '../../core/motion';

export interface MotionSlice {
  animationType: import('../../core/motion').AnimationType;
  duration: number;    // seconds per cycle
  delayStep: number;   // delay multiplier per field unit
  easing: import('../../core/motion').EasingType;
  amplitude: number;   // 0..1
  jitter: number;      // 0..1 — random per-cell phase offset scale
  isPlaying: boolean;
  setAnimationType: (type: import('../../core/motion').AnimationType) => void;
  setDuration: (s: number) => void;
  setDelayStep: (step: number) => void;
  setEasing: (easing: import('../../core/motion').EasingType) => void;
  setAmplitude: (amp: number) => void;
  setJitter: (jitter: number) => void;
  setIsPlaying: (playing: boolean) => void;
}

export const motionDefaults = {
  animationType: 'pulse' as import('../../core/motion').AnimationType,
  duration: 1,
  delayStep: 0.05,
  easing: 'ease-in-out' as import('../../core/motion').EasingType,
  amplitude: 1,
  jitter: 0,
  isPlaying: false,
};

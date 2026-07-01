import type {
  FieldType, FieldOrigin, FieldModifiers, FieldConfig,
  FlowNoiseConfig, NoiseConfig, Attractor,
} from '../../core/field';
import { NOISE_DEFAULTS } from '../../core/field';

export type { FieldType, FieldOrigin, FieldModifiers, FieldConfig, FlowNoiseConfig, NoiseConfig, Attractor };
export { NOISE_DEFAULTS };

export const FLOW_NOISE_DEFAULTS: FlowNoiseConfig = {
  scale: 3.0,
  octaves: 4,
  persistence: 0.5,
  lacunarity: 2.0,
  seed: 0,
};

export interface FieldSlice {
  fieldType: FieldType;
  origin: FieldOrigin;
  modifiers: FieldModifiers;
  flowNoiseConfig: FlowNoiseConfig;
  noiseConfig: NoiseConfig;
  fieldComputeSlow: boolean;
  attractors: Attractor[];
  setOriginMode: boolean;      // when true, next canvas click sets origin (one-shot)
  movingAttractorId: string | null; // when set, next canvas click repositions that attractor

  setFieldType: (type: FieldType) => void;
  setOrigin: (origin: FieldOrigin) => void;
  setModifiers: (mods: Partial<FieldModifiers>) => void;
  setSetOriginMode: (active: boolean) => void;

  setFlowNoiseConfig: (patch: Partial<FlowNoiseConfig>) => void;
  setNoiseConfig: (patch: Partial<NoiseConfig>) => void;
  setFieldComputeSlow: (slow: boolean) => void;
  setAttractors: (attractors: Attractor[]) => void;
  addAttractor: () => void;
  updateAttractor: (id: string, patch: Partial<Omit<Attractor, 'id'>>) => void;
  removeAttractor: (id: string) => void;
  setMovingAttractorId: (id: string | null) => void;
}

export const fieldDefaults = {
  fieldType: 'distance-euclidean' as FieldType,
  origin: { x: 0.5, y: 0.5 } as FieldOrigin,
  modifiers: {
    invert: false,
    clampEnabled: false,
    clampMin: 0,
    clampMax: 1,
    quantize: 0,
  } as FieldModifiers,
  flowNoiseConfig: { ...FLOW_NOISE_DEFAULTS },
  noiseConfig: { ...NOISE_DEFAULTS },
  fieldComputeSlow: false,
  attractors: [] as Attractor[],
  setOriginMode: false,
  movingAttractorId: null as string | null,
};

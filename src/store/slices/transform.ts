import { type TransformConfig, TRANSFORM_DEFAULTS } from '../../core/transform';

export type { TransformConfig };

export interface TransformSlice {
  transformConfig: TransformConfig;
  setTransformConfig: (patch: Partial<TransformConfig>) => void;
}

export const transformDefaults: Pick<TransformSlice, 'transformConfig'> = {
  transformConfig: { ...TRANSFORM_DEFAULTS },
};

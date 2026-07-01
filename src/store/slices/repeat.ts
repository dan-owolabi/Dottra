import { type RepeatConfig, REPEAT_DEFAULTS } from '../../core/repeat';

export type { RepeatConfig };

export interface RepeatSlice {
  repeatConfig: RepeatConfig;
  setRepeatConfig: (patch: Partial<RepeatConfig>) => void;
}

export const repeatDefaults: Pick<RepeatSlice, 'repeatConfig'> = {
  repeatConfig: { ...REPEAT_DEFAULTS },
};

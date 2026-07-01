import type { MarkType, DashOptions } from '../../core/marks';
import type { SizeMode, DashMode, SizeConfig, DashMappingConfig } from '../../core/size';

export type { MarkType, DashOptions };
export type { SizeMode, DashMode, SizeConfig, DashMappingConfig };

export interface MarksSlice {
  // Mark type + global properties
  markType: MarkType;
  rotation: number;
  opacity: number;
  markOptions: DashOptions;

  // Mark size
  sizeMode: SizeMode;
  sizeConfig: SizeConfig;

  // Dash length mapping
  dashLengthMode: DashMode;
  dashLengthConfig: DashMappingConfig;

  // Dash thickness mapping
  dashThicknessMode: DashMode;
  dashThicknessConfig: DashMappingConfig;

  // Actions — mark type + global
  setMarkType: (type: MarkType) => void;
  setRotation: (deg: number) => void;
  setOpacity: (opacity: number) => void;
  setMarkOptions: (opts: Partial<DashOptions>) => void;

  // Actions — size
  setSizeMode: (mode: SizeMode) => void;
  setSizeConfig: (patch: Partial<SizeConfig>) => void;

  // Actions — dash length mapping
  setDashLengthMode: (mode: DashMode) => void;
  setDashLengthConfig: (patch: Partial<DashMappingConfig>) => void;

  // Actions — dash thickness mapping
  setDashThicknessMode: (mode: DashMode) => void;
  setDashThicknessConfig: (patch: Partial<DashMappingConfig>) => void;
}

export const marksDefaults = {
  markType: 'dot' as MarkType,
  rotation: 0,
  opacity: 1,
  markOptions: {
    length: 0.6,
    thickness: 2,
    cap: 'round' as const,
  },

  sizeMode: 'fixed' as SizeMode,
  sizeConfig: {
    fixedSize: 0.72,
    minSize: 0.1,
    maxSize: 1.0,
    sizeCurve: 'linear' as const,
    sizePowerGamma: 2,
    coverageBaseSize: 0.72,
    coverageGamma: 1,
    coverageThreshold: null,
  } satisfies SizeConfig,

  dashLengthMode: 'fixed' as DashMode,
  dashLengthConfig: {
    minVal: 0.1,
    maxVal: 1.0,
    curve: 'linear' as const,
    gamma: 2,
  } satisfies DashMappingConfig,

  dashThicknessMode: 'fixed' as DashMode,
  dashThicknessConfig: {
    minVal: 1,
    maxVal: 12,
    curve: 'linear' as const,
    gamma: 2,
  } satisfies DashMappingConfig,
};

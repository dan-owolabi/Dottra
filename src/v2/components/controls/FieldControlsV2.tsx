import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../../../store';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { FieldRenderer } from '../sidebar/FieldRenderer';
import type { FieldSchema } from '../sidebar/FieldRenderer';
import { IconMode, IconFieldType, IconFieldDistance, IconFieldDirectional, IconFieldRadial, IconFieldNoise, IconDistanceHollow, IconDistanceSpread, IconDistanceFull, IconDirectionalRow, IconDirectionalColumn, IconDirectionalDiagonal, IconRadialRadius, IconRadialAngle, IconRadialEdge, IconNoiseFlow, IconNoiseWave, IconNoiseTurb, IconExportScale, IconDetail, IconIntensity, IconSpread, IconVariation, IconFrequency, IconDirection, IconOffset, IconDistortion, IconOrigin } from '../icons';
import { OriginPicker } from '../ui/complex/OriginPicker';
import type { FieldType } from '../../../core/field';

const getCategory = (type: FieldType) => {
  if (type.startsWith('distance-')) return 'distance';
  if (type.startsWith('directional-')) return 'directional';
  if (type.startsWith('radial-')) return 'radial';
  if (type.endsWith('-noise')) return 'noise';
  return 'distance';
};

export function FieldControlsV2() {
  // Only what this section reads (OriginPicker subscribes to origin itself)
  const store = useStore(useShallow((s) => ({
    fieldType: s.fieldType, setFieldType: s.setFieldType,
    flowNoiseConfig: s.flowNoiseConfig, setFlowNoiseConfig: s.setFlowNoiseConfig,
    noiseConfig: s.noiseConfig, setNoiseConfig: s.setNoiseConfig,
  })));
  const category = getCategory(store.fieldType);

  const schema: FieldSchema[] = [
    {
      id: 'fieldCategory',
      type: 'segmented',
      label: 'Type',
      icon: <IconFieldType className="w-[14px] h-[14px]" />, 
      value: (s) => getCategory(s.fieldType),
      onChange: (s) => (val: string) => {
        if (val === 'distance') s.setFieldType('distance-euclidean');
        else if (val === 'directional') s.setFieldType('directional-row');
        else if (val === 'radial') s.setFieldType('radial-distance');
        else if (val === 'noise') s.setFieldType('flow-noise');
      },
      options: [
        { value: 'distance', ariaLabel: 'Distance', label: <IconFieldDistance className="w-[14px] h-[14px]" /> },
        { value: 'directional', ariaLabel: 'Directional', label: <IconFieldDirectional className="w-[14px] h-[14px]" /> },
        { value: 'radial', ariaLabel: 'Radial', label: <IconFieldRadial className="w-[14px] h-[14px]" /> },
        { value: 'noise', ariaLabel: 'Noise', label: <IconFieldNoise className="w-[14px] h-[14px]" /> }
      ]
    }
  ];

  if (category === 'distance') {
    schema.push({
      id: 'distanceMode',
      type: 'segmented',
      label: 'Mode',
      icon: <IconMode className="w-[14px] h-[14px]" />,
      variant: 'accent',
      value: (s) => s.fieldType,
      onChange: (s) => (val: any) => s.setFieldType(val),
      options: [
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconDistanceHollow className="w-[18px] h-[18px]"/><span className="text-ds-ui">Hollow</span></div>, value: 'distance-euclidean' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconDistanceSpread className="w-[18px] h-[18px]"/><span className="text-ds-ui">Spread</span></div>, value: 'distance-manhattan' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconDistanceFull className="w-[18px] h-[18px]"/><span className="text-ds-ui">Full</span></div>, value: 'distance-chebyshev' }
      ]
    });
  } else if (category === 'directional') {
    schema.push({
      id: 'directionalMode',
      type: 'segmented',
      label: 'Mode',
      icon: <IconMode className="w-[14px] h-[14px]" />,
      variant: 'accent',
      value: (s) => s.fieldType,
      onChange: (s) => (val: any) => s.setFieldType(val),
      options: [
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconDirectionalRow className="w-[18px] h-[18px]"/><span className="text-ds-ui">Row</span></div>, value: 'directional-row' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconDirectionalColumn className="w-[18px] h-[18px]"/><span className="text-ds-ui">Column</span></div>, value: 'directional-col' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconDirectionalDiagonal className="w-[18px] h-[18px]"/><span className="text-ds-ui">Diagonal</span></div>, value: 'directional-diagonal' }
      ]
    });
  } else if (category === 'radial') {
    schema.push({
      id: 'radialMode',
      type: 'segmented',
      label: 'Mode',
      icon: <IconMode className="w-[14px] h-[14px]" />,
      variant: 'accent',
      value: (s) => s.fieldType,
      onChange: (s) => (val: any) => s.setFieldType(val),
      options: [
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconRadialRadius className="w-[18px] h-[18px]"/><span className="text-ds-ui">Radius</span></div>, value: 'radial-distance' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconRadialAngle className="w-[18px] h-[18px]"/><span className="text-ds-ui">Angle</span></div>, value: 'radial-angle' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconRadialEdge className="w-[18px] h-[18px]"/><span className="text-ds-ui">Edge</span></div>, value: 'radial-tangent' }
      ]
    });
  } else if (category === 'noise') {
    schema.push({
      id: 'noiseMode',
      type: 'segmented',
      label: 'Mode',
      icon: <IconMode className="w-[14px] h-[14px]" />,
      variant: 'accent',
      value: (s) => s.fieldType,
      onChange: (s) => (val: any) => s.setFieldType(val),
      options: [
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconNoiseFlow className="w-[18px] h-[18px]"/><span className="text-ds-ui">Flow</span></div>, value: 'flow-noise' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconNoiseWave className="w-[18px] h-[18px]"/><span className="text-ds-ui">Wave</span></div>, value: 'wave-noise' },
        { label: <div className="flex flex-col items-center gap-[8px] py-[2px] h-auto w-full justify-center"><IconNoiseTurb className="w-[18px] h-[18px]"/><span className="text-ds-ui">Turb</span></div>, value: 'turbulence-noise' }
      ]
    });

    if (store.fieldType === 'flow-noise') {
      schema.push(
        { id: 'scale', type: 'slider', label: 'Scale', icon: <IconExportScale className="w-[14px] h-[14px]" />, min: 0.1, max: 10, step: 0.1, value: (s) => s.flowNoiseConfig.scale, onChange: (s) => (v) => s.setFlowNoiseConfig({ scale: v }) },
        { id: 'octaves', type: 'slider', label: 'Detail', icon: <IconDetail className="w-[14px] h-[14px]" />, min: 1, max: 8, step: 1, value: (s) => s.flowNoiseConfig.octaves, onChange: (s) => (v) => s.setFlowNoiseConfig({ octaves: v }) },
        { id: 'persistence', type: 'slider', label: 'Intensity', icon: <IconIntensity className="w-[14px] h-[14px]" />, min: 0, max: 1, step: 0.05, value: (s) => s.flowNoiseConfig.persistence, onChange: (s) => (v) => s.setFlowNoiseConfig({ persistence: v }) },
        { id: 'lacunarity', type: 'slider', label: 'Spread', icon: <IconSpread className="w-[14px] h-[14px]" />, min: 1, max: 5, step: 0.1, value: (s) => s.flowNoiseConfig.lacunarity, onChange: (s) => (v) => s.setFlowNoiseConfig({ lacunarity: v }) },
        { id: 'seed', type: 'slider', label: 'Variation', icon: <IconVariation className="w-[14px] h-[14px]" />, min: 0, max: 10, step: 1, value: (s) => s.flowNoiseConfig.seed, onChange: (s) => (v) => s.setFlowNoiseConfig({ seed: v }) }
      );
    } else if (store.fieldType === 'wave-noise') {
      schema.push(
        { id: 'scale', type: 'slider', label: 'Scale', icon: <IconExportScale className="w-[14px] h-[14px]" />, min: 0, max: 1, step: 0.01, value: (s) => s.noiseConfig.scale, onChange: (s) => (v) => s.setNoiseConfig({ scale: v }) },
        { id: 'frequency', type: 'slider', label: 'Frequency', icon: <IconFrequency className="w-[14px] h-[14px]" />, min: 1, max: 20, step: 0.5, value: (s) => s.noiseConfig.frequency, onChange: (s) => (v) => s.setNoiseConfig({ frequency: v }) },
        { id: 'direction', type: 'slider', label: 'Direction', icon: <IconDirection className="w-[14px] h-[14px]" />, min: 0, max: 180, step: 1, value: (s) => s.noiseConfig.direction, onChange: (s) => (v) => s.setNoiseConfig({ direction: v }) },
        { id: 'phase', type: 'slider', label: 'Offset', icon: <IconOffset className="w-[14px] h-[14px]" />, min: 0, max: 1, step: 0.01, value: (s) => s.noiseConfig.phase, onChange: (s) => (v) => s.setNoiseConfig({ phase: v }) }
      );
    } else if (store.fieldType === 'turbulence-noise') {
      schema.push(
        { id: 'complexity', type: 'slider', label: 'Detail', icon: <IconDetail className="w-[14px] h-[14px]" />, min: 1, max: 6, step: 1, value: (s) => s.noiseConfig.complexity, onChange: (s) => (v) => s.setNoiseConfig({ complexity: v }) },
        { id: 'intensity', type: 'slider', label: 'Strength', icon: <IconIntensity className="w-[14px] h-[14px]" />, min: 0, max: 1, step: 0.01, value: (s) => s.noiseConfig.intensity, onChange: (s) => (v) => s.setNoiseConfig({ intensity: v }) },
        { id: 'swirl', type: 'slider', label: 'Distortion', icon: <IconDistortion className="w-[14px] h-[14px]" />, min: 0, max: 1, step: 0.01, value: (s) => s.noiseConfig.swirl, onChange: (s) => (v) => s.setNoiseConfig({ swirl: v }) },
        { id: 'seed', type: 'slider', label: 'Variation', icon: <IconVariation className="w-[14px] h-[14px]" />, min: 0, max: 10, step: 1, value: (s) => s.noiseConfig.seed, onChange: (s) => (v) => s.setNoiseConfig({ seed: v }) }
      );
    }
  }

  // Origin widget appears for non-noise fields!
  if (category !== 'noise') {
    schema.push({
      id: 'originWidget',
      type: 'custom',
      label: 'Origin',
      icon: <IconOrigin className="w-[14px] h-[14px]" />,
      render: () => <OriginPicker />
    });
  }

  return (
    <SidebarSection title="Field">
      <FieldRenderer schema={schema} store={store} />
    </SidebarSection>
  );
}

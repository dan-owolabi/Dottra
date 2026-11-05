import { useEffect, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../../../store';
import type { MarkType } from '../../../core/marks';
import type { CurveType, DashMappingConfig, DashMode } from '../../../core/size';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { FieldRenderer } from '../sidebar/FieldRenderer';
import type { FieldSchema } from '../sidebar/FieldRenderer';
import { Field } from '../ui/layout/Field';
import { FieldGroup } from '../ui/layout/FieldGroup';
import { SegmentedControl } from '../ui/primitives/SegmentedControl';
import { SliderInput } from '../ui/primitives/Slider';
import { Toggle } from '../ui/primitives/Toggle';
import { IconMarks, IconMode, IconEasing, IconSize, IconOpacity, IconQuantize, IconRotation, IconModifierInvert, IconModifierClamp, IconGamma, IconLength, IconThickness, IconSizeMin, IconSizeMax, IconWidth, IconHeight, IconHead, IconTail, IconCaps, IconLineCap } from '../icons';

// Row order follows the v2 Figma marks frames (Dot, Ellipse, Dash, Bar):
// type, mode, size rows, shape rows, rotation, opacity, length/thickness, quantize, cap.
// Shapes the design doesn't cover use the same order with v1's controls and ranges.

const ICON = "w-[14px] h-[14px]";

// v1 MarksControls sets
const HAS_LENGTH = new Set<MarkType>(['dash', 'long-dash', 'bar', 'tapered-bar', 'corner-pair', 'cross']);
const HAS_THICKNESS = new Set<MarkType>(['dash', 'long-dash', 'corner-pair', 'cross']);
const HAS_CAP = new Set<MarkType>(['dash', 'long-dash', 'corner-pair', 'cross']);

const CURVE_OPTIONS: { label: string; value: CurveType }[] = [
  { label: 'Linear', value: 'linear' },
  { label: 'Ease', value: 'ease' },
  { label: 'Power', value: 'power' },
];

type GeometryKey = 'width' | 'height' | 'length' | 'head_size' | 'tail_size' | 'thickness';

// Slider over a geometry multiplier of the current mark, shown as a percentage
const geometryPercent = (key: GeometryKey, label: string, min: number, max: number, rowIcon: ReactNode): FieldSchema => ({
  id: `geometry-${key}`,
  type: 'slider',
  label,
  icon: rowIcon,
  min,
  max,
  value: (s) => Math.round(s.geometryByType[s.markType][key] * 100),
  onChange: (s) => (val: number) => s.setGeometryForType(s.markType, { [key]: val / 100 })
});

const gammaRow = (id: string, value: (s: any) => number, onChange: (s: any) => (v: number) => void): FieldSchema => ({
  id, type: 'slider', label: 'Gamma', icon: <IconGamma className={ICON} />,
  min: 0.1, max: 5, step: 0.1, value, onChange,
});

interface MappingRowProps {
  label: string;
  icon: ReactNode;
  mode: DashMode;
  onMode: (m: DashMode) => void;
  fixed: number;
  onFixed: (v: number) => void;
  config: DashMappingConfig;
  onConfig: (patch: Partial<DashMappingConfig>) => void;
  min: number;
  max: number;
  step?: number;
  /** Store units → slider units (length is a proportion shown as %) */
  scale?: number;
}

/** Length / Thickness: a fixed value, or Min → Max mapped from the field (v1's DashMappingControls) */
function MappingRow({ label, icon, mode, onMode, fixed, onFixed, config, onConfig, min, max, step = 1, scale = 1 }: MappingRowProps) {
  const toUi = (v: number) => Math.round(v * scale * 100) / 100;
  return (
    <Field label={label} icon={icon}>
      <FieldGroup orientation="vertical">
        <SegmentedControl<DashMode> className="w-full" value={mode} onChange={onMode} options={[
          { label: 'Fixed', value: 'fixed' },
          { label: 'Field', value: 'field' },
        ]} />
        {mode === 'fixed' ? (
          <SliderInput className="w-full" aria-label={label} value={toUi(fixed)} min={min} max={max} step={step} onChange={(v) => onFixed(v / scale)} />
        ) : (
          <>
            {(['minVal', 'maxVal'] as const).map((k) => (
              <div key={k} className="flex items-center gap-[6px] w-full">
                <span className="text-ds-caption text-ds-fg-subtle w-[22px] shrink-0">{k === 'minVal' ? 'Min' : 'Max'}</span>
                <SliderInput className="flex-1" aria-label={`${label} ${k === 'minVal' ? 'minimum' : 'maximum'}`} value={toUi(config[k])} min={min} max={max} step={step} onChange={(v) => onConfig({ [k]: v / scale })} />
              </div>
            ))}
            <SegmentedControl<CurveType> className="w-full" value={config.curve} onChange={(curve) => onConfig({ curve })} options={CURVE_OPTIONS} />
            {config.curve === 'power' && (
              <SliderInput className="w-full" aria-label={`${label} gamma`} value={config.gamma} min={0.1} max={5} step={0.1} onChange={(gamma) => onConfig({ gamma })} />
            )}
          </>
        )}
      </FieldGroup>
    </Field>
  );
}

const getMarksSchema = (store: any): FieldSchema[] => {
  const markType: MarkType = store.markType;
  const sizeMode: 'fixed' | 'field' = store.sizeMode;

  const base: FieldSchema[] = [
    {
      id: 'markType',
      type: 'icon-picker',
      label: 'Type',
      icon: <IconMarks className={ICON} />
    },
    {
      id: 'sizeMode',
      type: 'segmented',
      label: 'Mode',
      icon: <IconMode className={ICON} />,
      options: [
        { label: 'Fixed', value: 'fixed' },
        { label: 'Field', value: 'field' }
      ],
      value: (s) => s.sizeMode,
      onChange: (s) => (val: any) => s.setSizeMode(val)
    }
  ];

  const sizeFields: FieldSchema[] =
    sizeMode === 'fixed' ? [
      {
        id: 'sizeConfig',
        type: 'slider',
        label: 'Size',
        icon: <IconSize className={ICON} />,
        min: 1,
        max: 200,
        value: (s) => Math.round(s.sizeConfig.fixedSize * 100),
        onChange: (s) => (val: number) => s.setSizeConfig({ fixedSize: val / 100 })
      }
    ]
    : [
      {
        id: 'curve',
        type: 'segmented',
        label: 'Curve',
        icon: <IconEasing className={ICON} />,
        options: CURVE_OPTIONS,
        value: (s) => s.sizeConfig.sizeCurve,
        onChange: (s) => (val: any) => s.setSizeConfig({ sizeCurve: val })
      },
      ...(store.sizeConfig.sizeCurve === 'power'
        ? [gammaRow('sizePowerGamma', (s) => s.sizeConfig.sizePowerGamma, (s) => (v) => s.setSizeConfig({ sizePowerGamma: v }))]
        : []),
      {
        id: 'minSize',
        type: 'slider',
        label: 'Min size',
        icon: <IconSizeMin className={ICON} />,
        min: 0,
        max: 200,
        value: (s) => Math.round(s.sizeConfig.minSize * 100),
        onChange: (s) => (val: number) => s.setSizeConfig({ minSize: val / 100 })
      },
      {
        id: 'maxSize',
        type: 'slider',
        label: 'Max size',
        icon: <IconSizeMax className={ICON} />,
        min: 0,
        max: 200,
        value: (s) => Math.round(s.sizeConfig.maxSize * 100),
        onChange: (s) => (val: number) => s.setSizeConfig({ maxSize: val / 100 })
      }
    ];

  const shapeFields: FieldSchema[] =
    markType === 'ellipse' || markType === 'pixel' ? [
      geometryPercent('width', 'Width', 10, 200, <IconWidth className={ICON} />),
      geometryPercent('height', 'Height', 10, 200, <IconHeight className={ICON} />)
    ]
    : markType === 'bar' ? [
      geometryPercent('height', 'Height', 5, 100, <IconHeight className={ICON} />)
    ]
    : markType === 'tapered-bar' ? [
      geometryPercent('head_size', 'Head', 1, 100, <IconHead className={ICON} />),
      geometryPercent('tail_size', 'Tail', 0, 100, <IconTail className={ICON} />)
    ]
    : markType === 'stem' ? [
      {
        id: 'stemCapMode',
        type: 'segmented',
        label: 'Caps',
        icon: <IconCaps className={ICON} />,
        options: [
          { label: 'Both', value: 'both' },
          { label: 'Top', value: 'top' },
          { label: 'Bottom', value: 'bottom' },
          { label: 'None', value: 'none' }
        ],
        value: (s) => s.geometryByType.stem.cap_mode ?? 'both',
        onChange: (s) => (val: any) => s.setGeometryForType('stem', { cap_mode: val })
      },
      geometryPercent('thickness', 'Stem width', 2, 50, <IconWidth className={ICON} />),
      geometryPercent('head_size', 'Cap width', 10, 150, <IconWidth className={ICON} />),
      geometryPercent('tail_size', 'Cap height', 2, 50, <IconHeight className={ICON} />)
    ]
    : [];

  // Every mark but Dot can rotate (Dot is rotationally symmetric)
  const rotationFields: FieldSchema[] = markType !== 'dot' ? [
    {
      id: 'rotation',
      type: 'slider',
      label: 'Rotation',
      icon: <IconRotation className={ICON} />,
      min: 0,
      max: 360,
      suffix: '°',
      value: (s) => s.rotation,
      onChange: (s) => (val: number) => s.setRotation(Math.round(val))
    }
  ] : [];

  const opacityField: FieldSchema = {
    id: 'opacity',
    type: 'slider',
    label: 'Opacity',
    icon: <IconOpacity className={ICON} />,
    min: 0,
    max: 100,
    value: (s) => Math.round(s.opacity * 100),
    onChange: (s) => (val: number) => s.setOpacity(val / 100)
  };

  const lineFields: FieldSchema[] = [
    ...(HAS_LENGTH.has(markType) ? [{
      id: 'length',
      type: 'custom' as const,
      label: 'Length',
      render: ({ store: s }: { store: any }) => (
        <MappingRow
          key="length"
          label="Length"
          icon={<IconLength className={ICON} />}
          mode={s.dashLengthMode}
          onMode={s.setDashLengthMode}
          fixed={s.geometryByType[s.markType].length}
          onFixed={(v) => s.setGeometryForType(s.markType, { length: v })}
          config={s.dashLengthConfig}
          onConfig={s.setDashLengthConfig}
          min={10}
          max={200}
          scale={100}
        />
      )
    }] : []),
    ...(HAS_THICKNESS.has(markType) ? [{
      id: 'thickness',
      type: 'custom' as const,
      label: 'Thickness',
      render: ({ store: s }: { store: any }) => (
        <MappingRow
          key="thickness"
          label="Thickness"
          icon={<IconThickness className={ICON} />}
          mode={s.dashThicknessMode}
          onMode={s.setDashThicknessMode}
          fixed={s.geometryByType[s.markType].thickness}
          onFixed={(v) => s.setGeometryForType(s.markType, { thickness: v })}
          config={s.dashThicknessConfig}
          onConfig={s.setDashThicknessConfig}
          min={1}
          max={20}
          step={0.5}
        />
      )
    }] : []),
  ];

  // Field modifiers: only meaningful when size follows the field
  const modifierFields: FieldSchema[] = sizeMode === 'field' ? [
    {
      id: 'quantize',
      type: 'slider',
      label: 'Quantize',
      icon: <IconQuantize className={ICON} />,
      min: 0,
      max: 20,
      value: (s) => s.modifiers.quantize,
      onChange: (s) => (val: number) => s.setModifiers({ quantize: val })
    },
    {
      id: 'invert',
      type: 'toggle',
      label: 'Invert',
      icon: <IconModifierInvert className={ICON} />,
      value: (s) => s.modifiers.invert,
      onChange: (s) => (val: boolean) => s.setModifiers({ invert: val })
    },
    {
      // Clamp keeps field values inside Min–Max and stretches that band to full range.
      // Without the range it would clamp to 0–1, which changes nothing.
      id: 'clamp',
      type: 'custom',
      label: 'Clamp',
      icon: <IconModifierClamp className={ICON} />,
      render: ({ label, icon: rowIcon, store: s }) => (
        <Field key="clamp" label={label} icon={rowIcon}>
          <FieldGroup orientation="vertical">
            <div className="flex w-full justify-end min-h-(--ds-control-h) items-center">
              <Toggle
                aria-label="Clamp"
                checked={s.modifiers.clampEnabled}
                onChange={(on: boolean) => s.setModifiers({ clampEnabled: on })}
              />
            </div>
            {s.modifiers.clampEnabled && (['clampMin', 'clampMax'] as const).map((k) => (
              <div key={k} className="flex items-center gap-[6px] w-full">
                <span className="text-ds-caption text-ds-fg-subtle w-[22px] shrink-0">{k === 'clampMin' ? 'Min' : 'Max'}</span>
                <SliderInput className="flex-1" aria-label={`Clamp ${k === 'clampMin' ? 'minimum' : 'maximum'}`} value={s.modifiers[k]} min={0} max={1} step={0.01}
                  onChange={(v: number) => s.setModifiers({ [k]: v })} />
              </div>
            ))}
          </FieldGroup>
        </Field>
      )
    }
  ] : [];

  const capFields: FieldSchema[] = HAS_CAP.has(markType) ? [
    {
      id: 'cap',
      type: 'segmented',
      label: 'Cap',
      icon: <IconLineCap className={ICON} />,
      options: [
        { label: 'Round', value: 'round' },
        { label: 'Square', value: 'square' },
        { label: 'Butt', value: 'butt' }
      ],
      value: (s) => s.markOptions.cap,
      onChange: (s) => (val: any) => s.setMarkOptions({ cap: val })
    }
  ] : [];

  return [
    ...base,
    ...sizeFields,
    ...shapeFields,
    ...rotationFields,
    opacityField,
    ...lineFields,
    ...modifierFields,
    ...capFields
  ];
};

export function MarksControlsV2() {
  // Only what this section reads: a whole-store subscription re-rendered it on every edit anywhere
  const store = useStore(useShallow((s) => ({
    markType: s.markType, setMarkType: s.setMarkType,
    sizeMode: s.sizeMode, setSizeMode: s.setSizeMode,
    sizeConfig: s.sizeConfig, setSizeConfig: s.setSizeConfig,
    geometryByType: s.geometryByType, setGeometryForType: s.setGeometryForType,
    rotation: s.rotation, setRotation: s.setRotation,
    opacity: s.opacity, setOpacity: s.setOpacity,
    dashLengthMode: s.dashLengthMode, setDashLengthMode: s.setDashLengthMode,
    dashLengthConfig: s.dashLengthConfig, setDashLengthConfig: s.setDashLengthConfig,
    dashThicknessMode: s.dashThicknessMode, setDashThicknessMode: s.setDashThicknessMode,
    dashThicknessConfig: s.dashThicknessConfig, setDashThicknessConfig: s.setDashThicknessConfig,
    modifiers: s.modifiers, setModifiers: s.setModifiers,
    markOptions: s.markOptions, setMarkOptions: s.setMarkOptions,
  })));

  // v2 has no mask or image to measure coverage from, and the renderer counts every cell as
  // fully covered, so Coverage draws exactly like Fixed at its base size. A v1 preset or share
  // link can still arrive in Coverage: switch it to Fixed at the same size (identical render).
  const { sizeMode, sizeConfig, setSizeConfig, setSizeMode } = store;
  useEffect(() => {
    if (sizeMode !== 'coverage') return;
    setSizeConfig({ fixedSize: sizeConfig.coverageBaseSize });
    setSizeMode('fixed');
  }, [sizeMode, sizeConfig.coverageBaseSize, setSizeConfig, setSizeMode]);

  return (
    <SidebarSection title="Marks">
      <FieldRenderer schema={getMarksSchema(store)} store={store} />
    </SidebarSection>
  );
}

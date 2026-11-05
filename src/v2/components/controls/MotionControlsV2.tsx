import { X, Activity, Radio, Waves, ScanLine, Sparkles, RotateCw, Play, Pause } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../../../store';
import type { AnimationType } from '../../../core/motion';
import { SidebarSection } from '../ui/layout/SidebarSection';
import { FieldRenderer } from '../sidebar/FieldRenderer';
import type { FieldSchema } from '../sidebar/FieldRenderer';
import { Field } from '../ui/layout/Field';
import { ListDropdown } from '../ui/primitives/Dropdown';
import { Button } from '../ui/primitives/Button';
import type { ListDropdownOption } from '../ui/primitives/Dropdown';
import { IconMotionType, IconDuration, IconDelayStep, IconAmplitude, IconJitter, IconEasing } from '../icons';

const TYPE_ICON = "w-3 h-3";

// Must match AnimationType in src/core/motion.ts
const ANIMATION_TYPE_OPTIONS: ListDropdownOption[] = [
  { label: 'None', value: 'none', icon: <X className={TYPE_ICON} strokeWidth={1.5} /> },
  { label: 'Pulse', value: 'pulse', icon: <Radio className={TYPE_ICON} strokeWidth={1.5} /> },
  { label: 'Wave', value: 'wave', icon: <Activity className={TYPE_ICON} strokeWidth={1.5} /> },
  { label: 'Ripple', value: 'ripple', icon: <Waves className={TYPE_ICON} strokeWidth={1.5} /> },
  { label: 'Sweep', value: 'sweep', icon: <ScanLine className={TYPE_ICON} strokeWidth={1.5} /> },
  { label: 'Glow', value: 'glow', icon: <Sparkles className={TYPE_ICON} strokeWidth={1.5} /> },
  { label: 'Spiral', value: 'spiral', icon: <RotateCw className={TYPE_ICON} strokeWidth={1.5} /> }
];

const MOTION_SCHEMA: FieldSchema[] = [
  {
    // Playback is the section's first row, a full-width button
    id: 'playback',
    type: 'custom',
    label: 'Playback',
    render: ({ store }) => (
      <Button
        className="w-full"
        aria-pressed={store.isPlaying}
        icon={store.isPlaying
          ? <Pause className="w-[14px] h-[14px]" strokeWidth={1.5} fill="currentColor" />
          : <Play className="w-[14px] h-[14px]" strokeWidth={1.5} fill="currentColor" />}
        onClick={() => store.setIsPlaying(!store.isPlaying)}
      >
        {store.isPlaying ? 'Pause' : 'Play'}
      </Button>
    )
  },
  {
    id: 'animationType',
    type: 'custom',
    label: 'Type',
    icon: <IconMotionType className="w-[14px] h-[14px]" />,
    render: ({ label, icon, store }) => (
      <Field label={label} icon={icon}>
        <ListDropdown
          className="w-full min-w-0"
          aria-label="Motion type"
          value={store.animationType}
          onChange={(v) => store.setAnimationType(v as AnimationType)}
          options={ANIMATION_TYPE_OPTIONS}
        />
      </Field>
    )
  },
  {
    id: 'duration',
    type: 'slider',
    label: 'Duration',
    icon: <IconDuration className="w-[14px] h-[14px]" />,
    min: 0.1,
    max: 10,
    step: 0.1,
    suffix: 's'
  },
  {
    id: 'delayStep',
    type: 'slider',
    label: 'Delay Step',
    icon: <IconDelayStep className="w-[14px] h-[14px]" />,
    min: 0,
    max: 2,
    step: 0.01
  },
  {
    id: 'amplitude',
    type: 'slider',
    label: 'Amplitude',
    icon: <IconAmplitude className="w-[14px] h-[14px]" />,
    min: 0,
    max: 1,
    step: 0.01
  },
  {
    id: 'jitter',
    type: 'slider',
    label: 'Jitter',
    icon: <IconJitter className="w-[14px] h-[14px]" />,
    min: 0,
    max: 5,
    step: 0.1
  },
  {
    id: 'easing',
    type: 'easing-picker',
    label: 'Easing',
    icon: <IconEasing className="w-[14px] h-[14px]" />
  }
];

// Playback and Type; everything after them only shapes an animation
const SETTINGS_FROM = 2;

/**
 * Always open: "None" is a type, so there's no section toggle. With None the timing rows
 * (Duration … Easing) do nothing, so only Playback and Type show. Play/Pause is the first
 * row and also in the canvas toolbar.
 */
export function MotionControlsV2() {
  const store = useStore(useShallow((s) => ({
    isPlaying: s.isPlaying, setIsPlaying: s.setIsPlaying,
    animationType: s.animationType, setAnimationType: s.setAnimationType,
    duration: s.duration, setDuration: s.setDuration,
    delayStep: s.delayStep, setDelayStep: s.setDelayStep,
    amplitude: s.amplitude, setAmplitude: s.setAmplitude,
    jitter: s.jitter, setJitter: s.setJitter,
    easing: s.easing, setEasing: s.setEasing,
  })));
  const schema = store.animationType === 'none' ? MOTION_SCHEMA.slice(0, SETTINGS_FROM) : MOTION_SCHEMA;

  return (
    <SidebarSection title="Motion">
      <FieldRenderer schema={schema} store={store} />
    </SidebarSection>
  );
}

import { useStore } from '../../store';
import type { AnimationType, EasingType } from '../../core/motion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

// ── Shared primitives ─────────────────────────────────────────────────────────

function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
      {children}
    </Label>
  );
}

function PillButton({
  active,
  onClick,
  children,
  className = '',
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Button
      size="xs"
      variant="outline"
      onClick={onClick}
      className={`capitalize ${active
        ? 'border-white/40 bg-white/15 text-white'
        : 'border-white/10 bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5'
      } ${className}`}
    >
      {children}
    </Button>
  );
}

function SliderRow({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <ControlLabel>{label}</ControlLabel>
        <span className="text-xs text-white/40 tabular-nums">{display}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full cursor-pointer accent-white"
      />
    </div>
  );
}

// ── Animation type options ────────────────────────────────────────────────────

const ANIM_TYPES: { type: AnimationType; label: string }[] = [
  { type: 'none',   label: 'None'   },
  { type: 'pulse',  label: 'Pulse'  },
  { type: 'ripple', label: 'Ripple' },
  { type: 'sweep',  label: 'Sweep'  },
  { type: 'wave',   label: 'Wave'   },
  { type: 'glow',   label: 'Glow'   },
  { type: 'spiral', label: 'Spiral' },
];

const EASINGS: { type: EasingType; label: string }[] = [
  { type: 'linear',      label: 'Linear'   },
  { type: 'ease-in',     label: 'Ease In'  },
  { type: 'ease-out',    label: 'Ease Out' },
  { type: 'ease-in-out', label: 'In/Out'   },
];

// ── Main component ────────────────────────────────────────────────────────────

export function MotionControls() {
  const animationType    = useStore((s) => s.animationType);
  const isPlaying        = useStore((s) => s.isPlaying);
  const duration         = useStore((s) => s.duration);
  const delayStep        = useStore((s) => s.delayStep);
  const easing           = useStore((s) => s.easing);
  const amplitude        = useStore((s) => s.amplitude);
  const jitter           = useStore((s) => s.jitter);

  const setAnimationType = useStore((s) => s.setAnimationType);
  const setIsPlaying     = useStore((s) => s.setIsPlaying);
  const setDuration      = useStore((s) => s.setDuration);
  const setDelayStep     = useStore((s) => s.setDelayStep);
  const setEasing        = useStore((s) => s.setEasing);
  const setAmplitude     = useStore((s) => s.setAmplitude);
  const setJitter        = useStore((s) => s.setJitter);

  return (
    <div className="space-y-4">

      {/* Animation type */}
      <div className="space-y-1.5">
        <ControlLabel>Type</ControlLabel>
        <div className="flex flex-wrap gap-1">
          {ANIM_TYPES.map(({ type, label }) => (
            <PillButton
              key={type}
              active={animationType === type}
              onClick={() => setAnimationType(type)}
            >
              {label}
            </PillButton>
          ))}
        </div>
      </div>

      {/* Play / Pause */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsPlaying(!isPlaying)}
        className={`w-full ${isPlaying
          ? 'border-white/40 bg-white/15 text-white'
          : 'border-white/10 bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5'
        }`}
      >
        {isPlaying ? '⏸ Pause' : '▶ Play'}
      </Button>

      {/* Duration */}
      <SliderRow
        label="Duration"
        value={duration}
        display={`${duration.toFixed(1)} s`}
        min={0.1} max={5.0} step={0.1}
        onChange={setDuration}
      />

      {/* Delay step */}
      <SliderRow
        label="Delay Step"
        value={delayStep}
        display={delayStep.toFixed(2)}
        min={0} max={0.5} step={0.01}
        onChange={setDelayStep}
      />

      {/* Easing */}
      <div className="space-y-1.5">
        <ControlLabel>Easing</ControlLabel>
        <div className="flex flex-wrap gap-1">
          {EASINGS.map(({ type, label }) => (
            <PillButton
              key={type}
              active={easing === type}
              onClick={() => setEasing(type)}
            >
              {label}
            </PillButton>
          ))}
        </div>
      </div>

      {/* Amplitude */}
      <SliderRow
        label="Amplitude"
        value={amplitude}
        display={amplitude.toFixed(2)}
        min={0} max={1} step={0.01}
        onChange={setAmplitude}
      />

      {/* Jitter */}
      <SliderRow
        label="Jitter"
        value={jitter}
        display={jitter.toFixed(2)}
        min={0} max={1} step={0.01}
        onChange={setJitter}
      />

    </div>
  );
}

import { useStore } from '../../store';
import type { RepeatMode } from '../../core/repeat';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

const REPEAT_MODES: { mode: RepeatMode; label: string }[] = [
  { mode: 'none',     label: 'None'     },
  { mode: 'row',      label: 'Row'      },
  { mode: 'column',   label: 'Col'      },
  { mode: 'radial',   label: 'Radial'   },
  { mode: 'ring',     label: 'Ring'     },
  { mode: 'diagonal', label: 'Diag'     },
];

function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
      {children}
    </Label>
  );
}

function SliderRow({
  label,
  readout,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  readout: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <ControlLabel>{label}</ControlLabel>
        <span className="text-xs text-white/50 tabular-nums">{readout}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full cursor-pointer accent-white"
      />
    </div>
  );
}

export function RepeatControls() {
  const repeatConfig  = useStore((s) => s.repeatConfig);
  const setRepeatConfig = useStore((s) => s.setRepeatConfig);

  const { mode, count, spacing, offset } = repeatConfig;

  return (
    <div className="space-y-3">
      {/* Mode selector */}
      <div className="space-y-1.5">
        <ControlLabel>Mode</ControlLabel>
        <div className="flex flex-wrap gap-1">
          {REPEAT_MODES.map(({ mode: m, label }) => (
            <Button
              key={m}
              size="xs"
              variant="outline"
              onClick={() => setRepeatConfig({ mode: m })}
              className={
                mode === m
                  ? 'border-white/40 bg-white/15 text-white capitalize'
                  : 'border-white/10 bg-transparent text-white/40 hover:text-white capitalize'
              }
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      {/* Count / spacing / offset — only when mode ≠ none */}
      {mode !== 'none' && (
        <>
          <SliderRow
            label="Count"
            readout={String(count)}
            min={2}
            max={24}
            step={1}
            value={count}
            onChange={(v) => setRepeatConfig({ count: v })}
          />
          <SliderRow
            label="Spacing"
            readout={`${spacing}px`}
            min={1}
            max={80}
            step={1}
            value={spacing}
            onChange={(v) => setRepeatConfig({ spacing: v })}
          />
          <SliderRow
            label="Offset"
            readout={`${offset}px`}
            min={-40}
            max={40}
            step={1}
            value={offset}
            onChange={(v) => setRepeatConfig({ offset: v })}
          />
        </>
      )}
    </div>
  );
}

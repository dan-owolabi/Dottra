// Shape-intrinsic geometry controls.
// Shows only the fields that are meaningful for the current mark type.
// Width/height for ellipse+pixel; head/tail for tapered-bar; cap controls for stem.
// Length and thickness are handled by DashMappingControls in MarksControls.

import { useStore } from '../../store';
import type { MarkType } from '../../core/marks';
import type { MarkGeometryConfig } from '../../store/slices/geometry';
import { Label } from '@/components/ui/label';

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

const CAP_MODES = ['both', 'top', 'bottom', 'none'] as const;
type CapMode = MarkGeometryConfig['cap_mode'];

// Mark types that have extra geometry controls beyond base_scale
const GEOMETRY_MARKS = new Set<MarkType>(['ellipse', 'pixel', 'bar', 'tapered-bar', 'stem']);

export function GeometryControls() {
  const markType          = useStore((s) => s.markType);
  const geom              = useStore((s) => s.geometryByType[s.markType]);
  const setGeometryForType = useStore((s) => s.setGeometryForType);

  if (!GEOMETRY_MARKS.has(markType)) return null;

  const set = (patch: Parameters<typeof setGeometryForType>[1]) =>
    setGeometryForType(markType, patch);

  return (
    <div className="space-y-3 border-t border-white/[0.06] pt-3">

      {(markType === 'ellipse' || markType === 'pixel') && (
        <>
          <SliderRow
            label="Width ×"
            readout={geom.width.toFixed(2)}
            min={0.1} max={2.0} step={0.01}
            value={geom.width}
            onChange={(v) => set({ width: v })}
          />
          <SliderRow
            label="Height ×"
            readout={geom.height.toFixed(2)}
            min={0.1} max={2.0} step={0.01}
            value={geom.height}
            onChange={(v) => set({ height: v })}
          />
        </>
      )}

      {markType === 'bar' && (
        <SliderRow
          label="Height ×"
          readout={geom.height.toFixed(2)}
          min={0.05} max={1.0} step={0.01}
          value={geom.height}
          onChange={(v) => set({ height: v })}
        />
      )}

      {markType === 'tapered-bar' && (
        <>
          <SliderRow
            label="Head ×"
            readout={geom.head_size.toFixed(2)}
            min={0.01} max={1.0} step={0.01}
            value={geom.head_size}
            onChange={(v) => set({ head_size: v })}
          />
          <SliderRow
            label="Tail ×"
            readout={geom.tail_size.toFixed(2)}
            min={0.0} max={1.0} step={0.01}
            value={geom.tail_size}
            onChange={(v) => set({ tail_size: v })}
          />
        </>
      )}

      {markType === 'stem' && (
        <>
          {/* Cap Mode */}
          <div className="space-y-1.5">
            <ControlLabel>Cap Mode</ControlLabel>
            <div className="flex gap-1 flex-wrap">
              {CAP_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => set({ cap_mode: mode as CapMode })}
                  className={`px-2 py-0.5 text-[11px] rounded transition-colors capitalize ${
                    (geom.cap_mode ?? 'both') === mode
                      ? 'bg-white/15 text-white'
                      : 'text-white/40 hover:text-white/70'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
          {/* Stem Width — proportion of base_scale */}
          <SliderRow
            label="Stem Width ×"
            readout={geom.thickness.toFixed(2)}
            min={0.02} max={0.5} step={0.01}
            value={geom.thickness}
            onChange={(v) => set({ thickness: v })}
          />
          {/* Cap Width — proportion of base_scale */}
          <SliderRow
            label="Cap Width ×"
            readout={geom.head_size.toFixed(2)}
            min={0.1} max={1.5} step={0.01}
            value={geom.head_size}
            onChange={(v) => set({ head_size: v })}
          />
          {/* Cap Height — proportion of base_scale */}
          <SliderRow
            label="Cap Height ×"
            readout={geom.tail_size.toFixed(2)}
            min={0.02} max={0.5} step={0.01}
            value={geom.tail_size}
            onChange={(v) => set({ tail_size: v })}
          />
        </>
      )}

    </div>
  );
}

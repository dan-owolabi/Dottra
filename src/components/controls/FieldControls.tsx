import { useStore } from '../../store';
import type { FieldType } from '../../core/field';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

// ── Field type definitions ────────────────────────────────────────────────

const FIELD_GROUPS: { group: string; types: { type: FieldType; label: string }[] }[] = [
  {
    group: 'Distance',
    types: [
      { type: 'distance-euclidean', label: 'Euclidean' },
      { type: 'distance-manhattan', label: 'Manhattan' },
      { type: 'distance-chebyshev', label: 'Chebyshev' },
    ],
  },
  {
    group: 'Directional',
    types: [
      { type: 'directional-row',      label: 'Row'      },
      { type: 'directional-col',      label: 'Column'   },
      { type: 'directional-diagonal', label: 'Diagonal' },
    ],
  },
  {
    group: 'Radial',
    types: [
      { type: 'radial-distance', label: 'Distance' },
      { type: 'radial-angle',    label: 'Angle'    },
      { type: 'radial-tangent',  label: 'Tangent'  },
    ],
  },
  {
    group: 'Noise',
    types: [
      { type: 'flow-noise',        label: 'Flow'        },
      { type: 'grain-noise',       label: 'Grain'       },
      { type: 'wave-noise',        label: 'Wave'        },
      { type: 'turbulence-noise',  label: 'Turbulence'  },
    ],
  },
];

const ORIGIN_PRESETS: { label: string; x: number; y: number }[] = [
  { label: 'Ctr', x: 0.5, y: 0.5 },
  { label: 'TL',  x: 0,   y: 0   },
  { label: 'TR',  x: 1,   y: 0   },
  { label: 'BL',  x: 0,   y: 1   },
  { label: 'BR',  x: 1,   y: 1   },
];

// ── Shared primitives ─────────────────────────────────────────────────────

function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
      {children}
    </Label>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] uppercase tracking-widest text-white/25 font-medium">
      {children}
    </span>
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
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">{label}</Label>
        <span className="text-xs text-white/40 tabular-nums">{display ?? value}</span>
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

// ── Main component ────────────────────────────────────────────────────────

export function FieldControls() {
  const fieldType         = useStore((s) => s.fieldType);
  const origin            = useStore((s) => s.origin);
  const modifiers         = useStore((s) => s.modifiers);
  const setOriginMode     = useStore((s) => s.setOriginMode);
  const flowNoiseConfig   = useStore((s) => s.flowNoiseConfig);
  const noiseConfig       = useStore((s) => s.noiseConfig);
  const fieldComputeSlow  = useStore((s) => s.fieldComputeSlow);
  const attractors        = useStore((s) => s.attractors);
  const movingAttractorId = useStore((s) => s.movingAttractorId);

  const setFieldType         = useStore((s) => s.setFieldType);
  const setOrigin            = useStore((s) => s.setOrigin);
  const setModifiers         = useStore((s) => s.setModifiers);
  const setSetOriginMode     = useStore((s) => s.setSetOriginMode);
  const setFlowNoiseConfig   = useStore((s) => s.setFlowNoiseConfig);
  const setNoiseConfig       = useStore((s) => s.setNoiseConfig);
  const addAttractor         = useStore((s) => s.addAttractor);
  const updateAttractor      = useStore((s) => s.updateAttractor);
  const removeAttractor      = useStore((s) => s.removeAttractor);
  const setMovingAttractorId = useStore((s) => s.setMovingAttractorId);

  const isFlowNoise  = fieldType === 'flow-noise';
  const isGrainNoise = fieldType === 'grain-noise';
  const isWaveNoise  = fieldType === 'wave-noise';
  const isTurbulence = fieldType === 'turbulence-noise';

  return (
    <div className="space-y-4">

      {/* Field type selector — grouped */}
      <div className="space-y-2">
        {FIELD_GROUPS.map(({ group, types }) => (
          <div key={group} className="space-y-1">
            <GroupLabel>{group}</GroupLabel>
            <div className="flex flex-wrap gap-1">
              {types.map(({ type, label }) => (
                <PillButton
                  key={type}
                  active={fieldType === type}
                  onClick={() => setFieldType(type)}
                >
                  {label}
                </PillButton>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Flow Noise Params */}
      {isFlowNoise && (
        <div className="space-y-2 pl-2 border-l border-amber-500/30">
          <ControlLabel>Noise Params</ControlLabel>
          <div className="space-y-2">
            <SliderRow
              label="Scale"
              value={flowNoiseConfig.scale}
              min={0.5}
              max={10}
              step={0.1}
              display={flowNoiseConfig.scale.toFixed(1)}
              onChange={(v) => setFlowNoiseConfig({ scale: v })}
            />
            <SliderRow
              label="Octaves"
              value={flowNoiseConfig.octaves}
              min={1}
              max={8}
              step={1}
              onChange={(v) => setFlowNoiseConfig({ octaves: Math.round(v) })}
            />
            <SliderRow
              label="Persistence"
              value={flowNoiseConfig.persistence}
              min={0.1}
              max={0.9}
              step={0.05}
              display={flowNoiseConfig.persistence.toFixed(2)}
              onChange={(v) => setFlowNoiseConfig({ persistence: v })}
            />
            <SliderRow
              label="Lacunarity"
              value={flowNoiseConfig.lacunarity}
              min={1}
              max={4}
              step={0.1}
              display={flowNoiseConfig.lacunarity.toFixed(1)}
              onChange={(v) => setFlowNoiseConfig({ lacunarity: v })}
            />
            <SliderRow
              label="Seed"
              value={flowNoiseConfig.seed}
              min={0}
              max={99}
              step={1}
              onChange={(v) => setFlowNoiseConfig({ seed: Math.round(v) })}
            />
          </div>
        </div>
      )}

      {/* Grain Noise Params */}
      {isGrainNoise && (
        <div className="space-y-2 pl-2 border-l border-amber-500/30">
          <ControlLabel>Grain Params</ControlLabel>
          {fieldComputeSlow && (
            <p className="text-[10px] text-amber-400/70">Field computation &gt;50ms — try reducing grid size</p>
          )}
          <div className="space-y-2">
            <SliderRow label="Strength" value={noiseConfig.strength} min={0} max={1} step={0.01}
              display={noiseConfig.strength.toFixed(2)} onChange={(v) => setNoiseConfig({ strength: v })} />
            <SliderRow label="Scale" value={noiseConfig.scale} min={0} max={1} step={0.01}
              display={noiseConfig.scale.toFixed(2)} onChange={(v) => setNoiseConfig({ scale: v })} />
            <SliderRow label="Density" value={noiseConfig.density} min={0} max={1} step={0.01}
              display={noiseConfig.density.toFixed(2)} onChange={(v) => setNoiseConfig({ density: v })} />
            <SliderRow label="Spread" value={noiseConfig.spread} min={0} max={1} step={0.01}
              display={noiseConfig.spread.toFixed(2)} onChange={(v) => setNoiseConfig({ spread: v })} />
            <SliderRow label="Seed" value={noiseConfig.seed} min={0} max={99} step={1}
              onChange={(v) => setNoiseConfig({ seed: Math.round(v) })} />
          </div>
        </div>
      )}

      {/* Wave Noise Params */}
      {isWaveNoise && (
        <div className="space-y-2 pl-2 border-l border-amber-500/30">
          <ControlLabel>Wave Params</ControlLabel>
          {fieldComputeSlow && (
            <p className="text-[10px] text-amber-400/70">Field computation &gt;50ms — try reducing grid size</p>
          )}
          <div className="space-y-2">
            <SliderRow label="Strength" value={noiseConfig.strength} min={0} max={1} step={0.01}
              display={noiseConfig.strength.toFixed(2)} onChange={(v) => setNoiseConfig({ strength: v })} />
            <SliderRow label="Scale" value={noiseConfig.scale} min={0} max={1} step={0.01}
              display={noiseConfig.scale.toFixed(2)} onChange={(v) => setNoiseConfig({ scale: v })} />
            <SliderRow label="Frequency" value={noiseConfig.frequency} min={1} max={20} step={0.5}
              display={noiseConfig.frequency.toFixed(1)} onChange={(v) => setNoiseConfig({ frequency: v })} />
            <SliderRow label="Direction" value={noiseConfig.direction} min={0} max={180} step={1}
              display={`${Math.round(noiseConfig.direction)}°`} onChange={(v) => setNoiseConfig({ direction: v })} />
            <SliderRow label="Phase" value={noiseConfig.phase} min={0} max={1} step={0.01}
              display={noiseConfig.phase.toFixed(2)} onChange={(v) => setNoiseConfig({ phase: v })} />
          </div>
        </div>
      )}

      {/* Turbulence Noise Params */}
      {isTurbulence && (
        <div className="space-y-2 pl-2 border-l border-amber-500/30">
          <ControlLabel>Turbulence Params</ControlLabel>
          {fieldComputeSlow && (
            <p className="text-[10px] text-amber-400/70">Field computation &gt;50ms — try reducing grid size</p>
          )}
          <div className="space-y-2">
            <SliderRow label="Strength" value={noiseConfig.strength} min={0} max={1} step={0.01}
              display={noiseConfig.strength.toFixed(2)} onChange={(v) => setNoiseConfig({ strength: v })} />
            <SliderRow label="Scale" value={noiseConfig.scale} min={0} max={1} step={0.01}
              display={noiseConfig.scale.toFixed(2)} onChange={(v) => setNoiseConfig({ scale: v })} />
            <SliderRow label="Intensity" value={noiseConfig.intensity} min={0} max={1} step={0.01}
              display={noiseConfig.intensity.toFixed(2)} onChange={(v) => setNoiseConfig({ intensity: v })} />
            <SliderRow label="Complexity" value={noiseConfig.complexity} min={1} max={6} step={1}
              display={`${Math.round(noiseConfig.complexity)}`} onChange={(v) => setNoiseConfig({ complexity: Math.round(v) })} />
            <SliderRow label="Swirl" value={noiseConfig.swirl} min={0} max={1} step={0.01}
              display={noiseConfig.swirl.toFixed(2)} onChange={(v) => setNoiseConfig({ swirl: v })} />
            <SliderRow label="Seed" value={noiseConfig.seed} min={0} max={99} step={1}
              onChange={(v) => setNoiseConfig({ seed: Math.round(v) })} />
          </div>
        </div>
      )}

      {/* Origin */}
      <div className="space-y-1.5">
        <ControlLabel>Origin</ControlLabel>
        <div className="flex flex-wrap gap-1">
          {ORIGIN_PRESETS.map(({ label, x, y }) => (
            <PillButton
              key={label}
              active={Math.abs(origin.x - x) < 0.01 && Math.abs(origin.y - y) < 0.01 && !setOriginMode}
              onClick={() => { setOrigin({ x, y }); setSetOriginMode(false); }}
            >
              {label}
            </PillButton>
          ))}
          <PillButton
            active={setOriginMode}
            onClick={() => setSetOriginMode(!setOriginMode)}
            className={setOriginMode ? 'border-amber-500/60 bg-amber-500/20 text-amber-400' : ''}
          >
            {setOriginMode ? 'Click canvas…' : 'Custom'}
          </PillButton>
        </div>
        <div className="text-[10px] text-white/25 tabular-nums">
          {origin.x.toFixed(2)}, {origin.y.toFixed(2)}
        </div>
      </div>

      {/* Modifiers */}
      <div className="space-y-3">
        <ControlLabel>Modifiers</ControlLabel>

        {/* Invert */}
        <div className="flex items-center gap-2">
          <PillButton
            active={modifiers.invert}
            onClick={() => setModifiers({ invert: !modifiers.invert })}
          >
            Invert
          </PillButton>
        </div>

        {/* Clamp */}
        <div className="space-y-2">
          <PillButton
            active={modifiers.clampEnabled}
            onClick={() => setModifiers({ clampEnabled: !modifiers.clampEnabled })}
          >
            Clamp
          </PillButton>

          {modifiers.clampEnabled && (
            <div className="space-y-2 pl-2 border-l border-white/[0.06]">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Min</Label>
                  <span className="text-xs text-white/40 tabular-nums">{modifiers.clampMin.toFixed(2)}</span>
                </div>
                <input
                  type="range" min={0} max={1} step={0.01}
                  value={modifiers.clampMin}
                  onChange={(e) => setModifiers({ clampMin: parseFloat(e.target.value) })}
                  className="w-full cursor-pointer accent-white"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Max</Label>
                  <span className="text-xs text-white/40 tabular-nums">{modifiers.clampMax.toFixed(2)}</span>
                </div>
                <input
                  type="range" min={0} max={1} step={0.01}
                  value={modifiers.clampMax}
                  onChange={(e) => setModifiers({ clampMax: parseFloat(e.target.value) })}
                  className="w-full cursor-pointer accent-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Quantize */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <ControlLabel>Quantize</ControlLabel>
            <span className="text-xs text-white/40 tabular-nums">
              {modifiers.quantize === 0 ? 'Off' : `${modifiers.quantize} bands`}
            </span>
          </div>
          <input
            type="range" min={0} max={32} step={1}
            value={modifiers.quantize}
            onChange={(e) => setModifiers({ quantize: parseInt(e.target.value, 10) })}
            className="w-full cursor-pointer accent-white"
          />
        </div>
      </div>

      {/* Attractors */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <ControlLabel>Attractors</ControlLabel>
          <Button
            size="xs"
            variant="outline"
            onClick={addAttractor}
            className="border-white/10 bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5"
          >
            + Add
          </Button>
        </div>

        {attractors.length === 0 ? (
          <p className="text-[10px] text-white/20 italic">No attractors. Add one to warp the field.</p>
        ) : (
          <div className="space-y-3">
            {attractors.map((att, i) => {
              const isMoving = movingAttractorId === att.id;
              return (
                <div key={att.id} className="space-y-1.5 pl-2 border-l border-white/[0.06]">
                  {/* Header row */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest text-white/25 font-medium">
                      #{i + 1} — {att.x.toFixed(2)}, {att.y.toFixed(2)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => setMovingAttractorId(isMoving ? null : att.id)}
                        className={`${isMoving
                          ? 'border-amber-500/60 bg-amber-500/20 text-amber-400'
                          : 'border-white/10 bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5'
                        }`}
                      >
                        {isMoving ? 'Click canvas…' : 'Move'}
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => removeAttractor(att.id)}
                        className="border-white/10 bg-transparent text-white/30 hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10"
                      >
                        ✕
                      </Button>
                    </div>
                  </div>

                  {/* Strength */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Strength</Label>
                      <span className="text-xs text-white/40 tabular-nums">
                        {att.strength > 0 ? '+' : ''}{att.strength.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={att.strength}
                      onChange={(e) => updateAttractor(att.id, { strength: parseFloat(e.target.value) })}
                      className="w-full cursor-pointer accent-amber-400"
                    />
                  </div>

                  {/* Radius */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] uppercase tracking-widest text-white/30 leading-none">Radius</Label>
                      <span className="text-xs text-white/40 tabular-nums">{att.radius.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={att.radius}
                      onChange={(e) => updateAttractor(att.id, { radius: parseFloat(e.target.value) })}
                      className="w-full cursor-pointer accent-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}

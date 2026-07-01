import { useStore } from '../../store';
import type { ColorMappingMode } from '../../store/slices/color';

// ── Reusable sub-components ─────────────────────────────────────────────────

function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1.5">
      {children}
    </div>
  );
}

function PillButton({
  active, onClick, children,
}: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-2.5 py-1 rounded text-[11px] uppercase tracking-widest transition-colors ${
        active
          ? 'bg-white/[0.14] text-white/90'
          : 'bg-white/[0.04] text-white/40 hover:text-white/70'
      }`}
    >
      {children}
    </button>
  );
}

// ── Color swatch + native input combo ───────────────────────────────────────

function ColorPicker({
  value, onChange, label,
}: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-[10px] uppercase tracking-widest text-white/30 flex-1">{label}</label>
      <div className="relative flex items-center gap-1.5">
        {/* Native color input hidden behind a swatch */}
        <label className="relative cursor-pointer">
          <span
            className="block w-6 h-6 rounded border border-white/[0.12]"
            style={{ backgroundColor: value }}
          />
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
          />
        </label>
        {/* Hex text input */}
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const v = e.target.value;
            if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v);
          }}
          maxLength={7}
          className="w-20 bg-white/[0.04] border border-white/[0.08] rounded px-2 py-1 text-xs text-white/70 font-mono outline-none focus:border-white/20"
        />
      </div>
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export function ColorControls() {
  // Fine-grained selectors
  const mappingMode       = useStore((s) => s.mappingMode);
  const primaryColor      = useStore((s) => s.primaryColor);
  const backgroundColor   = useStore((s) => s.backgroundColor);
  const gradient          = useStore((s) => s.gradient);
  const paletteStops      = useStore((s) => s.paletteStops);
  const glowEnabled       = useStore((s) => s.glowEnabled);
  const glowStrength      = useStore((s) => s.glowStrength);
  const blurAmount        = useStore((s) => s.blurAmount);
  const rendererMode      = useStore((s) => s.rendererMode);

  const {
    setMappingMode, setPrimaryColor, setBackgroundColor,
    setGradient, setPaletteStops,
    setGlowEnabled, setGlowStrength, setBlurAmount,
  } = useStore.getState();

  const isPerfMode = rendererMode === 'performance';

  // ── Mode selector ──────────────────────────────────────────────────────────
  const modes: { id: ColorMappingMode; label: string }[] = [
    { id: 'solid',          label: 'Solid'    },
    { id: 'field-gradient', label: 'Gradient' },
    { id: 'palette-steps',  label: 'Palette'  },
  ];

  // ── Gradient helpers ───────────────────────────────────────────────────────
  const gradientStart = gradient[0]?.color ?? '#000000';
  const gradientEnd   = gradient[gradient.length - 1]?.color ?? '#ffffff';

  function setGradientStart(color: string) {
    const stops = [...gradient];
    stops[0] = { ...stops[0], color };
    setGradient(stops);
  }
  function setGradientEnd(color: string) {
    const stops = [...gradient];
    stops[stops.length - 1] = { ...stops[stops.length - 1], color };
    setGradient(stops);
  }

  // ── Palette helpers ────────────────────────────────────────────────────────
  function updateStop(index: number, color: string) {
    const stops = [...paletteStops];
    stops[index] = color;
    setPaletteStops(stops);
  }
  function addStop() {
    if (paletteStops.length >= 8) return;
    setPaletteStops([...paletteStops, '#ffffff']);
  }
  function removeStop(index: number) {
    if (paletteStops.length <= 1) return;
    setPaletteStops(paletteStops.filter((_, i) => i !== index));
  }
  function moveStopUp(index: number) {
    if (index === 0) return;
    const stops = [...paletteStops];
    [stops[index - 1], stops[index]] = [stops[index], stops[index - 1]];
    setPaletteStops(stops);
  }
  function moveStopDown(index: number) {
    if (index === paletteStops.length - 1) return;
    const stops = [...paletteStops];
    [stops[index], stops[index + 1]] = [stops[index + 1], stops[index]];
    setPaletteStops(stops);
  }

  return (
    <div className="space-y-4">

      {/* Mode selector */}
      <div>
        <ControlLabel>Mode</ControlLabel>
        <div className="flex gap-1.5 flex-wrap">
          {modes.map((m) => (
            <PillButton
              key={m.id}
              active={mappingMode === m.id}
              onClick={() => setMappingMode(m.id)}
            >
              {m.label}
            </PillButton>
          ))}
        </div>
      </div>

      {/* Primary + background color pickers — always visible */}
      <div className="space-y-2">
        <ColorPicker
          label="Mark color"
          value={primaryColor}
          onChange={setPrimaryColor}
        />
        <ColorPicker
          label="Background"
          value={backgroundColor}
          onChange={setBackgroundColor}
        />
      </div>

      {/* Field-gradient controls */}
      {mappingMode === 'field-gradient' && (
        <div className="space-y-2">
          <ControlLabel>Gradient</ControlLabel>
          <ColorPicker
            label="Start (field 0)"
            value={gradientStart}
            onChange={setGradientStart}
          />
          <ColorPicker
            label="End (field 1)"
            value={gradientEnd}
            onChange={setGradientEnd}
          />
        </div>
      )}

      {/* Palette-steps controls */}
      {mappingMode === 'palette-steps' && (
        <div>
          <ControlLabel>Color stops ({paletteStops.length}/8)</ControlLabel>
          <div className="space-y-1.5">
            {paletteStops.map((stop, i) => (
              <div key={i} className="flex items-center gap-1.5">
                {/* Swatch + color input */}
                <label className="relative cursor-pointer shrink-0">
                  <span
                    className="block w-6 h-6 rounded border border-white/[0.12]"
                    style={{ backgroundColor: stop }}
                  />
                  <input
                    type="color"
                    value={stop}
                    onChange={(e) => updateStop(i, e.target.value)}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
                <input
                  type="text"
                  value={stop}
                  onChange={(e) => {
                    if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) updateStop(i, e.target.value);
                  }}
                  maxLength={7}
                  className="w-20 bg-white/[0.04] border border-white/[0.08] rounded px-2 py-1 text-xs text-white/70 font-mono outline-none focus:border-white/20"
                />
                {/* Reorder + remove */}
                <div className="flex gap-0.5 ml-auto">
                  <button
                    onClick={() => moveStopUp(i)}
                    disabled={i === 0}
                    className="w-5 h-5 flex items-center justify-center text-white/30 hover:text-white/70 disabled:opacity-20 text-xs"
                    title="Move up"
                  >↑</button>
                  <button
                    onClick={() => moveStopDown(i)}
                    disabled={i === paletteStops.length - 1}
                    className="w-5 h-5 flex items-center justify-center text-white/30 hover:text-white/70 disabled:opacity-20 text-xs"
                    title="Move down"
                  >↓</button>
                  <button
                    onClick={() => removeStop(i)}
                    disabled={paletteStops.length <= 1}
                    className="w-5 h-5 flex items-center justify-center text-white/20 hover:text-red-400 disabled:opacity-20 text-xs"
                    title="Remove stop"
                  >✕</button>
                </div>
              </div>
            ))}
          </div>
          {paletteStops.length < 8 && (
            <button
              onClick={addStop}
              className="mt-2 text-[11px] uppercase tracking-widest text-white/30 hover:text-white/60 transition-colors"
            >
              + Add stop
            </button>
          )}
        </div>
      )}

      {/* Effects */}
      <div className="space-y-3 pt-1">
        <div className="text-[10px] uppercase tracking-widest text-white/30">Effects</div>

        {isPerfMode && (
          <div className="text-[10px] text-amber-400/80 leading-relaxed">
            Effects disabled in Performance mode
          </div>
        )}

        {/* Glow */}
        <div className={isPerfMode ? 'opacity-30 pointer-events-none' : ''}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] uppercase tracking-widest text-white/30">Glow</span>
            <button
              onClick={() => setGlowEnabled(!glowEnabled)}
              className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-widest transition-colors ${
                glowEnabled
                  ? 'bg-white/[0.12] text-white/80'
                  : 'bg-white/[0.04] text-white/30 hover:text-white/60'
              }`}
            >
              {glowEnabled ? 'On' : 'Off'}
            </button>
          </div>
          {glowEnabled && (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={0.5}
                  value={glowStrength}
                  onChange={(e) => setGlowStrength(Number(e.target.value))}
                  className="flex-1 h-1 accent-white/60"
                />
                <span className="text-[11px] tabular-nums text-white/40 w-8 text-right">
                  {glowStrength}px
                </span>
              </div>
              {glowStrength > 15 && (
                <p className="text-[10px] text-amber-400/80">High glow may affect performance</p>
              )}
            </div>
          )}
        </div>

        {/* Blur */}
        <div className={isPerfMode ? 'opacity-30 pointer-events-none' : ''}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] uppercase tracking-widest text-white/30">Blur</span>
            <span className="text-[11px] tabular-nums text-white/40">{blurAmount}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={10}
            step={0.5}
            value={blurAmount}
            onChange={(e) => setBlurAmount(Number(e.target.value))}
            className="w-full h-1 accent-white/60"
          />
          {blurAmount > 8 && (
            <p className="text-[10px] text-amber-400/80 mt-1">High blur may affect performance</p>
          )}
        </div>

        {/* Combined effects warning */}
        {glowEnabled && blurAmount > 0 && !isPerfMode && (
          <p className="text-[10px] text-amber-400/80">Combined effects may reduce frame rate</p>
        )}
      </div>

    </div>
  );
}

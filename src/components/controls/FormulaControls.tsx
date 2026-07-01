import { useMemo } from 'react';
import { useStore } from '../../store';
import {
  compileFormula,
  evalFormula,
  evalFormulaRotation,
  SCALE_PRESETS,
  OPACITY_PRESETS,
  ROTATION_PRESETS,
  DELAY_PRESETS,
  type FormulaFn,
  type FormulaPreset,
} from '../../core/formula';

// ── FormulaInput ──────────────────────────────────────────────────────────────

interface FormulaInputProps {
  label: string;
  formula: string;
  onChange: (v: string) => void;
  presets: FormulaPreset[];
  isRotation?: boolean;
  clampLabel?: string;
}

function FormulaInput({ label, formula, onChange, presets, isRotation = false, clampLabel }: FormulaInputProps) {
  const { compiled, error } = useMemo<{ compiled: FormulaFn | null; error: string | null }>(() => {
    if (!formula.trim()) return { compiled: null, error: null };
    const fn = compileFormula(formula);
    return fn ? { compiled: fn, error: null } : { compiled: null, error: 'Syntax error' };
  }, [formula]);

  const preview = useMemo<string | null>(() => {
    if (!compiled) return null;
    const v = isRotation
      ? evalFormulaRotation(compiled, 0, 0, 0, 0, 0, 0, 0, 0)
      : evalFormula(compiled, 0, 0, 0, 0, 0, 0, 0, 0);
    return v.toFixed(3);
  }, [compiled, isRotation]);

  const borderClass = !formula.trim()
    ? 'border-white/[0.08]'
    : error
      ? 'border-red-500/40'
      : 'border-green-500/25';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-white/30 uppercase tracking-widest">
          {label}{clampLabel && <span className="normal-case tracking-normal text-white/20 ml-1">({clampLabel})</span>}
        </span>
        <select
          value=""
          onChange={(e) => { if (e.target.value) onChange(e.target.value); }}
          className="text-[10px] text-white/30 bg-transparent border-none outline-none cursor-pointer hover:text-white/60 transition-colors"
        >
          <option value="">Presets ▾</option>
          {presets.map((p) => (
            <option key={p.name} value={p.formula}>{p.name}</option>
          ))}
        </select>
      </div>
      <input
        type="text"
        value={formula}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        placeholder="e.g. Math.sin(d * Math.PI + t) * 0.5 + 0.5"
        className={`w-full font-mono bg-white/[0.04] text-white/80 text-[10px] rounded px-2 py-1.5 border ${borderClass} focus:outline-none focus:border-white/20 placeholder-white/15 transition-colors`}
      />
      {formula.trim() && (
        <div className="flex items-center gap-1.5">
          {error ? (
            <span className="text-[10px] text-red-400/80">{error}</span>
          ) : (
            <span className="text-[10px] text-white/25">→ {preview} at (0,0)</span>
          )}
        </div>
      )}
    </div>
  );
}

// ── FormulaControls ───────────────────────────────────────────────────────────

export function FormulaControls() {
  const formulaMode    = useStore((s) => s.formulaMode);
  const scaleFormula   = useStore((s) => s.scaleFormula);
  const opacityFormula = useStore((s) => s.opacityFormula);
  const rotationFormula = useStore((s) => s.rotationFormula);
  const delayFormula   = useStore((s) => s.delayFormula);
  const slowWarning    = useStore((s) => s.slowFormulaWarning);

  const setFormulaMode    = useStore((s) => s.setFormulaMode);
  const setScaleFormula   = useStore((s) => s.setScaleFormula);
  const setOpacityFormula = useStore((s) => s.setOpacityFormula);
  const setRotationFormula = useStore((s) => s.setRotationFormula);
  const setDelayFormula   = useStore((s) => s.setDelayFormula);

  return (
    <div className="space-y-4">
      {/* Toggle */}
      <button
        type="button"
        onClick={() => setFormulaMode(!formulaMode)}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[11px] transition-colors ${
          formulaMode
            ? 'bg-white/10 text-white border border-white/20'
            : 'bg-white/[0.04] text-white/40 border border-white/[0.08] hover:text-white/70'
        }`}
      >
        <span>Formula Mode</span>
        <span className={formulaMode ? 'text-green-400' : 'text-white/25'}>
          {formulaMode ? 'ON' : 'OFF'}
        </span>
      </button>

      {formulaMode && (
        <div className="space-y-4">
          <FormulaInput
            label="Scale"
            formula={scaleFormula}
            onChange={setScaleFormula}
            presets={SCALE_PRESETS}
            clampLabel="0–1"
          />
          <FormulaInput
            label="Opacity"
            formula={opacityFormula}
            onChange={setOpacityFormula}
            presets={OPACITY_PRESETS}
            clampLabel="0–1"
          />
          <FormulaInput
            label="Rotation"
            formula={rotationFormula}
            onChange={setRotationFormula}
            presets={ROTATION_PRESETS}
            isRotation
            clampLabel="0–360°"
          />
          <FormulaInput
            label="Delay"
            formula={delayFormula}
            onChange={setDelayFormula}
            presets={DELAY_PRESETS}
            clampLabel="0–1"
          />

          {slowWarning && (
            <p className="text-[10px] text-amber-400">{slowWarning}</p>
          )}

          <p className="text-[10px] text-white/20 leading-relaxed">
            Variables: x y nx ny d a t i
          </p>
        </div>
      )}
    </div>
  );
}

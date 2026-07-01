import { useStore } from '../../store';
import type { MarkType } from '../../core/marks';
import type { SizeMode, DashMode, CurveType } from '../../core/size';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { GeometryControls } from './GeometryControls';

// ── Mark family groups ─────────────────────────────────────────────────────

const MARK_FAMILIES_UI = [
  { family: 'Point', types: [
    { type: 'dot'     as MarkType, label: 'Dot'     },
    { type: 'ellipse' as MarkType, label: 'Ellipse' },
    { type: 'pixel'   as MarkType, label: 'Pixel'   },
  ]},
  { family: 'Line', types: [
    { type: 'dash'        as MarkType, label: 'Dash'  },
    { type: 'long-dash'   as MarkType, label: 'L-Dash'},
    { type: 'bar'         as MarkType, label: 'Bar'   },
    { type: 'tapered-bar' as MarkType, label: 'Taper' },
  ]},
  { family: 'Polygon', types: [
    { type: 'triangle' as MarkType, label: 'Tri' },
    { type: 'diamond'  as MarkType, label: 'Dia' },
    { type: 'hexagon'  as MarkType, label: 'Hex' },
  ]},
  { family: 'Composite', types: [
    { type: 'corner-pair' as MarkType, label: 'Corner' },
    { type: 'cross'       as MarkType, label: 'Cross'  },
    { type: 'stem'        as MarkType, label: 'Stem'   },
  ]},
];

// Marks that expose stroke-cap control
const HAS_CAP = new Set<MarkType>(['dash', 'long-dash', 'corner-pair', 'cross']);
// Marks that expose field-mapped length
const HAS_LENGTH = new Set<MarkType>(['dash', 'long-dash', 'bar', 'tapered-bar', 'corner-pair', 'cross']);
// Marks that expose field-mapped thickness
const HAS_THICKNESS = new Set<MarkType>(['dash', 'long-dash', 'corner-pair', 'cross']);

const CAP_TYPES = ['round', 'square', 'butt'] as const;
const CURVE_TYPES: CurveType[] = ['linear', 'ease', 'power'];

// ── Shared sub-components ──────────────────────────────────────────────────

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
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      size="xs"
      variant="outline"
      onClick={onClick}
      className={
        active
          ? 'border-white/40 bg-white/15 text-white capitalize'
          : 'border-white/10 bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5 capitalize'
      }
    >
      {children}
    </Button>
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
      {label && (
        <div className="flex items-center justify-between">
          <ControlLabel>{label}</ControlLabel>
          <span className="text-xs text-white/50 tabular-nums">{readout}</span>
        </div>
      )}
      {!label && (
        <div className="flex justify-end">
          <span className="text-xs text-white/50 tabular-nums">{readout}</span>
        </div>
      )}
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

function CurveSelector({
  value,
  onChange,
}: {
  value: CurveType;
  onChange: (c: CurveType) => void;
}) {
  return (
    <div className="space-y-1.5">
      <ControlLabel>Curve</ControlLabel>
      <div className="flex gap-1">
        {CURVE_TYPES.map((c) => (
          <PillButton key={c} active={value === c} onClick={() => onChange(c)}>
            {c}
          </PillButton>
        ))}
      </div>
    </div>
  );
}

// ── Size sub-controls ──────────────────────────────────────────────────────

function SizeFixedControls() {
  const fixedSize    = useStore((s) => s.sizeConfig.fixedSize);
  const setSizeConfig = useStore((s) => s.setSizeConfig);
  return (
    <SliderRow
      label="Mark Size"
      readout={`${Math.round(fixedSize * 100)}%`}
      min={0.05} max={1.5} step={0.01}
      value={fixedSize}
      onChange={(v) => setSizeConfig({ fixedSize: v })}
    />
  );
}

function SizeFieldControls() {
  const minSize        = useStore((s) => s.sizeConfig.minSize);
  const maxSize        = useStore((s) => s.sizeConfig.maxSize);
  const sizeCurve      = useStore((s) => s.sizeConfig.sizeCurve);
  const sizePowerGamma = useStore((s) => s.sizeConfig.sizePowerGamma);
  const setSizeConfig  = useStore((s) => s.setSizeConfig);
  return (
    <div className="space-y-3">
      <SliderRow
        label="Min Size"
        readout={`${Math.round(minSize * 100)}%`}
        min={0.05} max={1.5} step={0.01}
        value={minSize}
        onChange={(v) => setSizeConfig({ minSize: v })}
      />
      <SliderRow
        label="Max Size"
        readout={`${Math.round(maxSize * 100)}%`}
        min={0.05} max={1.5} step={0.01}
        value={maxSize}
        onChange={(v) => setSizeConfig({ maxSize: v })}
      />
      <CurveSelector
        value={sizeCurve}
        onChange={(c) => setSizeConfig({ sizeCurve: c })}
      />
      {sizeCurve === 'power' && (
        <SliderRow
          label="Gamma"
          readout={sizePowerGamma.toFixed(1)}
          min={0.1} max={5} step={0.1}
          value={sizePowerGamma}
          onChange={(v) => setSizeConfig({ sizePowerGamma: v })}
        />
      )}
    </div>
  );
}

function SizeCoverageControls() {
  const coverageBaseSize  = useStore((s) => s.sizeConfig.coverageBaseSize);
  const coverageGamma     = useStore((s) => s.sizeConfig.coverageGamma);
  const coverageThreshold = useStore((s) => s.sizeConfig.coverageThreshold);
  const setSizeConfig     = useStore((s) => s.setSizeConfig);
  return (
    <div className="space-y-3">
      <SliderRow
        label="Base Size"
        readout={`${Math.round(coverageBaseSize * 100)}%`}
        min={0.05} max={1.5} step={0.01}
        value={coverageBaseSize}
        onChange={(v) => setSizeConfig({ coverageBaseSize: v })}
      />
      <SliderRow
        label="Coverage Gamma"
        readout={coverageGamma.toFixed(1)}
        min={0.1} max={5} step={0.1}
        value={coverageGamma}
        onChange={(v) => setSizeConfig({ coverageGamma: v })}
      />
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="coverage-threshold-toggle"
            checked={coverageThreshold !== null}
            onChange={(e) =>
              setSizeConfig({ coverageThreshold: e.target.checked ? 0.2 : null })
            }
            className="cursor-pointer accent-white"
          />
          <ControlLabel>Threshold</ControlLabel>
          {coverageThreshold !== null && (
            <span className="ml-auto text-xs text-white/50 tabular-nums">
              {coverageThreshold.toFixed(2)}
            </span>
          )}
        </div>
        {coverageThreshold !== null && (
          <input
            type="range"
            min={0} max={1} step={0.05}
            value={coverageThreshold}
            onChange={(e) => setSizeConfig({ coverageThreshold: parseFloat(e.target.value) })}
            className="w-full cursor-pointer accent-white"
          />
        )}
      </div>
    </div>
  );
}

// ── Dash/line mapping sub-controls ────────────────────────────────────────

function DashMappingControls({
  label,
  mode,
  fixedValue,
  config,
  onMode,
  onFixed,
  onConfig,
  fixedMin,
  fixedMax,
  fixedStep,
  fixedReadout,
  fieldReadout,
}: {
  label: string;
  mode: DashMode;
  fixedValue: number;
  config: { minVal: number; maxVal: number; curve: CurveType; gamma: number };
  onMode: (m: DashMode) => void;
  onFixed: (v: number) => void;
  onConfig: (patch: { minVal?: number; maxVal?: number; curve?: CurveType; gamma?: number }) => void;
  fixedMin: number;
  fixedMax: number;
  fixedStep: number;
  fixedReadout: string;
  fieldReadout: (v: number) => string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <ControlLabel>{label}</ControlLabel>
        <div className="flex gap-1">
          <PillButton active={mode === 'fixed'} onClick={() => onMode('fixed')}>Fixed</PillButton>
          <PillButton active={mode === 'field'} onClick={() => onMode('field')}>Field</PillButton>
        </div>
      </div>

      {mode === 'fixed' ? (
        <SliderRow
          label=""
          readout={fixedReadout}
          min={fixedMin} max={fixedMax} step={fixedStep}
          value={fixedValue}
          onChange={onFixed}
        />
      ) : (
        <div className="space-y-2 pl-2 border-l border-white/[0.06]">
          <SliderRow
            label="Min"
            readout={fieldReadout(config.minVal)}
            min={fixedMin} max={fixedMax} step={fixedStep}
            value={config.minVal}
            onChange={(v) => onConfig({ minVal: v })}
          />
          <SliderRow
            label="Max"
            readout={fieldReadout(config.maxVal)}
            min={fixedMin} max={fixedMax} step={fixedStep}
            value={config.maxVal}
            onChange={(v) => onConfig({ maxVal: v })}
          />
          <CurveSelector
            value={config.curve}
            onChange={(c) => onConfig({ curve: c })}
          />
          {config.curve === 'power' && (
            <SliderRow
              label="Gamma"
              readout={config.gamma.toFixed(1)}
              min={0.1} max={5} step={0.1}
              value={config.gamma}
              onChange={(v) => onConfig({ gamma: v })}
            />
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export function MarksControls() {
  const markType    = useStore((s) => s.markType);
  const rotation    = useStore((s) => s.rotation);
  const opacity     = useStore((s) => s.opacity);
  const markOptions = useStore((s) => s.markOptions);
  const sizeMode    = useStore((s) => s.sizeMode);
  const geom        = useStore((s) => s.geometryByType[s.markType]);

  const dashLengthMode      = useStore((s) => s.dashLengthMode);
  const dashLengthConfig    = useStore((s) => s.dashLengthConfig);
  const dashThicknessMode   = useStore((s) => s.dashThicknessMode);
  const dashThicknessConfig = useStore((s) => s.dashThicknessConfig);

  const setMarkType        = useStore((s) => s.setMarkType);
  const setRotation        = useStore((s) => s.setRotation);
  const setOpacity         = useStore((s) => s.setOpacity);
  const setMarkOptions     = useStore((s) => s.setMarkOptions);
  const setSizeMode        = useStore((s) => s.setSizeMode);
  const setGeometryForType = useStore((s) => s.setGeometryForType);

  const setDashLengthMode      = useStore((s) => s.setDashLengthMode);
  const setDashLengthConfig    = useStore((s) => s.setDashLengthConfig);
  const setDashThicknessMode   = useStore((s) => s.setDashThicknessMode);
  const setDashThicknessConfig = useStore((s) => s.setDashThicknessConfig);

  const SIZE_MODES: { mode: SizeMode; label: string }[] = [
    { mode: 'fixed',    label: 'Fixed'    },
    { mode: 'field',    label: 'Field'    },
    { mode: 'coverage', label: 'Coverage' },
  ];

  const hasLineSub = HAS_LENGTH.has(markType) || HAS_CAP.has(markType);

  return (
    <div className="space-y-4">

      {/* Mark type selector — grouped by family */}
      <div className="space-y-2">
        <ControlLabel>Type</ControlLabel>
        {MARK_FAMILIES_UI.map(({ family, types }) => (
          <div key={family} className="space-y-1">
            <div className="text-[10px] text-white/20 uppercase tracking-widest">{family}</div>
            <div className="flex flex-wrap gap-1">
              {types.map(({ type, label }) => (
                <PillButton key={type} active={markType === type} onClick={() => setMarkType(type)}>
                  {label}
                </PillButton>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Size mode selector */}
      <div className="space-y-1.5">
        <ControlLabel>Size Mode</ControlLabel>
        <div className="flex gap-1">
          {SIZE_MODES.map(({ mode, label }) => (
            <PillButton key={mode} active={sizeMode === mode} onClick={() => setSizeMode(mode)}>
              {label}
            </PillButton>
          ))}
        </div>
      </div>

      {/* Size sub-controls — conditional on mode */}
      {sizeMode === 'fixed'    && <SizeFixedControls />}
      {sizeMode === 'field'    && <SizeFieldControls />}
      {sizeMode === 'coverage' && <SizeCoverageControls />}

      {/* Shape geometry (width/height for ellipse/pixel, head/tail for tapered-bar) */}
      <GeometryControls />

      {/* Rotation */}
      <SliderRow
        label="Rotation"
        readout={`${rotation}°`}
        min={0} max={360} step={1}
        value={rotation}
        onChange={(v) => setRotation(Math.round(v))}
      />

      {/* Opacity */}
      <SliderRow
        label="Opacity"
        readout={`${Math.round(opacity * 100)}%`}
        min={0} max={1} step={0.01}
        value={opacity}
        onChange={setOpacity}
      />

      {/* Line/stroke controls — shown for all marks that use them */}
      {hasLineSub && (
        <div className="space-y-3 border-t border-white/[0.06] pt-3">

          {/* Cap — only for stroke-based marks */}
          {HAS_CAP.has(markType) && (
            <div className="space-y-1.5">
              <ControlLabel>Cap</ControlLabel>
              <div className="flex gap-1">
                {CAP_TYPES.map((cap) => (
                  <PillButton
                    key={cap}
                    active={markOptions.cap === cap}
                    onClick={() => setMarkOptions({ cap })}
                  >
                    {cap}
                  </PillButton>
                ))}
              </div>
            </div>
          )}

          {/* Length */}
          {HAS_LENGTH.has(markType) && (
            <DashMappingControls
              label="Length"
              mode={dashLengthMode}
              fixedValue={geom.length}
              config={dashLengthConfig}
              onMode={setDashLengthMode}
              onFixed={(v) => setGeometryForType(markType, { length: v })}
              onConfig={setDashLengthConfig}
              fixedMin={0.1} fixedMax={2.0} fixedStep={0.01}
              fixedReadout={`${Math.round(geom.length * 100)}%`}
              fieldReadout={(v) => `${Math.round(v * 100)}%`}
            />
          )}

          {/* Thickness */}
          {HAS_THICKNESS.has(markType) && (
            <DashMappingControls
              label="Thickness"
              mode={dashThicknessMode}
              fixedValue={geom.thickness}
              config={dashThicknessConfig}
              onMode={setDashThicknessMode}
              onFixed={(v) => setGeometryForType(markType, { thickness: v })}
              onConfig={setDashThicknessConfig}
              fixedMin={1} fixedMax={20} fixedStep={0.5}
              fixedReadout={`${geom.thickness}px`}
              fieldReadout={(v) => `${v}px`}
            />
          )}

        </div>
      )}

    </div>
  );
}

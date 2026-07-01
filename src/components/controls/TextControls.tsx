import { useRef, useEffect, useCallback, useState } from 'react';
import { useStore } from '../../store';
import { rasteriseText } from '../../core/text';

// ── Constants ────────────────────────────────────────────────────────────────

const FONT_OPTIONS = [
  { label: 'Sans',         value: 'sans-serif' },
  { label: 'Serif',        value: 'serif' },
  { label: 'Mono',         value: 'monospace' },
  { label: 'Inter',        value: 'Inter' },
  { label: 'Space Grotesk', value: 'Space Grotesk' },
  { label: 'DM Mono',      value: 'DM Mono' },
];

const SYSTEM_FONTS = new Set(['sans-serif', 'serif', 'monospace']);

// ── Shared primitives ────────────────────────────────────────────────────────

function ControlLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1">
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

function Slider({
  label, value, min, max, step = 0.01, decimals = 2, onChange,
}: {
  label: string; value: number; min: number; max: number;
  step?: number; decimals?: number; onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-[10px] uppercase tracking-widest text-white/30">{label}</span>
        <span className="text-[10px] text-white/50">{value.toFixed(decimals)}</span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1 accent-white/70 cursor-pointer"
      />
    </div>
  );
}

function ColorPicker({
  value, onChange, label,
}: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <label className="text-[10px] uppercase tracking-widest text-white/30 flex-1">{label}</label>
      <div className="relative flex items-center gap-1.5">
        <div
          className="w-5 h-5 rounded border border-white/20 cursor-pointer flex-shrink-0"
          style={{ backgroundColor: value }}
        />
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <span className="text-[10px] text-white/40 font-mono">{value}</span>
      </div>
    </div>
  );
}

// ── Rasterisation preview canvas ─────────────────────────────────────────────

const PREVIEW_CELL = 4;
const PREVIEW_GAP  = 1;

function PreviewCanvas({
  text, font, weight, fontSize, gridCols, gridRows, alignment, fillMode,
}: {
  text: string; font: string; weight: number; fontSize: number;
  gridCols: number; gridRows: number;
  alignment: 'left' | 'center' | 'right'; fillMode: 'filled' | 'outline';
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!text.trim()) return;

    if (!SYSTEM_FONTS.has(font)) {
      try { await document.fonts.load(`${weight} ${fontSize}px ${font}`); } catch {}
    }

    let activeIds: string[];
    try {
      activeIds = rasteriseText(text, font, weight, fontSize, gridCols, gridRows, PREVIEW_CELL, PREVIEW_GAP, PREVIEW_GAP, alignment, fillMode);
    } catch {
      return;
    }

    const activeSet = new Set(activeIds);
    ctx.fillStyle = '#ffffff';
    for (let row = 0; row < gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        if (activeSet.has(`r${row}c${col}`)) {
          const px = col * (PREVIEW_CELL + PREVIEW_GAP);
          const py = row * (PREVIEW_CELL + PREVIEW_GAP);
          ctx.fillRect(px, py, PREVIEW_CELL, PREVIEW_CELL);
        }
      }
    }
  }, [text, font, weight, fontSize, gridCols, gridRows, alignment, fillMode]);

  useEffect(() => { void draw(); }, [draw]);

  const previewW = gridCols * (PREVIEW_CELL + PREVIEW_GAP) - PREVIEW_GAP;
  const previewH = gridRows * (PREVIEW_CELL + PREVIEW_GAP) - PREVIEW_GAP;

  return (
    <canvas
      ref={canvasRef}
      width={previewW}
      height={previewH}
      style={{ width: '100%', imageRendering: 'pixelated' }}
      className="rounded border border-white/10"
    />
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function TextControls() {
  const textMode     = useStore((s) => s.textMode);
  const maskConfig   = useStore((s) => s.maskConfig);
  const overlayConfig = useStore((s) => s.overlayConfig);
  const setTextMode      = useStore((s) => s.setTextMode);
  const setMaskConfig    = useStore((s) => s.setMaskConfig);
  const setOverlayConfig = useStore((s) => s.setOverlayConfig);
  const convertToGrid    = useStore((s) => s.convertToGrid);
  const rows    = useStore((s) => s.rows);
  const cols    = useStore((s) => s.cols);

  const [converting, setConverting] = useState(false);

  const handleConvert = async () => {
    setConverting(true);
    try { await convertToGrid(); } finally { setConverting(false); }
  };

  return (
    <div className="space-y-3">
      {/* Mode tabs */}
      <div className="flex gap-1">
        <PillButton active={textMode === 'mask'}    onClick={() => setTextMode('mask')}>Grid Mask</PillButton>
        <PillButton active={textMode === 'overlay'} onClick={() => setTextMode('overlay')}>Overlay</PillButton>
      </div>

      {/* ── Grid Mask mode ──────────────────────────────────────────────── */}
      {textMode === 'mask' && (
        <div className="space-y-3">
          <div>
            <ControlLabel>Text</ControlLabel>
            <input
              type="text"
              value={maskConfig.text}
              onChange={(e) => setMaskConfig({ text: e.target.value })}
              placeholder="Enter text…"
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-[12px] text-white placeholder:text-white/20 focus:outline-none focus:border-white/30"
            />
          </div>

          <div>
            <ControlLabel>Font</ControlLabel>
            <div className="flex flex-wrap gap-1">
              {FONT_OPTIONS.map((f) => (
                <PillButton
                  key={f.value}
                  active={maskConfig.font === f.value}
                  onClick={() => setMaskConfig({ font: f.value })}
                >
                  {f.label}
                </PillButton>
              ))}
            </div>
          </div>

          <div>
            <ControlLabel>Weight</ControlLabel>
            <div className="flex gap-1">
              {[300, 400, 700, 900].map((w) => (
                <PillButton
                  key={w}
                  active={maskConfig.weight === w}
                  onClick={() => setMaskConfig({ weight: w })}
                >
                  {w}
                </PillButton>
              ))}
            </div>
          </div>

          <Slider
            label="Font Size"
            value={maskConfig.fontSize}
            min={20} max={300} step={1} decimals={0}
            onChange={(v) => setMaskConfig({ fontSize: v })}
          />

          <div>
            <ControlLabel>Fill Mode</ControlLabel>
            <div className="flex gap-1">
              <PillButton active={maskConfig.fillMode === 'filled'}  onClick={() => setMaskConfig({ fillMode: 'filled' })}>Filled</PillButton>
              <PillButton active={maskConfig.fillMode === 'outline'} onClick={() => setMaskConfig({ fillMode: 'outline' })}>Outline</PillButton>
            </div>
          </div>

          <div>
            <ControlLabel>Alignment</ControlLabel>
            <div className="flex gap-1">
              <PillButton active={maskConfig.alignment === 'left'}   onClick={() => setMaskConfig({ alignment: 'left' })}>Left</PillButton>
              <PillButton active={maskConfig.alignment === 'center'} onClick={() => setMaskConfig({ alignment: 'center' })}>Center</PillButton>
              <PillButton active={maskConfig.alignment === 'right'}  onClick={() => setMaskConfig({ alignment: 'right' })}>Right</PillButton>
            </div>
          </div>

          {/* Preview canvas */}
          <div>
            <ControlLabel>Preview</ControlLabel>
            <PreviewCanvas
              text={maskConfig.text}
              font={maskConfig.font}
              weight={maskConfig.weight}
              fontSize={maskConfig.fontSize}
              gridCols={cols}
              gridRows={rows}
              alignment={maskConfig.alignment}
              fillMode={maskConfig.fillMode}
            />
          </div>

          <button
            onClick={handleConvert}
            disabled={converting || !maskConfig.text.trim()}
            className="w-full py-1.5 rounded text-[11px] uppercase tracking-widest bg-white/10 text-white/80 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            {converting ? 'Converting…' : 'Convert to Grid'}
          </button>
        </div>
      )}

      {/* ── Canvas Overlay mode ─────────────────────────────────────────── */}
      {textMode === 'overlay' && (
        <div className="space-y-3">
          <div>
            <ControlLabel>Content</ControlLabel>
            <input
              type="text"
              value={overlayConfig.content}
              onChange={(e) => setOverlayConfig({ content: e.target.value })}
              placeholder="Enter text…"
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-[12px] text-white placeholder:text-white/20 focus:outline-none focus:border-white/30"
            />
          </div>

          <div>
            <ControlLabel>Font</ControlLabel>
            <div className="flex flex-wrap gap-1">
              {FONT_OPTIONS.map((f) => (
                <PillButton
                  key={f.value}
                  active={overlayConfig.font === f.value}
                  onClick={() => setOverlayConfig({ font: f.value })}
                >
                  {f.label}
                </PillButton>
              ))}
            </div>
          </div>

          <div>
            <ControlLabel>Weight</ControlLabel>
            <div className="flex gap-1">
              {[300, 400, 700, 900].map((w) => (
                <PillButton
                  key={w}
                  active={overlayConfig.weight === w}
                  onClick={() => setOverlayConfig({ weight: w })}
                >
                  {w}
                </PillButton>
              ))}
            </div>
          </div>

          <Slider
            label="Font Size"
            value={overlayConfig.fontSize}
            min={8} max={200} step={1} decimals={0}
            onChange={(v) => setOverlayConfig({ fontSize: v })}
          />

          <ColorPicker
            label="Color"
            value={overlayConfig.color}
            onChange={(v) => setOverlayConfig({ color: v })}
          />

          <Slider
            label="Opacity"
            value={overlayConfig.opacity}
            min={0} max={1} step={0.01} decimals={2}
            onChange={(v) => setOverlayConfig({ opacity: v })}
          />

          <div>
            <ControlLabel>Alignment</ControlLabel>
            <div className="flex gap-1">
              <PillButton active={overlayConfig.alignment === 'left'}   onClick={() => setOverlayConfig({ alignment: 'left' })}>Left</PillButton>
              <PillButton active={overlayConfig.alignment === 'center'} onClick={() => setOverlayConfig({ alignment: 'center' })}>Center</PillButton>
              <PillButton active={overlayConfig.alignment === 'right'}  onClick={() => setOverlayConfig({ alignment: 'right' })}>Right</PillButton>
            </div>
          </div>

          <Slider
            label="Position X"
            value={overlayConfig.positionX}
            min={0} max={1} step={0.01} decimals={2}
            onChange={(v) => setOverlayConfig({ positionX: v })}
          />

          <Slider
            label="Position Y"
            value={overlayConfig.positionY}
            min={0} max={1} step={0.01} decimals={2}
            onChange={(v) => setOverlayConfig({ positionY: v })}
          />

          <div className="flex items-center justify-between">
            <ControlLabel>Visible</ControlLabel>
            <button
              onClick={() => setOverlayConfig({ visible: !overlayConfig.visible })}
              className={`w-8 h-4 rounded-full transition-colors ${overlayConfig.visible ? 'bg-white/60' : 'bg-white/10'}`}
            >
              <span
                className={`block w-3 h-3 rounded-full bg-white mx-0.5 transition-transform ${overlayConfig.visible ? 'translate-x-4' : 'translate-x-0'}`}
              />
            </button>
          </div>

          <p className="text-[10px] text-white/30 leading-relaxed">
            Drag the text on the canvas to reposition, or adjust Position X/Y above.
          </p>
        </div>
      )}
    </div>
  );
}

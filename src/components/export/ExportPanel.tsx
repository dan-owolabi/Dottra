import { useState, useRef } from 'react';
import { useStore } from '../../store';
import { renderToCanvas } from '../../renderers/export/ExportRenderer';
import { exportToSvg } from '../../renderers/export/SvgExporter';
import {
  renderFrames,
  type AnimExportFormat,
  type AnimExportFps,
  type AnimExportScale,
} from '../../renderers/export/AnimatedExportRenderer';
import { generateReactComponent } from '../../renderers/export/ReactExporter';
import { generateCssLoader, CSS_MAX_CELLS } from '../../renderers/export/CssExporter';
import {
  buildExportConfig,
  buildAnimatedExportConfig,
  computeExportDelays,
  triggerDownload,
  type BgMode,
} from './exportConfig';

type ExportFormat = 'svg' | 'png' | 'react' | 'css';
type ScaleOption = 1 | 2 | 3 | 4;
type ExportStatus = 'idle' | 'rendering' | 'encoding' | 'done' | 'cancelled';

// ── Shared pill button ────────────────────────────────────────────────────────

interface PillProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function Pill({ active, onClick, children }: PillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 text-[11px] rounded transition-colors ${
        active
          ? 'bg-white/15 text-white'
          : 'text-white/40 hover:text-white/70'
      }`}
    >
      {children}
    </button>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ExportPanel() {
  const rows = useStore((s) => s.rows);
  const cols = useStore((s) => s.cols);
  const markType = useStore((s) => s.markType);

  // ── Static export state ────────────────────────────────────────────────────
  const [format, setFormat] = useState<ExportFormat>('svg');
  const [widthPx, setWidthPx] = useState<number>(1500);
  const [heightPx, setHeightPx] = useState<number>(() =>
    Math.round(1500 * useStore.getState().rows / useStore.getState().cols),
  );
  const [locked, setLocked] = useState(true);
  const [scale, setScale] = useState<ScaleOption>(1);
  const [bgMode, setBgMode] = useState<BgMode>('solid');
  const [loading, setLoading] = useState(false);

  // ── Developer export state ────────────────────────────────────────────────
  const [reactWidth, setReactWidth] = useState(800);
  const [reactHeight, setReactHeight] = useState(800);
  const [includeAnimation, setIncludeAnimation] = useState(true);

  // ── Animated export state ──────────────────────────────────────────────────
  const [animFormat, setAnimFormat] = useState<AnimExportFormat>('webm');
  const [animDuration, setAnimDuration] = useState(3);
  const [animFps, setAnimFps] = useState<AnimExportFps>(30);
  const [animWidth, setAnimWidth] = useState(1500);
  const [animScale, setAnimScale] = useState<AnimExportScale>(1);
  const [exportStatus, setExportStatus] = useState<ExportStatus>('idle');
  const [exportProgress, setExportProgress] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Aspect ratio from grid proportions
  const ratio = cols / rows;

  const isStaticFormat = format === 'svg' || format === 'png';
  const cellCount = rows * cols;
  const cssUnsupportedMark = !['dot', 'pixel'].includes(markType);

  function handleWidthChange(raw: string) {
    const w = Math.max(1, parseInt(raw, 10) || 1);
    setWidthPx(w);
    if (locked) setHeightPx(Math.round(w / ratio));
  }

  function handleHeightChange(raw: string) {
    const h = Math.max(1, parseInt(raw, 10) || 1);
    setHeightPx(h);
    if (locked) setWidthPx(Math.round(h * ratio));
  }

  function handleLockToggle() {
    if (!locked) {
      // Re-sync height to locked ratio when enabling lock
      setHeightPx(Math.round(widthPx / ratio));
    }
    setLocked((v) => !v);
  }

  async function handleExport() {
    setLoading(true);
    try {
      const s = useStore.getState();
      const cfg = buildExportConfig(bgMode);

      const ts = Date.now();

      if (format === 'svg') {
        const svgStr = exportToSvg(cfg, widthPx, heightPx);
        triggerDownload(
          new Blob([svgStr], { type: 'image/svg+xml' }),
          `gridmotion-${ts}.svg`,
        );
      } else if (format === 'png') {
        const canvas = renderToCanvas(cfg, widthPx, heightPx, scale);
        await new Promise<void>((resolve) => {
          canvas.toBlob((blob) => {
            if (blob) {
              triggerDownload(blob, `gridmotion-${ts}.png`);
            }
            resolve();
          }, 'image/png');
        });
      } else if (format === 'react') {
        const delayValues = computeExportDelays(cfg);
        const tsx = generateReactComponent(
          cfg, delayValues, reactWidth, reactHeight, includeAnimation,
          s.animationType, s.duration, s.easing, s.amplitude,
        );
        triggerDownload(new Blob([tsx], { type: 'text/plain' }), `gridmotion-${ts}.tsx`);
      } else if (format === 'css') {
        const delayValues = computeExportDelays(cfg);
        const html = generateCssLoader(
          cfg, delayValues, s.animationType, s.duration, s.easing, s.amplitude,
        );
        triggerDownload(new Blob([html], { type: 'text/html' }), `gridmotion-${ts}.html`);
      }
    } finally {
      setLoading(false);
    }
  }

  // ── Animated export ────────────────────────────────────────────────────────

  async function startAnimatedExport() {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setExportStatus('rendering');
    setExportProgress(0);

    try {
      const cfg = buildAnimatedExportConfig(bgMode, {
        animFormat,
        exportDuration: animDuration,
        fps: animFps,
        exportScale: animScale,
      });
      const animHeightPx = Math.round(animWidth * (rows / cols));

      const frames = await renderFrames(
        cfg,
        animWidth,
        animHeightPx,
        setExportProgress,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      setExportStatus('encoding');

      // Encoder is a strict dynamic import — never in the main bundle
      const { encode } = await import('../../renderers/export/encoder');
      const blob = await encode(frames, cfg, setExportProgress);

      if (controller.signal.aborted) return;

      const ts = Date.now();
      triggerDownload(blob, `motif-${ts}.${animFormat}`);
      setExportStatus('done');
    } catch (e) {
      if ((e as Error).name === 'AbortError') {
        setExportStatus('cancelled');
      } else {
        console.error('Animated export failed:', e);
        setExportStatus('idle');
      }
    } finally {
      abortControllerRef.current = null;
      setTimeout(() => setExportStatus((prev) =>
        prev === 'done' || prev === 'cancelled' ? 'idle' : prev,
      ), 1500);
    }
  }

  function cancelExport() {
    abortControllerRef.current?.abort();
    setExportStatus('cancelled');
    // Reset to idle regardless — encoder may be stuck and `finally` may never run
    setTimeout(() => setExportStatus((prev) => prev === 'cancelled' ? 'idle' : prev), 1500);
  }

  const isExporting = exportStatus === 'rendering' || exportStatus === 'encoding';
  const animHeightPx = Math.round(animWidth * (rows / cols));
  const animTotalFrames = Math.ceil(animDuration * animFps);

  const finalW = format === 'png' ? widthPx * scale : widthPx;
  const finalH = format === 'png' ? heightPx * scale : heightPx;

  return (
    <div className="border-t border-white/[0.06] px-4 pt-4 pb-6 space-y-4">
      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/40">
        Export
      </h2>

      {/* Format */}
      <div className="space-y-1.5">
        <span className="text-[10px] text-white/30 uppercase tracking-widest">Format</span>
        <div className="flex gap-1 flex-wrap">
          <Pill active={format === 'svg'} onClick={() => setFormat('svg')}>SVG</Pill>
          <Pill active={format === 'png'} onClick={() => setFormat('png')}>PNG</Pill>
          <Pill active={format === 'react'} onClick={() => setFormat('react')}>React</Pill>
          <Pill active={format === 'css'} onClick={() => setFormat('css')}>CSS</Pill>
        </div>
      </div>

      {/* Static export controls (SVG / PNG) */}
      {isStaticFormat && (
        <>
          {/* Dimensions */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">Dimensions</span>
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-1.5">
                <span className="text-[10px] text-white/30 w-3">W</span>
                <input
                  type="number"
                  min={1}
                  value={widthPx}
                  onChange={(e) => handleWidthChange(e.target.value)}
                  className="w-full bg-white/[0.06] text-white/80 text-[11px] rounded px-2 py-1 border border-white/[0.08] focus:outline-none focus:border-white/20"
                />
              </div>

              {/* Lock toggle */}
              <button
                type="button"
                onClick={handleLockToggle}
                title={locked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                className={`text-[14px] transition-colors flex-shrink-0 ${
                  locked ? 'text-white/60 hover:text-white/90' : 'text-white/20 hover:text-white/50'
                }`}
              >
                {locked ? '⛓' : '⛓'}
              </button>

              <div className="flex-1 flex items-center gap-1.5">
                <span className="text-[10px] text-white/30 w-3">H</span>
                <input
                  type="number"
                  min={1}
                  value={heightPx}
                  onChange={(e) => handleHeightChange(e.target.value)}
                  className="w-full bg-white/[0.06] text-white/80 text-[11px] rounded px-2 py-1 border border-white/[0.08] focus:outline-none focus:border-white/20"
                />
              </div>
            </div>
          </div>

          {/* Background */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">Background</span>
            <div className="flex gap-1">
              <Pill active={bgMode === 'solid'} onClick={() => setBgMode('solid')}>Solid</Pill>
              <Pill active={bgMode === 'transparent'} onClick={() => setBgMode('transparent')}>Transparent</Pill>
            </div>
          </div>

          {/* Scale (PNG only) */}
          {format === 'png' && (
            <div className="space-y-1.5">
              <span className="text-[10px] text-white/30 uppercase tracking-widest">Scale</span>
              <div className="flex gap-1">
                {([1, 2, 3, 4] as ScaleOption[]).map((s) => (
                  <Pill key={s} active={scale === s} onClick={() => setScale(s)}>
                    {s}×
                  </Pill>
                ))}
              </div>
            </div>
          )}

          {/* Export button */}
          <button
            type="button"
            onClick={() => { void handleExport(); }}
            disabled={loading}
            className={`w-full py-2 rounded text-[11px] font-medium transition-colors ${
              loading
                ? 'bg-white/10 text-white/30 cursor-not-allowed'
                : 'bg-white/10 hover:bg-white/15 text-white/70 hover:text-white'
            }`}
          >
            {loading ? 'Rendering…' : format === 'svg' ? 'Export SVG' : 'Export PNG'}
          </button>

          <p className="text-[10px] text-white/25 text-center">
            Output: {finalW.toLocaleString()} × {finalH.toLocaleString()}px
          </p>
        </>
      )}

      {/* React component export controls */}
      {format === 'react' && (
        <>
          <div className="space-y-1.5">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">Canvas Size</span>
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-1.5">
                <span className="text-[10px] text-white/30 w-3">W</span>
                <input
                  type="number"
                  min={1}
                  value={reactWidth}
                  onChange={(e) => setReactWidth(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full bg-white/[0.06] text-white/80 text-[11px] rounded px-2 py-1 border border-white/[0.08] focus:outline-none focus:border-white/20"
                />
              </div>
              <div className="flex-1 flex items-center gap-1.5">
                <span className="text-[10px] text-white/30 w-3">H</span>
                <input
                  type="number"
                  min={1}
                  value={reactHeight}
                  onChange={(e) => setReactHeight(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full bg-white/[0.06] text-white/80 text-[11px] rounded px-2 py-1 border border-white/[0.08] focus:outline-none focus:border-white/20"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">Animation</span>
            <div className="flex gap-1">
              <Pill active={includeAnimation} onClick={() => setIncludeAnimation(true)}>Include</Pill>
              <Pill active={!includeAnimation} onClick={() => setIncludeAnimation(false)}>Static</Pill>
            </div>
          </div>

          <button
            type="button"
            onClick={() => { void handleExport(); }}
            disabled={loading}
            className={`w-full py-2 rounded text-[11px] font-medium transition-colors ${
              loading
                ? 'bg-white/10 text-white/30 cursor-not-allowed'
                : 'bg-white/10 hover:bg-white/15 text-white/70 hover:text-white'
            }`}
          >
            {loading ? 'Generating…' : 'Export React (.tsx)'}
          </button>
        </>
      )}

      {/* CSS loader export controls */}
      {format === 'css' && (
        <>
          {cellCount > CSS_MAX_CELLS && (
            <p className="text-[10px] text-amber-400">
              CSS export limited to {CSS_MAX_CELLS.toLocaleString()} cells.
              Current grid has {cellCount.toLocaleString()} — reduce grid size.
            </p>
          )}
          {cssUnsupportedMark && (
            <p className="text-[10px] text-amber-400">
              CSS export supports dot and pixel only.
              Current mark ({markType}) will render as dot.
            </p>
          )}
          <button
            type="button"
            onClick={() => { void handleExport(); }}
            disabled={loading || cellCount > CSS_MAX_CELLS}
            className={`w-full py-2 rounded text-[11px] font-medium transition-colors ${
              loading || cellCount > CSS_MAX_CELLS
                ? 'bg-white/10 text-white/30 cursor-not-allowed'
                : 'bg-white/10 hover:bg-white/15 text-white/70 hover:text-white'
            }`}
          >
            {loading ? 'Generating…' : 'Export CSS Loader (.html)'}
          </button>
        </>
      )}

      {/* ── Animated export ─────────────────────────────────────────────── */}
      <div className="border-t border-white/[0.06] pt-4 space-y-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-white/40">
          Animated
        </h3>

        {/* Format */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-white/30 uppercase tracking-widest">Format</span>
          <div className="flex gap-1">
            <Pill active={animFormat === 'webm'} onClick={() => setAnimFormat('webm')}>WebM</Pill>
            <Pill active={animFormat === 'mp4'} onClick={() => setAnimFormat('mp4')}>MP4</Pill>
            <Pill active={animFormat === 'gif'} onClick={() => setAnimFormat('gif')}>GIF</Pill>
          </div>
        </div>

        {/* GIF speed hint */}
        {animFormat === 'gif' && (
          <p className="text-[10px] text-white/30">
            For faster encoding, keep width ≤ 800px.
          </p>
        )}

        {/* Duration + FPS */}
        <div className="flex gap-3">
          <div className="flex-1 space-y-1.5">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">Duration</span>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={60}
                value={animDuration}
                onChange={(e) => setAnimDuration(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full bg-white/[0.06] text-white/80 text-[11px] rounded px-2 py-1 border border-white/[0.08] focus:outline-none focus:border-white/20"
              />
              <span className="text-[10px] text-white/30 flex-shrink-0">s</span>
            </div>
            {animFormat === 'gif' && animDuration > 10 && (
              <p className="text-[10px] text-amber-400/80">Large GIF — consider MP4</p>
            )}
          </div>
          <div className="flex-1 space-y-1.5">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">FPS</span>
            <div className="flex gap-1">
              {([24, 30, 60] as AnimExportFps[]).map((f) => (
                <Pill key={f} active={animFps === f} onClick={() => setAnimFps(f)}>{f}</Pill>
              ))}
            </div>
          </div>
        </div>

        {/* Width */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-white/30 uppercase tracking-widest">Width</span>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              value={animWidth}
              onChange={(e) => setAnimWidth(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full bg-white/[0.06] text-white/80 text-[11px] rounded px-2 py-1 border border-white/[0.08] focus:outline-none focus:border-white/20"
            />
            <span className="text-[10px] text-white/30 flex-shrink-0">px</span>
          </div>
          {animWidth * animScale > 3000 && (
            <p className="text-[10px] text-amber-400/80">Large export may take several minutes</p>
          )}
        </div>

        {/* Scale */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-white/30 uppercase tracking-widest">Scale</span>
          <div className="flex gap-1">
            {([1, 2] as AnimExportScale[]).map((s) => (
              <Pill key={s} active={animScale === s} onClick={() => setAnimScale(s)}>{s}×</Pill>
            ))}
          </div>
        </div>

        {/* Start / Cancel button */}
        {isExporting ? (
          <button
            type="button"
            onClick={cancelExport}
            className="w-full py-2 rounded text-[11px] font-medium bg-white/10 hover:bg-white/15 text-white/50 hover:text-white/80 transition-colors"
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            onClick={() => { void startAnimatedExport(); }}
            disabled={exportStatus === 'done' || exportStatus === 'cancelled'}
            className="w-full py-2 rounded text-[11px] font-medium bg-white/10 hover:bg-white/15 text-white/70 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {exportStatus === 'done'
              ? 'Done!'
              : exportStatus === 'cancelled'
              ? 'Cancelled'
              : `Export ${animFormat.toUpperCase()}`}
          </button>
        )}

        {/* Progress bar — scaleX only, never width (CLAUDE.md) */}
        {isExporting && (
          <div className="space-y-1">
            <div className="relative h-1 bg-white/10 rounded overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 w-full bg-white/50 rounded origin-left transition-transform duration-200"
                style={{ transform: `scaleX(${exportProgress})` }}
              />
            </div>
            <p className="text-[10px] text-white/25 text-center">
              {exportStatus === 'rendering' ? 'Rendering frames…' : 'Encoding…'}
              {' '}
              {Math.round(exportProgress * 100)}%
            </p>
          </div>
        )}

        {/* Output info */}
        <p className="text-[10px] text-white/25 text-center">
          Output: {(animWidth * animScale).toLocaleString()} × {(animHeightPx * animScale).toLocaleString()}px
          {' · '}{animTotalFrames} frames
        </p>
      </div>
    </div>
  );
}

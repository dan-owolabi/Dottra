import { useEffect, useRef, useState } from 'react';
import { Link2, Unlink2 } from 'lucide-react';
import { Field } from './ui/layout/Field';
import { FieldGroup } from './ui/layout/FieldGroup';
import { SegmentedControl } from './ui/primitives/SegmentedControl';
import { NumberInput } from './ui/primitives/NumberInput';
import { IconExportAction, IconExportType, IconExportFormat, IconExportScale, IconExportDuration, IconColorBg, IconFps, IconSize, IconVideoWidth } from './icons';
import { useStore } from '../../store';
import { renderToCanvas } from '../../renderers/export/ExportRenderer';
import { exportToSvg } from '../../renderers/export/SvgExporter';
import { renderFrames } from '../../renderers/export/AnimatedExportRenderer';
import { generateCssLoader, CSS_MAX_CELLS } from '../../renderers/export/CssExporter';
import { generateReactComponent } from '../../renderers/export/ReactExporter';
import {
  buildExportConfig,
  buildAnimatedExportConfig,
  computeExportDelays,
  triggerDownload,
} from '../../components/export/exportConfig';
import { cn } from '../design-system/cn';

// The CSS exporter only knows how to draw these marks
const CSS_MARKS = ['dot', 'pixel'];
const MAX_PX = 8000;
// Same thresholds as v1's export panel
const GIF_WIDTH_HINT = 800;
const LARGE_VIDEO_PX = 3000;
const LONG_GIF_SECONDS = 10;

type ExportType = 'Static' | 'Animated';
type StaticFormat = 'PNG' | 'SVG' | 'CSS' | 'React';
type AnimatedFormat = 'GIF' | 'MP4' | 'WEBM';
type ExportStatus = 'idle' | 'rendering' | 'encoding';

const clampPx = (v: number) => Math.max(1, Math.min(MAX_PX, Math.round(v) || 1));
const ICON = "w-[13px] h-[13px]";

interface ExportPanelProps {
  onClose?: () => void;
}

export function ExportPanel({ onClose }: ExportPanelProps) {
  const rows = useStore((s) => s.rows);
  const cols = useStore((s) => s.cols);
  const markType = useStore((s) => s.markType);
  const aspect = rows / cols;

  const [exportType, setExportType] = useState<ExportType>('Static');
  const [staticFormat, setStaticFormat] = useState<StaticFormat>('PNG');
  const [animatedFormat, setAnimatedFormat] = useState<AnimatedFormat>('GIF');
  const [background, setBackground] = useState<'Solid' | 'Transparent'>('Solid');
  const [scale, setScale] = useState<'1X' | '2X' | '3X'>('1X');
  const [animScale, setAnimScale] = useState<'1X' | '2X'>('1X');
  const [fps, setFps] = useState<'24' | '30' | '60'>('30');
  const [duration, setDuration] = useState(10);
  // Image size (PNG / SVG), with aspect lock
  const [width, setWidth] = useState(1500);
  const [height, setHeight] = useState(() => Math.round(1500 * aspect));
  const [locked, setLocked] = useState(true);
  // React component size
  const [reactWidth, setReactWidth] = useState(800);
  const [reactHeight, setReactHeight] = useState(800);
  const [includeAnimation, setIncludeAnimation] = useState<'Include' | 'Static'>('Include');
  // Video width; height follows the grid
  const [animWidth, setAnimWidth] = useState(800);

  const [status, setStatus] = useState<ExportStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const format = exportType === 'Static' ? staticFormat : animatedFormat;

  // Keep a locked image size in step with grid proportions
  useEffect(() => {
    if (locked) setHeight(clampPx(width * aspect));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspect]);

  const changeWidth = (v: number) => {
    const w = clampPx(v);
    setWidth(w);
    if (locked) setHeight(clampPx(w * aspect));
  };
  const changeHeight = (v: number) => {
    const h = clampPx(v);
    setHeight(h);
    if (locked) setWidth(clampPx(h / aspect));
  };
  const toggleLock = () => {
    if (!locked) setHeight(clampPx(width * aspect));
    setLocked(!locked);
  };

  const isExporting = status !== 'idle';
  const isStatic = exportType === 'Static';
  const isImage = isStatic && (staticFormat === 'PNG' || staticFormat === 'SVG');
  const isCss = isStatic && staticFormat === 'CSS';
  const isReact = isStatic && staticFormat === 'React';
  const cssProblem = !isCss ? null
    : rows * cols > CSS_MAX_CELLS ? `Max ${CSS_MAX_CELLS.toLocaleString()} cells`
    : !CSS_MARKS.includes(markType) ? 'Dot and Pixel only'
    : null;

  const scaleN = parseInt(scale, 10);
  const animScaleN = animScale === '2X' ? 2 : 1;
  const animHeight = clampPx(animWidth * aspect);
  const frames = Math.ceil(duration * parseInt(fps, 10));

  const output = isImage
    ? (staticFormat === 'PNG' ? `${width * scaleN} × ${height * scaleN}` : `${width} × ${height}`)
    : isReact ? `${reactWidth} × ${reactHeight}`
    : !isStatic ? `${animWidth * animScaleN} × ${animHeight * animScaleN} · ${frames} frames`
    : null;

  // One short hint at most (v1's thresholds)
  const hint = isStatic ? null
    : animatedFormat === 'GIF' && (animWidth * animScaleN > GIF_WIDTH_HINT || duration > LONG_GIF_SECONDS) ? 'Large GIF'
    : animWidth * animScaleN > LARGE_VIDEO_PX ? 'Large export'
    : null;

  async function exportStatic() {
    const cfg = buildExportConfig(background === 'Solid' ? 'solid' : 'transparent');
    const ts = Date.now();
    const s = useStore.getState();

    if (staticFormat === 'PNG') {
      const canvas = renderToCanvas(cfg, width, height, scaleN);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG encoding failed');
      triggerDownload(blob, `gridmotion-${ts}.png`);
    } else if (staticFormat === 'SVG') {
      const svg = exportToSvg(cfg, width, height);
      triggerDownload(new Blob([svg], { type: 'image/svg+xml' }), `gridmotion-${ts}.svg`);
    } else if (staticFormat === 'React') {
      const tsx = generateReactComponent(
        cfg, computeExportDelays(cfg), reactWidth, reactHeight, includeAnimation === 'Include',
        s.animationType, s.duration, s.easing, s.amplitude,
      );
      triggerDownload(new Blob([tsx], { type: 'text/plain' }), `gridmotion-${ts}.tsx`);
    } else {
      const html = generateCssLoader(cfg, computeExportDelays(cfg), s.animationType, s.duration, s.easing, s.amplitude);
      triggerDownload(new Blob([html], { type: 'text/html' }), `gridmotion-${ts}.html`);
    }
    onClose?.();
  }

  async function exportAnimated() {
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('rendering');
    setProgress(0);

    const animFormat = animatedFormat === 'GIF' ? 'gif' : animatedFormat === 'MP4' ? 'mp4' : 'webm';
    // Animated has no Background control (and MP4 has no alpha), so video is always solid
    const cfg = buildAnimatedExportConfig('solid', {
      animFormat,
      exportDuration: duration,
      fps: parseInt(fps, 10) as 24 | 30 | 60,
      exportScale: animScaleN,
    });

    const rendered = await renderFrames(cfg, animWidth, animHeight, setProgress, controller.signal);
    if (controller.signal.aborted) return;

    setStatus('encoding');
    setProgress(0);
    // Encoder is a strict dynamic import — never in the main bundle
    const { encode } = await import('../../renderers/export/encoder');
    const blob = await encode(rendered, cfg, setProgress);
    if (controller.signal.aborted) return;

    triggerDownload(blob, `gridmotion-${Date.now()}.${animFormat}`);
    onClose?.();
  }

  async function handleExport() {
    if (isExporting) {
      abortRef.current?.abort();
      setStatus('idle');
      return;
    }
    if (cssProblem) return;
    setError(null);
    try {
      if (isStatic) await exportStatic();
      else await exportAnimated();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        console.error('Export failed:', e);
        setError('Export failed');
      }
    } finally {
      abortRef.current = null;
      setStatus('idle');
    }
  }

  return (
    <div className="w-[306px] bg-ds-popover rounded-ds-popover p-[10px] border border-ds-popover-active shadow-ds-popover flex flex-col gap-[12px]">
      <div className="flex flex-col gap-[12px]">
        <Field label="Type" icon={<IconExportType className={ICON} />} theme="dark">
          <SegmentedControl className="w-full" theme="dark" value={exportType} onChange={setExportType} options={[
            { label: 'Image', value: 'Static' },
            { label: 'Video', value: 'Animated' },
          ]} />
        </Field>

        {isStatic ? (
          <>
            <Field label="Format" icon={<IconExportFormat className={ICON} />} theme="dark">
              <SegmentedControl className="w-full" theme="dark" value={staticFormat} onChange={setStaticFormat} options={[
                { label: 'PNG', value: 'PNG' },
                { label: 'SVG', value: 'SVG' },
                { label: 'CSS', value: 'CSS' },
                { label: 'React', value: 'React' },
              ]} />
            </Field>

            <Field label="Background" icon={<IconColorBg className={ICON} />} theme="dark">
              <SegmentedControl className="w-full" theme="dark" value={background} onChange={setBackground} options={[
                { label: 'Solid', value: 'Solid' },
                { label: 'Transparent', value: 'Transparent' },
              ]} />
            </Field>

            {isImage && (
              <Field label="Size" icon={<IconSize className={ICON} />} theme="dark">
                <FieldGroup>
                  <NumberInput className="flex-1 min-w-0" theme="dark" aria-label="Width" min={1} max={MAX_PX} step={1} value={width} onChange={changeWidth} suffix="W" />
                  <NumberInput className="flex-1 min-w-0" theme="dark" aria-label="Height" min={1} max={MAX_PX} step={1} value={height} onChange={changeHeight} suffix="H" />
                  <button
                    type="button"
                    aria-label={locked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                    data-tooltip={locked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                    aria-pressed={locked}
                    onClick={toggleLock}
                    className={cn(
                      "w-[30px] h-(--ds-control-h) shrink-0 flex items-center justify-center rounded-ds-control bg-ds-popover-control transition-colors",
                      locked ? "text-ds-popover-fg" : "text-ds-popover-fg-muted hover:text-ds-popover-fg"
                    )}
                  >
                    {locked ? <Link2 className="w-[13px] h-[13px]" strokeWidth={1.5} /> : <Unlink2 className="w-[13px] h-[13px]" strokeWidth={1.5} />}
                  </button>
                </FieldGroup>
              </Field>
            )}

            {staticFormat === 'PNG' && (
              <Field label="Scale" icon={<IconExportScale className={ICON} />} theme="dark">
                <SegmentedControl className="w-full" theme="dark" value={scale} onChange={setScale} options={[
                  { label: '1X', value: '1X' },
                  { label: '2X', value: '2X' },
                  { label: '3X', value: '3X' },
                ]} />
              </Field>
            )}

            {isReact && (
              <>
                <Field label="Size" icon={<IconSize className={ICON} />} theme="dark">
                  <FieldGroup>
                    <NumberInput className="flex-1 min-w-0" theme="dark" aria-label="Component width" min={1} max={MAX_PX} step={1} value={reactWidth} onChange={(v) => setReactWidth(clampPx(v))} suffix="W" />
                    <NumberInput className="flex-1 min-w-0" theme="dark" aria-label="Component height" min={1} max={MAX_PX} step={1} value={reactHeight} onChange={(v) => setReactHeight(clampPx(v))} suffix="H" />
                  </FieldGroup>
                </Field>
                <Field label="Animation" icon={<IconExportDuration className={ICON} />} theme="dark">
                  <SegmentedControl className="w-full" theme="dark" value={includeAnimation} onChange={setIncludeAnimation} options={[
                    { label: 'Include', value: 'Include' },
                    { label: 'Static', value: 'Static' },
                  ]} />
                </Field>
              </>
            )}

            {cssProblem && (
              <p className="text-ds-value text-ds-popover-fg-muted px-[2px]">{cssProblem}</p>
            )}
          </>
        ) : (
          <>
            <Field label="Format" icon={<IconExportFormat className={ICON} />} theme="dark">
              <SegmentedControl className="w-full" theme="dark" value={animatedFormat} onChange={setAnimatedFormat} options={[
                { label: 'GIF', value: 'GIF' },
                { label: 'MP4', value: 'MP4' },
                { label: 'WEBM', value: 'WEBM' },
              ]} />
            </Field>

            <Field label="Duration" icon={<IconExportDuration className={ICON} />} theme="dark">
              <NumberInput aria-label="Video duration" value={duration} onChange={(v) => setDuration(Math.max(1, Math.min(60, v)))} min={1} max={60} step={1} suffix="sec" className="w-full text-center pr-[12px]" theme="dark" />
            </Field>

            <Field label="FPS" icon={<IconFps className={ICON} />} theme="dark">
              <SegmentedControl className="w-full" theme="dark" value={fps} onChange={setFps} options={[
                { label: '24', value: '24' },
                { label: '30', value: '30' },
                { label: '60', value: '60' },
              ]} />
            </Field>

            <Field label="Width" icon={<IconVideoWidth className={ICON} />} theme="dark">
              <NumberInput className="w-full" theme="dark" aria-label="Video width" min={1} max={MAX_PX} step={1} value={animWidth} onChange={(v) => setAnimWidth(clampPx(v))} suffix="px" />
            </Field>

            {/* The video renderer supports 1x and 2x */}
            <Field label="Scale" icon={<IconExportScale className={ICON} />} theme="dark">
              <SegmentedControl className="w-full" theme="dark" value={animScale} onChange={setAnimScale} options={[
                { label: '1X', value: '1X' },
                { label: '2X', value: '2X' },
              ]} />
            </Field>

            {hint && <p className="text-ds-value text-ds-popover-fg-muted px-[2px]">{hint}</p>}
          </>
        )}
      </div>

      {/* Export Action Button */}
      <button
        type="button"
        disabled={cssProblem !== null}
        className="relative overflow-hidden w-full bg-ds-popover-fg hover:bg-ds-popover-fg/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-ds-control flex items-center justify-center py-[7.5px] cursor-pointer mt-1"
        onClick={handleExport}
      >
        {/* Progress fill — scaleX only, never width (CLAUDE.md) */}
        {isExporting && (
          <div
            className="absolute inset-0 bg-ds-popover-fg-muted/40 origin-left transition-transform duration-200"
            style={{ transform: `scaleX(${progress})` }}
          />
        )}
        <div className="relative flex gap-[6px] items-center" aria-live="polite">
          {isExporting ? (
            <span className="font-medium text-ds-ui text-ds-popover-control">
              {status === 'rendering' ? 'Rendering' : 'Encoding'} {Math.round(progress * 100)}% · Cancel
            </span>
          ) : (
            <>
              <IconExportAction className="w-[14px] h-[14px] text-ds-popover-control" />
              <span className="font-medium text-ds-ui text-ds-popover-control">
                Export {format}
              </span>
            </>
          )}
        </div>
      </button>

      {error && (
        <p className="text-ds-value text-ds-popover-danger px-[2px]" role="alert">{error}</p>
      )}

      {output && (
        <div className="flex justify-between items-center px-[2px] mt-1">
          <span className="text-ds-value text-ds-popover-fg-muted">Output</span>
          <div className="bg-ds-popover-active rounded-ds-chip px-[6px] py-[2px]">
            <span className="text-ds-value text-ds-popover-fg">{output}</span>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { useStore } from '../../store';
import { buildAnimatedConfigFrom } from '../../components/export/exportConfig';
import { drawFrame, prepareFrame, type FrameFit } from '../../renderers/export/AnimatedExportRenderer';
import { cn } from '../design-system/cn';

export type EditorState = ReturnType<typeof useStore.getState>;

const MAX_DPR = 2;
const FITS: Record<'contain' | 'cover', FrameFit> = {
  contain: { mode: 'contain', snap: true },
  cover: { mode: 'cover', minCell: 7, snap: true },
};

/**
 * A design playing live, drawn with the export renderer (prepareFrame / drawFrame), the path
 * the projects page previews use. It fills its parent; one rAF loop, no React state per frame.
 * The loop stops offscreen and draws one still frame under reduced motion. A new `state`
 * redraws it (the landing page's graph changes it on click).
 */
export function LivePattern({ state, fit = 'cover', className }: { state: EditorState; fit?: 'contain' | 'cover'; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!box || !canvas || !ctx) return;

    let cfg: ReturnType<typeof buildAnimatedConfigFrom>;
    try {
      cfg = buildAnimatedConfigFrom(state, 'solid');
    } catch {
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let prepared: ReturnType<typeof prepareFrame> | null = null;
    let frame = 0;
    let visible = true;

    const draw = (now: number) => {
      if (prepared) drawFrame(ctx, prepared, now / 1000, reduced);
    };
    const loop = (now: number) => {
      draw(now);
      frame = visible && !reduced ? requestAnimationFrame(loop) : 0;
    };
    const start = () => { if (!frame && visible && !reduced) frame = requestAnimationFrame(loop); };

    const sizes = new ResizeObserver(() => {
      const r = box.getBoundingClientRect();
      const scale = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(r.width * scale));
      canvas.height = Math.max(1, Math.round(r.height * scale));
      prepared = prepareFrame(cfg, canvas.width / scale, canvas.height / scale, scale, FITS[fit]);
      draw(performance.now());
      start();
    });
    sizes.observe(box);
    const seen = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1]?.isIntersecting ?? true;
      if (visible) start();
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    });
    seen.observe(box);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
    };
  }, [state, fit]);

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block w-full h-full" />
    </div>
  );
}

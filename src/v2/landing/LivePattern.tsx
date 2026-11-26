import { useEffect, useRef } from 'react';
import { useStore } from '../../store';
import { buildAnimatedConfigFrom } from '../../components/export/exportConfig';
import { drawFrame, prepareFrame, type FrameFit } from '../../renderers/export/AnimatedExportRenderer';
import { cn } from '../design-system/cn';

export type EditorState = ReturnType<typeof useStore.getState>;

type Config = ReturnType<typeof buildAnimatedConfigFrom>;
type Prepared = ReturnType<typeof prepareFrame>;

const MAX_DPR = 2;
/** Longest step the clock takes in one frame, so a stalled tab doesn't jump the motion */
const MAX_STEP = 0.1;
/** With `dissolve`: how long a changed design takes to come in, at most (ms) */
const FADE_MS = 300;
/** With `dissolve`: changes closer together than this are a drag, and draw straight (ms) */
const DRAG_MS = 24;
const FITS: Record<'contain' | 'cover', FrameFit> = {
  contain: { mode: 'contain', snap: true },
  cover: { mode: 'cover', minCell: 7, snap: true },
};

/**
 * A design playing live, drawn with the export renderer (prepareFrame / drawFrame), the path
 * the projects page previews use. It fills its parent; one rAF loop, no React state per frame.
 *
 * The canvas, its size and visibility observers and the loop are set up once; a new `state`
 * swaps in the new design and redraws (the landing graph changes it on click, the hero's editor
 * on every control change). The clock only runs while `playing`: paused, it holds the frame. The
 * loop stops offscreen and while paused, and draws one still frame under reduced motion.
 *
 * With `dissolve` (the hero's editor), a changed design fades in over the one before instead of
 * cutting: the last frame is kept on a second canvas and drawn over the new one, thinning out.
 * It fades for as long as it's been since the change before (up to FADE_MS), so a click's change
 * takes its time, a slider's coarse steps blend into each other, and a smooth drag, which
 * changes every frame, draws straight.
 */
export function LivePattern({ state, fit = 'cover', playing = true, density = 1, dissolve = false, transparent = false, className }: {
  state: EditorState;
  fit?: 'contain' | 'cover';
  playing?: boolean;
  /** Draw the marks alone, without the design's background, over whatever is behind (a photo) */
  transparent?: boolean;
  /** Extra pixels per CSS pixel, for a canvas shown larger than its layout size (a zoomed parent) */
  density?: number;
  /** Fade a changed design in over the last one, rather than cut to it */
  dissolve?: boolean;
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** What the loop reads; the effects below write it */
  const live = useRef({
    cfg: null as Config | null,
    fit: FITS[fit],
    playing,
    /** Redraws now and restarts the loop if it should run; set once the canvas is ready.
     *  `fade` dissolves from what was showing. */
    refresh: (() => {}) as (fade?: boolean) => void,
  });

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!box || !canvas || !ctx) return;
    const shared = live.current;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let prepared: Prepared | null = null;
    let frame = 0;
    let visible = true;
    let clock = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    // The dissolve: the frame from before the change, when it began, and how long it runs (0: none)
    let ghost: HTMLCanvasElement | null = null;
    let ghostCtx: CanvasRenderingContext2D | null = null;
    let changed = 0;
    let fadeFrom = 0;
    let fadeMs = 0;

    const prepare = () => {
      const { cfg } = shared;
      prepared = cfg && width > 0 ? prepareFrame(cfg, width, height, dpr, shared.fit) : null;
    };
    /** Keeps what the canvas shows now (mid-fade included), to fade out over the next design */
    const hold = (now: number, ms: number) => {
      if (!ghost) {
        ghost = document.createElement('canvas');
        ghostCtx = ghost.getContext('2d');
      }
      if (!ghostCtx) return;
      if (ghost.width !== canvas.width || ghost.height !== canvas.height) {
        ghost.width = canvas.width;
        ghost.height = canvas.height;
      }
      ghostCtx.globalCompositeOperation = 'copy';
      ghostCtx.drawImage(canvas, 0, 0);
      fadeFrom = now;
      fadeMs = ms;
    };
    const paint = (now: number) => {
      if (!prepared) return;
      drawFrame(ctx, prepared, clock, reduced);
      if (!fadeMs || !ghost) return;
      const k = Math.max(0, (now - fadeFrom) / fadeMs);
      if (k >= 1) { fadeMs = 0; return; }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1 - k * k * (3 - 2 * k);
      ctx.drawImage(ghost, 0, 0);
      ctx.restore();
    };
    const loop = (now: number) => {
      if (shared.playing && last) clock += Math.min(MAX_STEP, (now - last) / 1000);
      last = now;
      paint(now);
      frame = visible && !reduced && shared.playing ? requestAnimationFrame(loop) : 0;
    };
    const refresh = (fade = false) => {
      const now = performance.now();
      if (fade) {
        const gap = now - changed;
        changed = now;
        // Only while the loop runs, which is what thins the old frame out
        if (gap >= DRAG_MS && prepared && visible && !reduced && shared.playing) hold(now, Math.min(gap, FADE_MS));
      }
      prepare();
      paint(now);
      if (!frame && visible && !reduced && shared.playing) {
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    shared.refresh = refresh;

    const sizes = new ResizeObserver(() => {
      const r = box.getBoundingClientRect();
      dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1) * density;
      // Layout size, not the on-screen box: a scaled parent (the hero's editor) mustn't shrink it
      width = box.offsetWidth || r.width;
      height = box.offsetHeight || r.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      // The kept frame is the old size
      fadeMs = 0;
      refresh();
    });
    sizes.observe(box);
    const seen = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1]?.isIntersecting ?? true;
      if (visible) refresh();
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    });
    seen.observe(box);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      shared.refresh = () => {};
    };
  }, [density]);

  useEffect(() => {
    try {
      live.current.cfg = buildAnimatedConfigFrom(state, transparent ? 'transparent' : 'solid');
    } catch {
      live.current.cfg = null;
    }
    live.current.fit = FITS[fit];
    live.current.refresh(dissolve);
  }, [state, fit, dissolve, transparent]);

  useEffect(() => {
    live.current.playing = playing;
    live.current.refresh();
  }, [playing]);

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block w-full h-full" />
    </div>
  );
}

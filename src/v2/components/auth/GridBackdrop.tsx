import { useEffect, useRef } from 'react';
import { generateGrid } from '../../../core/grid';
import { computeField, computeNoise, NOISE_DEFAULTS } from '../../../core/field';
import { applyEasing, computeDelays } from '../../../core/motion';
import { drawMark, type DashOptions, type MarkGeometry } from '../../../core/marks';
import { cn } from '../../design-system/cn';
import { BACKDROPS, RECIPES, type BackdropVariant } from './backdrops';

interface GridBackdropProps {
  /** Backgrounds shown in turn, each passing into the next; one stays put */
  sequence?: readonly BackdropVariant[];
  /** px between mark centres */
  cellSize?: number;
  /** React to the pointer */
  interactive?: boolean;
  /** Re-reads the colours when the theme changes */
  theme: string;
  className?: string;
}

const ALL: readonly BackdropVariant[] = BACKDROPS.map((b) => b.value);

const HOLD = 9;      // seconds each background holds
const CHANGE = 2.6;  // seconds a change takes to cross the screen
const EDGE = 0.15;   // share of the change one mark takes to turn over
const LENS = 130;    // px reach of the pointer
const MODIFIERS = { invert: false, clampEnabled: false, clampMin: 0, clampMax: 1, quantize: 0 };
const FLOW_NOISE = { scale: 2.4, octaves: 3, persistence: 0.5, lacunarity: 2, seed: 11 };
const CLOUD_NOISE = { ...NOISE_DEFAULTS, scale: 0.35, swirl: 0.5, complexity: 3, seed: 5 };
const TWO_PI = Math.PI * 2;

/**
 * A full-bleed field of Dottra marks, drawn with the app's engine: generateGrid,
 * computeField, computeNoise, computeDelays, applyEasing and drawMark. Colours come from the
 * design tokens, so it follows the theme. Marks near the pointer lift (dashes turn to face it).
 *
 * With several backgrounds it moves through them in turn. A change arrives the way the next
 * background moves (rings from the centre, a beam, a scan line, noise patches): each mark
 * shrinks away and comes back as the new mark, lit as the edge passes. Every instance keeps
 * time from the page clock, so two on one page change together. A still frame of the first
 * background with reduced motion.
 *
 * One rAF loop, no React state while it runs, no allocation inside it (CLAUDE.md).
 */
export function GridBackdrop({ sequence = ALL, cellSize = 18, interactive = true, theme, className }: GridBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // An inline array would be a new one each render; key the effect on its contents
  const order = sequence.join(',');

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const recipes = (order.split(',') as BackdropVariant[]).map((v) => RECIPES[v]);
    const stages = recipes.length;
    const cell = cellSize;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tokens = getComputedStyle(canvas);
    const token = (name: string, fallback: string) => tokens.getPropertyValue(name).trim() || fallback;
    const REST = token('--ds-fg-subtle', '#999999');
    const LIFT = token('--ds-fg', '#333333');
    const ACCENT = token('--ds-accent', '#ff4800');

    // Reused every frame
    const geometry: MarkGeometry = { base_scale: 0, width: 1, height: 1, length: 1, thickness: 1, aspect_ratio: 1, head_size: 1, tail_size: 0 };
    const options: DashOptions = { length: 1, thickness: 1, cap: 'round' };
    let width = 0, height = 0, count = 0;
    let xs: Float32Array = new Float32Array(0), ys: Float32Array = new Float32Array(0);
    let seeds: Float32Array = new Float32Array(0);
    // Per background: when each mark lights, where it points, and when a change reaches it
    let delays: Float32Array[] = [], angles: Float32Array[] = [], arrivals: Float32Array[] = [];

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, strength: 0, target: 0 };
    let frame = 0;

    function build() {
      const rect = canvas!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = Math.max(1, Math.round(width * dpr));
      canvas!.height = Math.max(1, Math.round(height * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.ceil(width / cell) + 2;
      const rows = Math.ceil(height / cell) + 2;
      const cells = generateGrid(rows, cols, cell);
      count = cells.length;
      // computeField works in normalised x and y; scale y by the grid's shape so rings stay
      // round, angles are true and noise isn't stretched on a wide screen
      const aspect = (rows - 1) / Math.max(1, cols - 1);
      const even = cells.map((c) => ({ ...c, ny: c.ny * aspect }));
      const centre = { x: 0.5, y: 0.5 * aspect };
      const noise = computeNoise(cells, 7);
      seeds = noise;

      // The editor turns flow-noise values into rotation the same way (value × 360°)
      const level = new Float32Array(count);
      const flowAngles = recipes.some((r) => r.flow)
        ? computeField(even, { fieldType: 'flow-noise', origin: centre, modifiers: MODIFIERS, flowNoise: FLOW_NOISE }).map((v) => v * 360)
        : level;

      delays = [];
      angles = [];
      arrivals = [];
      for (const r of recipes) {
        const field = computeField(r.timing.startsWith('directional') ? cells : even, {
          fieldType: r.timing, origin: centre, modifiers: MODIFIERS, noiseConfig: CLOUD_NOISE,
        });
        delays.push(computeDelays(field, noise, r.travel, r.jitter));
        angles.push(r.flow ? flowAngles : level);
        // A change into this background follows its own field, a little ragged at the edge
        let min = Infinity, max = -Infinity;
        for (let i = 0; i < count; i++) { if (field[i]! < min) min = field[i]!; if (field[i]! > max) max = field[i]!; }
        const span = max - min || 1;
        const arrive = new Float32Array(count);
        for (let i = 0; i < count; i++) arrive[i] = ((field[i]! - min) / span) * (1 - EDGE - 0.06) + noise[i]! * 0.06;
        arrivals.push(arrive);
      }

      xs = new Float32Array(count);
      ys = new Float32Array(count);
      const offsetX = (width - (cols - 1) * cell) / 2;
      const offsetY = (height - (rows - 1) * cell) / 2;
      for (let i = 0; i < count; i++) {
        xs[i] = cells[i]!.x - cell / 2 + offsetX;
        ys[i] = cells[i]!.y - cell / 2 + offsetY;
      }
    }

    function draw(time: number) {
      ctx!.clearRect(0, 0, width, height);

      // Which background is up, and whether it's changing into the next
      const step = Math.floor(time / (HOLD + CHANGE));
      const into = time - step * (HOLD + CHANGE);
      const from = step % stages;
      const to = (from + 1) % stages;
      const changing = stages > 1 && into > HOLD;
      const progress = changing ? (into - HOLD) / CHANGE : 0;
      const arrive = arrivals[to]!;

      // The pointer eases in and out rather than jumping
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      pointer.strength += (pointer.target - pointer.strength) * 0.08;
      const lensOn = pointer.strength > 0.01;

      for (let i = 0; i < count; i++) {
        // Mid-change: shrink the old mark away, grow the new one, lit while it turns over
        let k = from;
        let shown = 1;
        let flash = 0;
        if (changing) {
          const local = (progress - arrive[i]!) / EDGE;
          if (local >= 1) k = to;
          else if (local > 0) {
            flash = Math.sin(local * Math.PI);
            if (local < 0.5) shown = applyEasing(1 - local * 2, 'ease-out');
            else { k = to; shown = applyEasing(local * 2 - 1, 'ease-out'); }
          }
        }
        const r = recipes[k]!;

        // Where this mark is in the passing wave: 0 as it arrives, `crest` as it leaves
        let phase = ((time - delays[k]![i]!) / r.period) % 1;
        if (phase < 0) phase += 1;
        let wave = 0;
        if (phase < r.crest) {
          const p = phase / r.crest;
          if (r.wave === 'pulse') wave = applyEasing(1 - Math.abs(p * 2 - 1), 'ease-in-out');
          else if (r.wave === 'trail') wave = (1 - p) * (1 - p);
          else { const s = 0.5 - 0.5 * Math.cos(p * TWO_PI); wave = s * s * s; }
        }

        const turns = r.mark === 'dash';
        let lens = 0;
        let toward = 0;
        if (lensOn) {
          const dx = pointer.x - xs[i]!;
          const dy = pointer.y - ys[i]!;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < LENS) {
            lens = applyEasing(1 - d / LENS, 'ease-in') * pointer.strength;
            if (turns) toward = (Math.atan2(dy, dx) * 180) / Math.PI;
          }
        }

        let energy = wave > lens ? wave : lens;
        if (flash > energy) energy = flash;
        // Each mark breathes slowly on its own noise
        const twinkle = 0.5 + 0.5 * Math.sin(time * 0.9 + seeds[i]! * 18);
        const alpha = r.dim + 0.3 * twinkle + 0.55 * energy;
        const color = energy > r.hot ? ACCENT : energy > 0.3 ? LIFT : REST;

        let rotation = angles[k]![i]! + r.spin * energy;
        if (r.flow) rotation += Math.sin(time * 0.5 + seeds[i]! * 6.28) * 10;
        if (turns && lens > 0) {
          // Turn toward the pointer the short way round
          const diff = ((toward - rotation + 540) % 360) - 180;
          rotation += diff * lens;
        }

        const size = (r.rest + (r.peak - r.rest) * energy) * shown;
        if (r.mark === 'dash' || r.mark === 'cross') {
          geometry.base_scale = cell;
          geometry.length = size;
          geometry.thickness = (1.1 + 1.1 * energy) * (0.4 + 0.6 * shown);
        } else {
          geometry.base_scale = cell * size;
        }
        drawMark(ctx!, r.mark, xs[i]!, ys[i]!, geometry, rotation, alpha > 1 ? 1 : alpha, options, color);
      }
    }

    const loop = (now: number) => {
      draw(now / 1000);
      frame = requestAnimationFrame(loop);
    };

    // With reduced motion: one still frame of the first background, a wave part-way across
    const still = () => draw(recipes[0]!.travel * 0.5);

    build();
    if (reduced) still();
    else frame = requestAnimationFrame(loop);

    const resize = new ResizeObserver(() => { build(); if (reduced) still(); });
    resize.observe(canvas);

    // Scrolled away (the landing page's hero), the loop stops; it picks up from the page clock
    const seen = new IntersectionObserver((entries) => {
      if (reduced) return;
      const visible = entries[entries.length - 1]?.isIntersecting ?? true;
      if (visible && !frame) frame = requestAnimationFrame(loop);
      else if (!visible && frame) { cancelAnimationFrame(frame); frame = 0; }
    });
    seen.observe(canvas);

    // The canvas sits behind the content, so follow the pointer on the window
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (pointer.target === 0) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
      pointer.target = 1;
    };
    const onLeave = () => { pointer.target = 0; };
    if (interactive && !reduced) {
      window.addEventListener('pointermove', onMove);
      document.documentElement.addEventListener('pointerleave', onLeave);
    }

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [order, cellSize, interactive, theme]);

  return <canvas ref={canvasRef} aria-hidden="true" className={cn("block w-full h-full pointer-events-none", className)} />;
}

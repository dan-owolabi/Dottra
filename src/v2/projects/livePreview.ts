import { buildAnimatedConfigFrom } from '../../components/export/exportConfig';
import {
  drawFrame,
  prepareFrame,
  type AnimatedFrameConfig,
  type FrameFit,
  type PreparedFrame,
} from '../../renderers/export/AnimatedExportRenderer';
import { useStore } from '../../store';
import { designToState } from '../../store/design';
import { decodeDesign } from '../cloud/designCodec';
import { getProject } from './api';

/**
 * Live previews for the projects page.
 *
 * - A tile fetches its design only when it comes near the screen (one IntersectionObserver per
 *   scroll root), a few at a time. Until its first frame is drawn it's the skeleton fill.
 * - Every preview fills its tile (cover, cropped from the centre) with cells no smaller than
 *   MIN_CELL_PX, snapped to device pixels, so dense and sparse designs read alike. Marks outside
 *   the crop aren't drawn, so a dense design costs no more than a sparse one.
 * - At rest a tile shows a still frame (the design without motion, like a static export). It
 *   plays while hovered or focused; the featured tile (the latest edit) plays all the time.
 *   Reduced motion: nothing plays on its own.
 * - One requestAnimationFrame loop draws with the export renderer's prepareFrame/drawFrame,
 *   writes to canvases only (no React state) and stops when nothing needs drawing. Each frame
 *   draws for at most FRAME_BUDGET_MS; tiles it doesn't reach go first next frame.
 */

type EditorState = ReturnType<typeof useStore.getState>;

interface Tile {
  id: string;
  /** The picture area: observed for visibility and size */
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  cfg: AnimatedFrameConfig | null;
  prepared: PreparedFrame | null;
  /** The design has motion (motion type isn't None) */
  moves: boolean;
  featured: boolean;
  /** CSS size of the canvas and its device pixels per CSS pixel */
  width: number;
  height: number;
  scale: number;
  visible: boolean;
  hovered: boolean;
  requested: boolean;
  /** Needs one draw even when not playing (its first still frame, after a resize or a hover) */
  dirty: boolean;
  shown: boolean;
  /** How long its last draw took, in ms: lets the loop skip a tile that won't fit this frame */
  cost: number;
}

const MAX_DPR = 2;
const MAX_LOADS = 3;
/** Drawing time per frame across all tiles (a mark costs about 2µs to draw) */
const FRAME_BUDGET_MS = 6;
/** Smallest preview cell, in CSS px: denser designs show as a centre crop, never as moiré */
const MIN_CELL_PX = 7;
const PREVIEW_FIT: FrameFit = { mode: 'cover', minCell: MIN_CELL_PX, snap: true };

const tiles: Tile[] = [];
const byElement = new Map<Element, Tile>();
// Designs don't change while the page is open (editing happens on /p/:id), so id is enough
const designs = new Map<string, Promise<EditorState | null>>();
const queue: Array<() => void> = [];
let loading = 0;
let raf = 0;
/** Where the next frame starts drawing, so tiles past the budget aren't always the same ones */
let cursor = 0;
const startedAt = typeof performance !== 'undefined' ? performance.now() : 0;

const reducedMotion = typeof window !== 'undefined'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

// ── Loading ─────────────────────────────────────────────────────────────────

function runQueue() {
  while (loading < MAX_LOADS && queue.length) {
    loading++;
    queue.shift()!();
  }
}

/** The project's design as a full editor state (null if it can't be read) */
function loadDesign(id: string): Promise<EditorState | null> {
  let pending = designs.get(id);
  if (!pending) {
    pending = new Promise<EditorState | null>((resolve) => {
      queue.push(() => {
        getProject(id)
          .then((project) => {
            const design = decodeDesign(project.data);
            resolve(design ? { ...useStore.getInitialState(), ...designToState(design) } as EditorState : null);
          })
          .catch(() => {
            designs.delete(id); // a later visit may succeed
            resolve(null);
          })
          .finally(() => { loading--; runQueue(); });
      });
      runQueue();
    });
    designs.set(id, pending);
  }
  return pending;
}

// ── Drawing ─────────────────────────────────────────────────────────────────

const playing = (t: Tile) =>
  t.visible && t.moves && (t.hovered || (t.featured && !reducedMotion?.matches));

/** Fit the design to the tile (outside the loop: it allocates) */
function prepare(t: Tile) {
  if (!t.cfg || t.width === 0 || t.height === 0) return;
  t.prepared = prepareFrame(t.cfg, t.width, t.height, t.scale, PREVIEW_FIT);
  t.dirty = true;
}

const needsDraw = (t: Tile) => !!t.prepared && !!t.ctx && t.visible && (t.dirty || playing(t));

function frame(now: number) {
  raf = 0;
  const time = (now - startedAt) / 1000;
  const start = performance.now();
  const n = tiles.length;
  let again = false;
  let drawn = 0;
  let k = 0;
  for (; k < n; k++) {
    const t = tiles[(cursor + k) % n]!;
    if (!needsDraw(t)) continue;
    // Won't fit in what's left of the budget: this tile and the rest go first next frame.
    // The first tile of a frame always draws, so a heavy one still moves.
    const before = performance.now();
    if (drawn > 0 && before - start + t.cost > FRAME_BUDGET_MS) { again = true; break; }
    const live = playing(t);
    drawFrame(t.ctx!, t.prepared!, time, !live);
    t.cost = performance.now() - before;
    drawn++;
    t.dirty = false;
    if (!t.shown) { t.shown = true; t.canvas.dataset.ready = ''; }
    if (live) again = true;
  }
  cursor = n ? (cursor + k) % n : 0;
  if (again) raf = requestAnimationFrame(frame);
}

function kick() {
  if (!raf) raf = requestAnimationFrame(frame);
}

// ── Observers ───────────────────────────────────────────────────────────────

function onDesign(t: Tile, state: EditorState | null) {
  if (!tiles.includes(t) || !state) return;
  try {
    t.cfg = buildAnimatedConfigFrom(state, 'solid');
  } catch {
    return; // stays the skeleton
  }
  t.moves = state.animationType !== 'none';
  prepare(t);
  kick();
}

// One visibility observer per scroll container: tiles inside an element marked
// data-preview-root load relative to it, so the 200px head start applies within its scroll
const visibility = new Map<Element | null, IntersectionObserver>();
let sizes: ResizeObserver | null = null;

function onVisibility(entries: IntersectionObserverEntry[]) {
  for (const entry of entries) {
    const t = byElement.get(entry.target);
    if (!t) continue;
    t.visible = entry.isIntersecting;
    if (t.visible && !t.requested) {
      t.requested = true;
      void loadDesign(t.id).then((state) => onDesign(t, state));
    }
  }
  kick();
}

/**
 * Size the canvas to whole device pixels: the exact device-pixel box where the browser reports
 * it (so nothing is resampled), else the CSS size × devicePixelRatio, capped at MAX_DPR.
 */
function onResize(entries: ResizeObserverEntry[]) {
  for (const entry of entries) {
    const t = byElement.get(entry.target);
    if (!t) continue;
    const ratio = window.devicePixelRatio || 1;
    const scale = Math.min(MAX_DPR, ratio);
    const box = ratio <= MAX_DPR ? entry.devicePixelContentBoxSize?.[0] : undefined;
    const pw = box ? box.inlineSize : Math.max(1, Math.round(entry.contentRect.width * scale));
    const ph = box ? box.blockSize : Math.max(1, Math.round(entry.contentRect.height * scale));
    if (pw === t.canvas.width && ph === t.canvas.height && scale === t.scale) continue;
    t.canvas.width = pw;
    t.canvas.height = ph;
    t.scale = scale;
    t.width = pw / scale;
    t.height = ph / scale;
    prepare(t);
  }
  kick();
}

function observers(root: Element | null) {
  let seen = visibility.get(root);
  if (!seen) {
    seen = new IntersectionObserver(onVisibility, { root, rootMargin: '200px' });
    visibility.set(root, seen);
  }
  sizes ??= new ResizeObserver(onResize);
  return { visibility: seen, sizes };
}

reducedMotion?.addEventListener('change', () => {
  // The featured tile starts or stops; a stopped one goes back to its still frame
  for (const t of tiles) if (t.featured) t.dirty = true;
  kick();
});

// ── API for ProjectCard ─────────────────────────────────────────────────────

/** Start previewing a project in `canvas`, sized to `el`. Returns the cleanup. */
export function registerPreview(id: string, el: HTMLElement, canvas: HTMLCanvasElement): () => void {
  const t: Tile = {
    id, el, canvas, ctx: canvas.getContext('2d'),
    cfg: null, prepared: null, moves: false, featured: false,
    width: 0, height: 0, scale: 1,
    visible: false, hovered: false, requested: false, dirty: false, shown: false, cost: 0,
  };
  tiles.push(t);
  byElement.set(el, t);
  const { visibility: v, sizes: s } = observers(el.closest('[data-preview-root]'));
  v.observe(el);
  try {
    s.observe(el, { box: 'device-pixel-content-box' });
  } catch {
    s.observe(el); // browsers without device-pixel boxes round instead
  }

  return () => {
    v.unobserve(el);
    s.unobserve(el);
    byElement.delete(el);
    tiles.splice(tiles.indexOf(t), 1);
  };
}

/** Pointer or keyboard focus on a tile: it plays while that lasts, then returns to its still frame */
export function setPreviewHover(el: HTMLElement, on: boolean) {
  const t = byElement.get(el);
  if (!t || t.hovered === on) return;
  t.hovered = on;
  t.dirty = true;
  kick();
}

/** The featured tile (the latest edit) plays without a hover */
export function setPreviewFeatured(el: HTMLElement, on: boolean) {
  const t = byElement.get(el);
  if (!t || t.featured === on) return;
  t.featured = on;
  t.dirty = true;
  kick();
}

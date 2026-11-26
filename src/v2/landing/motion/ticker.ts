/**
 * One requestAnimationFrame loop for the landing page's scroll-linked motion, as GSAP's ticker is:
 * the smooth scroller runs first (order 0), so every effect after it reads the scroll it has just
 * written, in the same frame. A tick returns true while it needs frames of its own (an easing
 * that hasn't settled); scrolling and resizing wake the loop too. Once nothing needs a frame the
 * loop sleeps. No allocation per frame, and no React state.
 */
export type Tick = (now: number, dt: number) => boolean | void;

interface Entry { tick: Tick; order: number }

const entries: Entry[] = [];
let frame = 0;
let last = 0;
let listening = false;

function run(now: number) {
  frame = 0;
  // Seconds since the last frame; a stalled tab mustn't jump the easing
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
  last = now;
  let more = false;
  for (let i = 0; i < entries.length; i++) if (entries[i]!.tick(now, dt)) more = true;
  if (more) frame = requestAnimationFrame(run);
  else last = 0;
}

/** Runs every tick on the next frame (and on, while any asks for more) */
export function wake() {
  if (!frame) frame = requestAnimationFrame(run);
}

/** Adds a tick; lower `order` runs first. Returns its removal. */
export function addTick(tick: Tick, order = 1): () => void {
  const entry = { tick, order };
  let at = entries.length;
  while (at > 0 && entries[at - 1]!.order > order) at--;
  entries.splice(at, 0, entry);
  if (!listening) {
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    listening = true;
  }
  wake();
  return () => {
    const i = entries.indexOf(entry);
    if (i >= 0) entries.splice(i, 1);
    if (!entries.length && listening) {
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      listening = false;
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  };
}

/** Whether the page asks for less motion; read once, as the rest of the landing page does */
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A mouse or trackpad that hovers: the pointer effects and the smoothed wheel are for these */
export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

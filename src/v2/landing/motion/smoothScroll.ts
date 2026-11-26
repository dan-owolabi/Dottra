import { addTick, finePointer, reducedMotion, wake } from './ticker';

/**
 * Smoothed scrolling for mouse wheels and trackpads, as Lenis and GSAP's ScrollSmoother do it, but
 * on the window's own scroll: each wheel turn moves a target, and every frame the page eases
 * toward it (`window.scrollTo`), so `position: sticky`, IntersectionObserver and CSS scroll
 * timelines keep working. Left to the browser: touch, zoom (ctrl + wheel), sideways wheels (the
 * How it works row), wheels over something that can still scroll that way, and anyone asking for
 * less motion. Keys, the scrollbar, focus and find-in-page scroll natively; the smoother sees the
 * page move under it and lets go.
 */

/** How fast the scroll closes on its target, per second: Lenis's 0.1 a frame at 60Hz (-60·ln 0.9) */
export const RATE = 6.3;
/** Pixels in a wheel "line" (Firefox on Windows reports lines) */
const LINE = 16;
/** Closer than this, the scroll is at its target */
const SETTLED = 0.5;
/** The page moving more than this between two frames wasn't us */
const MOVED = 2;

/** A wheel delta in pixels, whatever unit the browser reported it in */
export function wheelPixels(delta: number, mode: number, page: number) {
  return mode === 1 ? delta * LINE : mode === 2 ? delta * page : delta;
}

/** Where a value easing toward `target` at `rate` is after `dt` seconds: the same at any frame rate */
export function damp(current: number, target: number, dt: number, rate = RATE) {
  return target + (current - target) * Math.exp(-rate * dt);
}

/** The house movement curve, cubic-bezier(0.77, 0, 0.175, 1): an ease-in-out quart */
export function glide(t: number) {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

/** How long a glide of `distance` pixels takes: 600ms, plus a quarter millisecond a pixel, up to 1.2s */
export function glideMs(distance: number) {
  return Math.min(1200, 600 + Math.abs(distance) * 0.25);
}

let on = false;
let target = 0;
let current = 0;
/** Where we last put the page */
let written = -1;
let easing = false;
let gliding = false;
let glideFrom = 0;
let glideTo = 0;
let glideStart = 0;
let glideLength = 0;

const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
const clamp = (y: number) => Math.min(maxScroll(), Math.max(0, y));

const stop = () => {
  easing = false;
  gliding = false;
};

/** Whether something between the wheel's target and the page can still scroll that way itself */
function scrollsItself(from: EventTarget | null, dy: number) {
  let el = from instanceof Element ? from : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el instanceof HTMLElement && el.scrollHeight > el.clientHeight) {
      const { overflowY } = getComputedStyle(el);
      if (overflowY === 'auto' || overflowY === 'scroll') {
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

function onWheel(e: WheelEvent) {
  if (e.ctrlKey || e.defaultPrevented) return;
  const page = window.innerHeight;
  const dy = wheelPixels(e.deltaY, e.deltaMode, page);
  const dx = wheelPixels(e.deltaX, e.deltaMode, page);
  if (Math.abs(dx) > Math.abs(dy) || scrollsItself(e.target, dy)) return;
  e.preventDefault();
  // Resting, or gliding to a link: start from where the page is now
  if (!easing || gliding) {
    current = window.scrollY;
    target = current;
    written = current;
    gliding = false;
  }
  target = clamp(target + dy);
  easing = true;
  wake();
}

function tick(now: number, dt: number) {
  if (!easing && !gliding) return false;
  // The page moved under us (a key, the scrollbar, focus): let go, and start from there next time
  if (written >= 0 && Math.abs(window.scrollY - written) > MOVED) {
    stop();
    written = -1;
    return false;
  }
  if (gliding) {
    const k = Math.min(1, (now - glideStart) / glideLength);
    current = glideFrom + (glideTo - glideFrom) * glide(k);
    if (k >= 1) stop();
  } else {
    current = damp(current, target, dt);
    if (Math.abs(target - current) < SETTLED) {
      current = target;
      stop();
    }
  }
  window.scrollTo(0, current);
  written = window.scrollY;
  return easing || gliding;
}

/**
 * Turns the smoother on for the page (fine pointers, motion allowed); returns its removal.
 * Keys and presses let go straight away, so a native scroll never fights a glide.
 */
export function startSmoothScroll(): () => void {
  if (on || !finePointer() || reducedMotion()) return () => {};
  on = true;
  const removeTick = addTick(tick, 0);
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', stop);
  window.addEventListener('pointerdown', stop);
  return () => {
    removeTick();
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('keydown', stop);
    window.removeEventListener('pointerdown', stop);
    stop();
    on = false;
  };
}

/** Glides the page to `y` (a link or tab to somewhere on the page); jumps under reduced motion */
export function scrollToY(y: number) {
  const to = clamp(y);
  if (!on) {
    window.scrollTo({ top: to, behavior: reducedMotion() ? 'auto' : 'smooth' });
    return;
  }
  glideFrom = window.scrollY;
  glideTo = to;
  glideStart = performance.now();
  glideLength = glideMs(to - glideFrom);
  current = glideFrom;
  target = to;
  written = glideFrom;
  easing = false;
  gliding = true;
  wake();
}

/** Glides to an element, keeping its `scroll-margin-top` */
export function scrollToElement(el: Element) {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  scrollToY(el.getBoundingClientRect().top + window.scrollY - margin);
}

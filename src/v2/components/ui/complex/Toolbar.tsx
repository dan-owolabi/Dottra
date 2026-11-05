import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { cn } from '../../../design-system/cn';

/**
 * Floating container for canvas controls. Holds the same primitives as the
 * sidebar (IconButton, SliderInput, Divider) — no toolbar-specific controls.
 * Always dark, like popovers: it's its own dark theme scope, so the primitives
 * inside pick up the dark tokens in both themes.
 *
 * When a control inside changes width (the zoom field opening), the bar's
 * layout switches in one step and the change is played back with transforms
 * only (CLAUDE.md: never animate width): see useFlip below.
 */
export function Toolbar({ children, className, 'aria-label': ariaLabel }: { children: ReactNode; className?: string; 'aria-label'?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useFlip(ref);

  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={ariaLabel}
      data-theme="dark"
      className={cn("v2-root relative isolate flex items-center gap-[4px] p-[6px]", className)}
    >
      {/* The bar's surface is its own layer, so it can be scaled while the bar's width changes */}
      <div
        aria-hidden
        data-flip-bg
        className="absolute inset-0 -z-10 rounded-ds-popover bg-ds-surface border border-ds-hairline shadow-ds-raised pointer-events-none"
      />
      {children}
    </div>
  );
}

const DURATION = 200;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'; // --dropdown-ease

type Box = { x: number; w: number };

/**
 * FLIP for the bar. A ResizeObserver fires after layout and before paint, so
 * each tracked element is measured at its new place and started from where it
 * was last seen, then eased home with a transform: translateX for a move,
 * scaleX for a resize.
 *
 * Tracked: the bar's surface, its direct children, and anything inside marked
 * `data-flip` (`data-flip="scale"` also resizes). A wrapper whose own width
 * changes is marked `data-flip-skip`; its children carry the marks instead.
 *
 * "Where it was last seen" includes a transform still running, so a reversal
 * mid-way (pointer out and back in) carries on from the current position
 * rather than jumping.
 */
function useFlip(ref: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const tracked = () =>
      Array.from(bar.querySelectorAll<HTMLElement>(':scope > :not([data-flip-skip]), [data-flip]'));

    // Layout box (transforms ignored) relative to the viewport
    const measure = () => {
      const barLeft = bar.getBoundingClientRect().left;
      const boxes = new Map<HTMLElement, Box>();
      for (const el of tracked()) {
        let x = 0;
        let node: HTMLElement | null = el;
        while (node && node !== bar) {
          x += node.offsetLeft;
          node = node.offsetParent as HTMLElement | null;
        }
        boxes.set(el, { x: barLeft + x, w: el.offsetWidth });
      }
      return boxes;
    };

    let last = measure();
    // Only this hook's own animations are cancelled, never CSS transitions or keyframes
    const running = new WeakMap<HTMLElement, Animation>();

    const ro = new ResizeObserver(() => {
      const next = measure();
      if (!reduced.matches) {
        for (const [el, to] of next) {
          const from = last.get(el);
          if (!from || to.w === 0) continue;
          // Where it is drawn right now, including any FLIP still running
          const t = getComputedStyle(el).transform;
          const m = new DOMMatrixReadOnly(t === 'none' ? undefined : t);
          const scales = el.hasAttribute('data-flip-bg') || el.getAttribute('data-flip') === 'scale';
          const seenX = from.x + m.e;
          const seenW = from.w * (scales ? m.a : 1);
          const dx = seenX - to.x;
          const sx = scales ? seenW / to.w : 1;
          running.get(el)?.cancel();
          if (Math.abs(dx) < 0.5 && Math.abs(sx - 1) < 0.005) continue;
          const anim = el.animate(
            [
              { transformOrigin: '0 0', transform: `translateX(${dx}px) scaleX(${sx})` },
              { transformOrigin: '0 0', transform: 'none' },
            ],
            { duration: DURATION, easing: EASE }
          );
          running.set(el, anim);
        }
      }
      last = next;
    });

    ro.observe(bar);

    // The bar can move without changing size (window resize, the panels
    // around the canvas), which the observer never sees. So its positions are
    // re-read whenever the pointer or focus arrives on it from outside, before
    // anything inside reacts: a bubbling listener on the bar runs before
    // React's, which sits on the root.
    const refresh = (e: PointerEvent | FocusEvent) => {
      if (!bar.contains(e.relatedTarget as Node | null)) last = measure();
    };
    const onResize = () => { last = measure(); };
    bar.addEventListener('pointerover', refresh);
    bar.addEventListener('focusin', refresh);
    window.addEventListener('resize', onResize);
    return () => {
      ro.disconnect();
      bar.removeEventListener('pointerover', refresh);
      bar.removeEventListener('focusin', refresh);
      window.removeEventListener('resize', onResize);
    };
  }, [ref]);
}

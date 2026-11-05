import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../../design-system/cn';

const SHOW_DELAY = 450; // hover intent before the first tooltip
const WARM_FOR = 400;   // after one closes, the next shows at once (moving along a toolbar)
const GAP = 6;          // between the control and the tooltip
const EDGE = 8;         // keep clear of the window edge

type Tip = { text: string; anchor: DOMRect; side: 'top' | 'bottom' };

const findTarget = (node: EventTarget | null) =>
  node instanceof Element ? node.closest<HTMLElement>('[data-tooltip]') : null;

/**
 * The app's one tooltip. Any element with `data-tooltip="Label"` gets it on hover (after a
 * short delay) or keyboard focus. IconButton and icon-only SegmentedControl options set the
 * attribute from their aria-label, so most controls need nothing extra.
 *
 * Inverse surface like popovers. Position is set without animation; only opacity and
 * transform animate (CLAUDE.md). It repeats the control's accessible name, so it's aria-hidden.
 */
export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const [shown, setShown] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const current = useRef<HTMLElement | null>(null);
  const shownRef = useRef(false);
  const closedAt = useRef(0);
  const clicked = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const cancel = () => window.clearTimeout(timer.current);

    const open = (el: HTMLElement) => {
      const text = el.dataset.tooltip;
      if (!text || !el.isConnected) return;
      const anchor = el.getBoundingClientRect();
      // Above by default; below when there's no room (e.g. the top header row)
      setTip({ text, anchor, side: anchor.top > 44 ? 'top' : 'bottom' });
      shownRef.current = true;
      setShown(true);
    };

    const close = () => {
      cancel();
      if (shownRef.current) closedAt.current = performance.now();
      current.current = null;
      shownRef.current = false;
      setShown(false);
    };

    const target = (el: HTMLElement, immediate: boolean) => {
      const warm = shownRef.current || performance.now() - closedAt.current < WARM_FOR;
      cancel();
      current.current = el;
      if (immediate || warm) open(el);
      else timer.current = window.setTimeout(() => open(el), SHOW_DELAY);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = findTarget(e.target);
      // A clicked control stays quiet until the pointer leaves it
      if (el && el === clicked.current) return;
      clicked.current = null;
      if (el === current.current) return;
      if (el) target(el, false);
      else if (current.current) close();
    };
    const onDown = (e: PointerEvent) => {
      clicked.current = findTarget(e.target);
      close();
    };
    const onFocusIn = (e: FocusEvent) => {
      const el = findTarget(e.target);
      if (el && (e.target as Element).matches(':focus-visible')) target(el, true);
    };
    const onFocusOut = (e: FocusEvent) => {
      if (findTarget(e.target) === current.current) close();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    // Pointer left the window
    const onOut = (e: PointerEvent) => { if (!e.relatedTarget) close(); };

    document.addEventListener('pointerover', onOver, true);
    document.addEventListener('pointerout', onOut, true);
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      cancel();
      document.removeEventListener('pointerover', onOver, true);
      document.removeEventListener('pointerout', onOut, true);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, []);

  // Centre on the control, kept inside the window
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || !tip) return;
    const { anchor, side } = tip;
    const w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.min(Math.max(anchor.left + anchor.width / 2 - w / 2, EDGE), window.innerWidth - w - EDGE);
    const top = side === 'top' ? anchor.top - GAP - h : anchor.bottom + GAP;
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }, [tip]);

  return (
    <div
      ref={panel}
      aria-hidden="true"
      className={cn(
        "fixed left-0 top-0 z-[100] pointer-events-none whitespace-nowrap",
        "px-[8px] py-[5px] rounded-ds-icon bg-ds-popover text-ds-popover-fg text-ds-value shadow-ds-popover",
        "transition-[opacity,translate] duration-150 ease-(--dropdown-ease) motion-reduce:transition-none",
        shown ? "opacity-100 translate-y-0" : cn("opacity-0", tip?.side === 'bottom' ? "-translate-y-[3px]" : "translate-y-[3px]")
      )}
    >
      {tip?.text}
    </div>
  );
}

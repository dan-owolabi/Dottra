import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCompact } from '../hooks/useCompact';
import { Button } from '../components/ui/primitives/Button';
import { placePopover } from './placement';
import { findTourTarget, type TourStep } from './steps';

/** The ring sits this far outside its target */
const OUTSET = 3;

/**
 * Walks through the editor one control at a time: an accent ring around the control and a
 * popover beside it (title, one line, Skip and Next). Non-modal: the editor stays usable.
 * Placement is written straight to the elements, so scrolling and resizing re-place without
 * a render. Each step enters with ds-enter (opacity and transform; none under reduced motion).
 */
export function Tour({ steps, onEnd }: { steps: readonly TourStep[]; onEnd: () => void }) {
  const compact = useCompact();
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const ring = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });

  // Escape ends the tour
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') end.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useLayoutEffect(() => {
    const ringEl = ring.current;
    const popEl = pop.current;
    if (!step || !ringEl || !popEl) return;

    const place = () => {
      const target = findTourTarget(step.id);
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const w = popEl.offsetWidth;
      const h = popEl.offsetHeight;
      if (!target) {
        // Its control left the screen (the layout changed): keep the popover, centred at the bottom
        ringEl.style.visibility = 'hidden';
        popEl.style.left = `${Math.max(8, (viewport.width - w) / 2)}px`;
        popEl.style.top = `${Math.max(8, viewport.height - h - 24)}px`;
        popEl.style.visibility = 'visible';
        return;
      }
      const r = target.getBoundingClientRect();
      Object.assign(ringEl.style, {
        left: `${r.left - OUTSET}px`,
        top: `${r.top - OUTSET}px`,
        width: `${r.width + OUTSET * 2}px`,
        height: `${r.height + OUTSET * 2}px`,
        visibility: 'visible',
      });
      const p = placePopover(r, w, h, viewport, compact ? step.compactSide : step.side, 12 + OUTSET);
      popEl.style.left = `${p.left}px`;
      popEl.style.top = `${p.top}px`;
      popEl.style.visibility = 'visible';
    };

    // Bring the control into view (Motion can sit below the sidebar's fold), then place
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    findTourTarget(step.id)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    place();
    // Focus follows the tour (once placed: hidden elements can't take focus)
    popEl.querySelector<HTMLButtonElement>('[data-tour-next]')?.focus({ preventScroll: true });

    const target = findTourTarget(step.id);
    const observer = new ResizeObserver(place);
    if (target) observer.observe(target);
    observer.observe(popEl);
    // Controls added or swapped (the left column collapsing to its rail, Field appearing above
    // Motion) move the target without resizing it. Elements only: the style writes in place()
    // are attribute changes, so they don't call it again.
    const mutations = new MutationObserver(place);
    mutations.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
    };
  }, [step, compact]);

  if (!step) return null;
  const last = index === steps.length - 1;

  return (
    <>
      <div ref={ring} aria-hidden="true" className="invisible fixed z-40 pointer-events-none">
        <div key={step.id} className="ds-enter w-full h-full rounded-ds-card border-2 border-ds-accent" />
      </div>

      <div ref={pop} role="dialog" aria-labelledby="tour-title" className="invisible fixed z-50">
        <div key={step.id} className="ds-enter w-[260px] bg-ds-popover rounded-ds-popover border border-ds-popover-active shadow-ds-popover p-[12px] flex flex-col gap-[12px]">
          <div className="flex flex-col gap-[4px]">
            <p className="text-ds-caption text-ds-popover-fg-muted">{index + 1} of {steps.length}</p>
            <h2 id="tour-title" className="text-ds-label font-medium text-ds-popover-fg">{step.title}</h2>
            <p className="text-ds-value text-ds-popover-fg-muted">{step.line}</p>
          </div>
          <div className="flex items-center justify-between">
            <Button
              size="sm"
              variant="ghost"
              className="text-ds-popover-fg-muted hover:bg-ds-popover-active hover:text-ds-popover-fg"
              onClick={() => end.current()}
            >
              Skip
            </Button>
            <Button data-tour-next size="sm" variant="accent" onClick={() => (last ? end.current() : setIndex(index + 1))}>
              {last ? 'Done' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

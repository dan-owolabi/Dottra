import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../../../design-system/cn';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name (the section shown) */
  label: string;
  children: ReactNode;
  /** Where it sits, relative to the nearest positioned ancestor (it anchors to the bottom) */
  className?: string;
  /** Its height whenever that changes (e.g. to keep what's behind it in view) */
  onResize?: (height: number) => void;
}

/** Past this many px, or a flick faster than FLICK px/ms, letting go closes the sheet */
const CLOSE_DRAG = 80;
const FLICK = 0.5;
/** A finger resting this long (ms) before letting go isn't flicking */
const REST = 100;

/**
 * A non-modal sheet that rises from the bottom over the canvas (phones): the canvas above stays
 * live. Up to half the screen tall; its content scrolls. Slides with translate only (CLAUDE.md:
 * transform and opacity), 250ms in and 150ms out, none under reduced motion. Drag the handle
 * down to close: it follows the finger, written straight to the element (no React render per
 * move). Closed, it's inert so focus and taps skip it. Colour pickers open against it
 * (data-popover-boundary).
 */
export function BottomSheet({ open, onClose, label, children, className, onResize }: BottomSheetProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef({ id: -1, startY: 0, lastY: 0, lastT: 0, velocity: 0 });

  // Layout height (offsetHeight ignores the slide, so this reports the open size)
  const report = useRef(onResize);
  useEffect(() => { report.current = onResize; });
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const observer = new ResizeObserver(() => report.current?.(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!sheet.current || drag.current.id !== -1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0 };
    sheet.current.style.transition = 'none';
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (e.pointerId !== d.id || !sheet.current) return;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.velocity = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    // Downward only: pulling up past open doesn't stretch it
    sheet.current.style.translate = `0 ${Math.max(0, e.clientY - d.startY)}px`;
  };

  const release = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (e.pointerId !== d.id || !sheet.current) return;
    d.id = -1;
    const moved = e.clientY - d.startY;
    const flick = e.timeStamp - d.lastT < REST && d.velocity > FLICK;
    // Hand back to the classes: from where the finger left it, either home or out
    sheet.current.style.transition = '';
    sheet.current.style.translate = '';
    if (moved > CLOSE_DRAG || flick) onClose();
  };

  return (
    <div
      ref={sheet}
      role="region"
      aria-label={label}
      aria-hidden={!open}
      inert={!open}
      data-popover-boundary
      className={cn(
        "absolute inset-x-0 bottom-0 z-30 flex flex-col max-h-[50dvh] bg-ds-surface rounded-t-ds-popover border border-b-0 border-ds-hairline shadow-ds-raised",
        "transition-[translate] ease-(--dropdown-ease) motion-reduce:transition-none",
        open ? "translate-y-0 duration-[250ms]" : "translate-y-[calc(100%+24px)] duration-[150ms]",
        className,
      )}
    >
      {/* The handle: a generous strip to grab, the bar centred in it */}
      <div
        className="shrink-0 flex justify-center pt-[8px] pb-[6px] cursor-grab touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <span aria-hidden="true" className="w-[36px] h-[4px] rounded-full bg-ds-control-strong" />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">{children}</div>
    </div>
  );
}

import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../../design-system/cn';

interface AnchoredPopoverProps {
  /** From usePopover(): the trigger and the panel */
  anchorRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  open: boolean;
  stateClass: string;
  'aria-label'?: string;
  children: ReactNode;
}

const GAP = 12;
const EDGE = 8;

/**
 * Inverse popover rendered in a portal (so a scrolling panel can't clip it),
 * placed beside the panel marked `data-popover-boundary` that holds the
 * trigger, top-aligned with the trigger. Without room beside it (phones), it
 * centres above the trigger, or below. Content mounts only while visible.
 */
export function AnchoredPopover({ anchorRef, panelRef, open, stateClass, 'aria-label': ariaLabel, children }: AnchoredPopoverProps) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    // Portal inside .v2-root so the theme tokens still apply
    setHost((anchorRef.current?.closest('.v2-root') as HTMLElement | null) ?? null);
  }, [anchorRef]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const a = anchor.getBoundingClientRect();
      const boundary = (anchor.closest('[data-popover-boundary]') as HTMLElement | null)?.getBoundingClientRect() ?? a;
      const w = panel.offsetWidth;
      const h = panel.offsetHeight;
      if (boundary.left - GAP - w >= EDGE) {
        setPos({
          left: boundary.left - GAP - w,
          top: Math.max(EDGE, Math.min(a.top, window.innerHeight - h - EDGE)),
        });
        return;
      }
      // No room beside the panel (phones: the sheet spans the screen): centre it over the
      // trigger's row, above the trigger when it fits there, else below
      const above = a.top - GAP - h;
      setPos({
        left: Math.max(EDGE, (window.innerWidth - w) / 2),
        top: above >= EDGE ? above : Math.max(EDGE, Math.min(a.bottom + GAP, window.innerHeight - h - EDGE)),
      });
    };
    place();
    const observer = new ResizeObserver(place);
    if (panelRef.current) observer.observe(panelRef.current);
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
    };
  }, [open, anchorRef, panelRef]);

  if (!host) return null;
  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-label={ariaLabel}
      inert={!open}
      data-origin="top-right"
      className={cn("t-dropdown fixed z-50", stateClass)}
      style={{ top: pos.top, left: pos.left }}
    >
      {stateClass && (
        <div className="w-[248px] bg-ds-popover rounded-ds-popover border border-ds-popover-active shadow-ds-popover p-[10px] flex flex-col gap-[10px]">
          {children}
        </div>
      )}
    </div>,
    host,
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';

/** Must match --dropdown-close-dur in src/index.css */
export const POPOVER_CLOSE_MS = 150;

/**
 * Open/close state for `.t-dropdown` popovers and menus.
 * Keeps the closing state long enough for the exit transition, and closes on
 * pointer-down outside `ref` or on Escape. Render the popover always mounted with
 * `className={stateClass}` and `inert={!open}` so both transitions play.
 * A popover rendered in a portal attaches `panelRef` so clicks inside it count as inside.
 */
export function usePopover<T extends HTMLElement = HTMLDivElement>() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const ref = useRef<T>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const close = useCallback(() => {
    if (!openRef.current) return;
    openRef.current = false;
    setOpen(false);
    setClosing(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setClosing(false), POPOVER_CLOSE_MS);
  }, []);

  const show = useCallback(() => {
    openRef.current = true;
    window.clearTimeout(timer.current);
    setClosing(false);
    setOpen(true);
  }, []);

  const toggle = useCallback(() => (openRef.current ? close() : show()), [close, show]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (ref.current?.contains(target) || panelRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, close]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const stateClass = open ? 'is-open' : closing ? 'is-closing' : '';
  return { open, ref, panelRef, show, close, toggle, stateClass };
}

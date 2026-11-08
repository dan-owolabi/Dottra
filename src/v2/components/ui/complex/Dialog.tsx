import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../../design-system/cn';

interface DialogProps {
  open: boolean;
  /** Escape, a click on the scrim, or the dialog's own close control */
  onClose: () => void;
  /** Id of the dialog's title */
  'aria-labelledby': string;
  /** The panel's size and layout (it already has the surface, radius and entrance) */
  className?: string;
  children: ReactNode;
}

/**
 * A modal over the page (native <dialog>: focus stays inside, Escape closes) on a ds scrim,
 * the same shell as the profile dialog. The panel mounts only while open and enters with
 * ds-enter (opacity and transform).
 */
export function Dialog({ open, onClose, 'aria-labelledby': labelledBy, className, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      // Escape closes the native dialog; keep the owner's state in step
      onClose={() => { if (open) onClose(); }}
      className="fixed inset-0 m-0 p-0 w-screen h-dvh max-w-none max-h-none border-0 bg-transparent backdrop:bg-transparent"
    >
      {/* The scrim is drawn here rather than with ::backdrop so it can use a ds token */}
      <div className="absolute inset-0 bg-ds-popover/40" onClick={onClose} />
      {open && (
        <div className={cn("ds-enter relative mx-auto mt-[12vh] max-w-[calc(100vw-32px)] bg-ds-surface rounded-ds-card", className)}>
          {children}
        </div>
      )}
    </dialog>
  );
}

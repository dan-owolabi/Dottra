import type { ReactNode } from 'react';
import { cn } from '../../../design-system/cn';

interface PopoverPanelProps {
  /** From usePopover() */
  open: boolean;
  stateClass: string;
  origin?: 'top-left' | 'top-right' | 'top-center' | 'bottom-left' | 'bottom-center' | 'bottom-right';
  /** Positioning classes, e.g. "absolute top-[16px] right-[352px]" */
  className?: string;
  'aria-label'?: string;
  /** Overrides for the surface itself, e.g. a menu's width and no padding ("w-[260px] p-0 gap-0") */
  bodyClassName?: string;
  children: ReactNode;
}

/**
 * The inverse (always dark) popover surface, kept mounted so both the
 * .t-dropdown open and close transitions play. Hidden content is inert.
 */
export function PopoverPanel({ open, stateClass, origin = 'top-right', className, 'aria-label': ariaLabel, bodyClassName, children }: PopoverPanelProps) {
  return (
    <div
      role="dialog"
      aria-label={ariaLabel}
      inert={!open}
      data-origin={origin}
      className={cn("t-dropdown z-50", stateClass, className)}
    >
      <div className={cn("w-[306px] bg-ds-popover rounded-ds-popover p-[10px] border border-ds-popover-active shadow-ds-popover flex flex-col gap-[12px]", bodyClassName)}>
        {children}
      </div>
    </div>
  );
}

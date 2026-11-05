import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../../design-system/cn';

interface MenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  /** danger: a destructive action (red text) */
  tone?: 'default' | 'danger';
  /** A destructive action waiting for its second click: filled red */
  confirming?: boolean;
  children: ReactNode;
}

/**
 * A row in a menu on the inverse popover surface (account menu, project card menu): the
 * dropdown option row (OriginPicker) as a button, with an optional 14px icon.
 */
export function MenuItem({ icon, tone = 'default', confirming = false, className, children, ...props }: MenuItemProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex items-center gap-[12px] w-full px-[8px] py-[8px] rounded-ds-control text-ds-ui text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        confirming
          ? "bg-ds-popover-danger text-ds-popover-fg"
          : tone === 'danger'
            ? "text-ds-popover-danger hover:bg-ds-popover-active"
            : "text-ds-popover-fg-muted hover:bg-ds-popover-active hover:text-ds-popover-fg",
        className
      )}
      {...props}
    >
      {icon && <span className="w-[14px] h-[14px] shrink-0 flex items-center justify-center">{icon}</span>}
      {children}
    </button>
  );
}

import type { ReactNode } from 'react';
import { cn } from '../../../design-system/cn';

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex items-center h-[18px] px-[5px] rounded-ds-chip bg-ds-control-strong text-ds-caption text-ds-fg-muted font-sans",
        className
      )}
    >
      {children}
    </kbd>
  );
}

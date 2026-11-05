import type { ReactNode } from 'react';
import { cn } from '../primitives/SegmentedControl';

interface FieldGroupProps {
  children: ReactNode;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function FieldGroup({ children, orientation = 'horizontal', className }: FieldGroupProps) {
  return (
    <div 
      className={cn(
        "flex w-full",
        orientation === 'horizontal' ? "flex-row gap-[4px]" : "flex-col gap-[8px]",
        className
      )}
    >
      {children}
    </div>
  );
}

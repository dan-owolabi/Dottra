import type { ReactNode } from 'react';
import { cn } from '../primitives/SegmentedControl'; // use generic cn utility
import { Label } from '../primitives/Label';

export interface FieldProps {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  description?: string;
  theme?: 'light' | 'dark';
  labelWidth?: string;
}

export function Field({ label, icon, children, className, description, theme = 'light', labelWidth = 'w-(--ds-label-w)' }: FieldProps) {
  return (
    <div className={cn("flex gap-[24px] items-start w-full min-h-(--ds-control-h)", className)}>
      <div className={cn("flex flex-col gap-[2px] shrink-0 mt-[6px]", labelWidth)}>
        <Label icon={icon} theme={theme}>{label}</Label>
        {description && (
          <p className="text-ds-caption text-ds-fg-subtle leading-tight pr-[8px]">
            {description}
          </p>
        )}
      </div>
      <div className="flex-1 min-w-0 flex items-center justify-start min-h-(--ds-control-h)">
        {children}
      </div>
    </div>
  );
}

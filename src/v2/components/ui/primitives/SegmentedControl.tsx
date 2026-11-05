import type { ReactNode } from 'react';
import { cn } from '../../../design-system/cn';

// Re-exported for the components that import cn from here
export { cn };

export interface SegmentedOption<T extends string> {
  label: ReactNode;
  value: T;
  /** Required when the label is an icon */
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  theme?: 'light' | 'dark';
  variant?: 'default' | 'accent';
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
  theme = 'light',
  variant = 'default',
}: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" className={cn(
      "flex items-center relative shrink-0", 
      variant === 'default' ? "overflow-clip p-px rounded-ds-control" : "gap-[4px]",
      variant === 'default' ? (theme === 'dark' ? "bg-ds-popover-control" : "bg-ds-control") : "",
      className
    )}>
      {options.map((option) => {
        const isActive = value === option.value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={option.ariaLabel}
            data-tooltip={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex flex-[1_0_0] items-center justify-center min-w-px overflow-clip px-[9px] py-[7px] relative rounded-ds-segment transition-[color,background-color,box-shadow] text-ds-ui whitespace-nowrap font-medium",
              isActive 
                ? (variant === 'accent' 
                    ? (theme === 'dark' ? "bg-ds-popover-active text-ds-popover-fg shadow-ds-accent-ring" : "bg-ds-control-active text-ds-fg shadow-ds-accent-ring")
                    : (theme === 'dark' ? "bg-ds-popover-active text-ds-popover-fg shadow-ds-segment-inverse" : "bg-ds-control-active text-ds-fg shadow-ds-segment")) 
                : (variant === 'accent'
                    ? (theme === 'dark' ? "bg-ds-popover-control text-ds-popover-fg-muted hover:text-ds-popover-fg" : "bg-ds-control text-ds-fg-muted hover:text-ds-fg")
                    : (theme === 'dark' ? "text-ds-popover-fg-muted hover:text-ds-popover-fg" : "text-ds-fg-muted hover:text-ds-fg"))
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

import { type LabelHTMLAttributes, forwardRef, type ReactNode } from 'react';
import { cn } from './SegmentedControl';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  icon?: ReactNode;
  theme?: 'light' | 'dark';
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, children, icon, theme = 'light', ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={cn(
          "flex gap-[5px] items-center text-ds-label whitespace-nowrap cursor-default",
          theme === 'dark' ? "text-ds-popover-fg-muted" : "text-ds-fg-muted",
          className
        )}
        {...props}
      >
        {icon && (
          <div className="flex items-center justify-center w-[14px] h-[14px] text-current">
            {icon}
          </div>
        )}
        {children}
      </label>
    );
  }
);

Label.displayName = 'Label';

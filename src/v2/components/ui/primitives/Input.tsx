import { type InputHTMLAttributes, forwardRef } from 'react';
import { cn } from './SegmentedControl';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "flex h-(--ds-control-h) w-full rounded-ds-control bg-ds-control px-[8px] text-ds-field text-ds-fg transition-colors",
          "placeholder:text-ds-fg-subtle focus:outline-none focus-visible:ring-1 focus-visible:ring-ds-accent",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "ring-1 ring-ds-danger",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';

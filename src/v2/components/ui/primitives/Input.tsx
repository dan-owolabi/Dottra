import { type InputHTMLAttributes, type ReactNode, forwardRef } from 'react';
import { cn } from './SegmentedControl';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  /** Leading glyph, 14px and muted (as in SearchInput). Same box: height, fill, radius, focus ring. */
  icon?: ReactNode;
  /** Something at the end of the box, such as a show-password toggle */
  trailing?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, icon, trailing, ...props }, ref) => {
    if (icon || trailing) {
      // The box moves to a label around the glyph and field, so a click on the glyph focuses it
      return (
        <label className={cn(
          "group flex items-center gap-[6px] h-(--ds-control-h) w-full rounded-ds-control bg-ds-control px-[8px] cursor-text transition-colors",
          "focus-within:ring-1 focus-within:ring-ds-accent",
          props.disabled && "cursor-not-allowed opacity-50",
          error && "ring-1 ring-ds-danger",
          className
        )}>
          {icon && (
            <span aria-hidden="true" className="flex shrink-0 text-ds-fg-subtle transition-colors group-focus-within:text-ds-fg-muted [&>svg]:w-[14px] [&>svg]:h-[14px]">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            className="flex-1 min-w-0 h-full bg-transparent text-ds-field text-ds-fg placeholder:text-ds-fg-subtle focus:outline-none disabled:cursor-not-allowed"
            {...props}
          />
          {trailing}
        </label>
      );
    }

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

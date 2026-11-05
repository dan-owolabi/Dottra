import { type TextareaHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../../design-system/cn';

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, rows = 2, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        "w-full resize-none rounded-ds-control bg-ds-control px-[8px] py-[7px] text-ds-field text-ds-fg",
        "placeholder:text-ds-fg-subtle outline-none focus-visible:ring-1 focus-visible:ring-ds-accent",
        className
      )}
      {...props}
    />
  )
);

TextArea.displayName = 'TextArea';

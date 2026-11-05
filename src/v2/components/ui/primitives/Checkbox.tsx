import { type InputHTMLAttributes, forwardRef } from 'react';
import { cn } from './SegmentedControl';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  // specific checkbox props
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked, ...props }, ref) => {
    return (
      <div className={cn("relative flex items-center justify-center w-[16px] h-[16px]", className)}>
        <input
          type="checkbox"
          ref={ref}
          checked={checked}
          className="peer appearance-none w-[16px] h-[16px] border border-ds-border-strong rounded-ds-chip bg-ds-surface checked:bg-ds-fg-strong checked:border-ds-fg-strong transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-black/20"
          {...props}
        />
        <Check 
          className="absolute pointer-events-none w-[10px] h-[10px] text-ds-surface opacity-0 peer-checked:opacity-100 transition-opacity" 
          strokeWidth={3} 
        />
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';

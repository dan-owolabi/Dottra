import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { cn } from './SegmentedControl';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  icon?: ReactNode;
}

export function Button({ 
  variant = 'secondary', 
  size = 'md', 
  children, 
  icon,
  className,
  ...props 
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex items-center justify-center gap-[6px] rounded-ds-control font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        {
          // Variants
          'bg-ds-fg-strong hover:bg-ds-fg text-ds-surface': variant === 'primary',
          'bg-ds-control hover:bg-ds-control-strong text-ds-fg': variant === 'secondary',
          'bg-transparent hover:bg-ds-control text-ds-fg-muted': variant === 'ghost',
          'bg-ds-accent hover:bg-ds-accent-hover text-ds-on-accent': variant === 'accent',
          
          // Sizes
          'h-[24px] px-[8px] text-ds-value': size === 'sm',
          'h-(--ds-control-h) px-[12px] text-ds-field': size === 'md',
          'h-[36px] px-[16px] text-ds-label': size === 'lg',
        },
        className
      )}
      {...props}
    >
      {icon && <span className="flex items-center justify-center">{icon}</span>}
      {children}
    </button>
  );
}

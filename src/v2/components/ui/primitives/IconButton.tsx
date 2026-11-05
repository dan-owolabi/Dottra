import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './SegmentedControl';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isActive?: boolean;
}

export function IconButton({ 
  icon, 
  variant = 'secondary', 
  size = 'md', 
  isActive = false,
  className,
  ...props 
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex items-center justify-center rounded-ds-control transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0",
        {
          // Variants
          'bg-ds-fg-strong hover:bg-ds-fg text-ds-surface': variant === 'primary' && !isActive,
          'bg-ds-control hover:bg-ds-control-strong text-ds-fg': variant === 'secondary' && !isActive,
          'bg-transparent hover:bg-ds-control text-ds-fg-muted': variant === 'ghost' && !isActive,
          
          // Active state (override variant colors)
          'bg-ds-control-strong text-ds-fg-strong': isActive && (variant === 'secondary' || variant === 'ghost'),
          
          // Sizes
          'w-[24px] h-[24px]': size === 'sm',
          'w-[30px] h-(--ds-control-h)': size === 'md',
          'w-[36px] h-[36px]': size === 'lg',
        },
        className
      )}
      {...props}
    >
      {icon}
    </button>
  );
}

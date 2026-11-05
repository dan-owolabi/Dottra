import { cn } from './SegmentedControl';

interface DividerProps {
  className?: string;
  orientation?: 'horizontal' | 'vertical';
}

export function Divider({ className, orientation = 'horizontal' }: DividerProps) {
  return (
    <div
      role="separator"
      className={cn(
        "bg-ds-hairline shrink-0",
        orientation === 'horizontal' ? "h-[1px] w-full my-[17px]" : "w-[1px] h-full mx-[17px]",
        className
      )}
    />
  );
}

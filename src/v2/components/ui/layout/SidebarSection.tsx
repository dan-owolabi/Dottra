import type { ReactNode } from 'react';
import { Divider } from '../primitives/Divider';
import { cn } from '../primitives/SegmentedControl';

export interface SidebarSectionProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  collapsible?: boolean;
}

export function SidebarSection({ title, action, children, className }: SidebarSectionProps) {
  return (
    <>
      <div className={cn("flex flex-col gap-[12px] items-start w-full", className)}>
        <div className="flex justify-between items-center w-full min-h-[18px]">
          <p className="font-normal text-ds-fg-subtle text-ds-title text-left">
            {title}
          </p>
          {action && <div className="flex items-center">{action}</div>}
        </div>
        <div className="flex flex-col gap-[8px] w-full">
          {children}
        </div>
      </div>
      <Divider />
    </>
  );
}

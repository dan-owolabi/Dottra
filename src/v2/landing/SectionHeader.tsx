import type { ReactNode } from 'react';
import { cn } from '../design-system/cn';
import { Lines } from './motion/Lines';

/**
 * How each landing section opens: a 40px heading in the display face (regular weight, -1px), the
 * subheading under it in the dashboard's face (Geist), and the section's button on the right
 * (under it on phones). No label over the heading. As it scrolls in, the heading's lines rise
 * from their masks and the subheading follows them up (motion/reveal.ts, Lines.tsx).
 */
export function SectionHeader({ title, line, action, className }: { title: string; line?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col md:flex-row md:items-end justify-between gap-[24px]", className)}>
      <div className="max-w-[720px]">
        <h2 data-reveal="lines" aria-label={title} className="font-ds-display text-[30px] md:text-[40px] leading-[1.1] tracking-[-1px] font-normal text-ds-fg-strong text-balance">
          <Lines text={title} />
        </h2>
        {line && <p data-reveal="up" className="mt-[8px] max-w-[600px] text-[18px] leading-[26px] text-ds-fg-muted text-pretty">{line}</p>}
      </div>
      {action && <div data-reveal="up" className="shrink-0">{action}</div>}
    </div>
  );
}

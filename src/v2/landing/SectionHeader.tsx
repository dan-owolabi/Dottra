import type { ReactNode } from 'react';

/**
 * How each landing section opens (pryzm.design's pattern, without its label): the heading, one
 * line, and the section's button on the right (under it on phones).
 */
export function SectionHeader({ title, line, action }: { title: string; line?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-[20px]">
      <div className="max-w-[600px]">
        <h2 className="font-ds-display text-ds-display font-medium text-ds-fg-strong text-balance">{title}</h2>
        {line && <p className="mt-[10px] text-ds-heading text-ds-fg-muted">{line}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

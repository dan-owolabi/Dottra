import type { ReactNode } from 'react';

/**
 * How each landing section opens (pryzm.design's pattern): a small capitalised label, the
 * heading, one line, and the section's button on the right (under it on phones).
 */
export function SectionHeader({ label, title, line, action }: { label: string; title: string; line?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-[20px]">
      <div className="max-w-[600px]">
        <p className="text-ds-caption font-medium uppercase tracking-[0.08em] text-ds-fg-muted">{label}</p>
        <h2 className="mt-[10px] text-ds-display font-medium text-ds-fg-strong">{title}</h2>
        {line && <p className="mt-[10px] text-ds-heading text-ds-fg-muted">{line}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

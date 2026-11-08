import { useState, type ReactNode } from 'react';
import { useStore } from '../../store';
import type { Template } from '../../store/slices/template';
import { findTemplate, V2_TEMPLATES } from '../templates/apply';
import { useTemplateThumbnails } from '../templates/thumbnails';
import { TemplatePicker } from './TemplatePicker';

/** Shown on the Templates card, like a row of avatars, then a count of the rest. Picked for
    thumbnails that still read small, as on a phone (strong darks, distinct shapes). */
const PREVIEWS = ['noise-halftone', 'pixel-grid', 'backdrop-clouds']
  .map((id) => findTemplate(id))
  .filter((t): t is Template => !!t);
const MORE = V2_TEMPLATES.length - PREVIEWS.length;

/** A blank canvas: a few rows of dots, one in the accent */
const DOTS = { cols: 7, rows: 4, pitch: 11, r: 2, accent: [4, 1] } as const;

/* The art scales with its card (cqw = % of the card's width), so phones keep it in proportion */

function BlankArt() {
  const { cols, rows, pitch, r, accent } = DOTS;
  return (
    <div className="w-[58cqw] rounded-ds-control bg-ds-surface border border-ds-hairline shadow-ds-segment p-[5cqw]">
      <svg viewBox={`0 0 ${cols * pitch} ${rows * pitch}`} aria-hidden="true" className="block w-full h-auto">
        {Array.from({ length: rows * cols }, (_, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const on = col === accent[0] && row === accent[1];
          return <circle key={i} cx={col * pitch + pitch / 2} cy={row * pitch + pitch / 2} r={r} className={on ? "fill-ds-accent" : "fill-ds-border-strong"} />;
        })}
      </svg>
    </div>
  );
}

const DISC = "w-[26cqw] h-[26cqw] rounded-full ring-2 ring-ds-surface overflow-hidden shrink-0";

function TemplatesArt() {
  const uiTheme = useStore((s) => s.uiTheme);
  const thumbs = useTemplateThumbnails(PREVIEWS, uiTheme);
  return (
    <div className="flex items-center" aria-hidden="true">
      {PREVIEWS.map((t, i) => (
        <span key={t.id} className={`${DISC} bg-ds-control-strong ${i > 0 ? "-ml-[7cqw]" : ""}`}>
          {thumbs[t.id]
            ? <img src={thumbs[t.id]} alt="" className="w-full h-full object-cover" draggable={false} />
            : <span className="block w-full h-full animate-pulse" />}
        </span>
      ))}
      <span className={`${DISC} -ml-[7cqw] flex items-center justify-center bg-ds-control text-ds-ui font-medium text-ds-fg-muted`}>
        +{MORE}
      </span>
    </div>
  );
}

/** Illustration on top, the title and one line below; lifts on hover (transform only) */
function StartCard({ title, line, art, onClick }: { title: string; line: string; art: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="@container flex-1 min-w-0 aspect-square flex flex-col items-start text-left p-[14px] bg-ds-surface border border-ds-hairline rounded-ds-popover shadow-ds-raised cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ds-accent transition-transform duration-150 ease-(--dropdown-ease) hover:-translate-y-[2px] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100"
    >
      <span className="flex-1 min-h-0 w-full flex items-center justify-center">{art}</span>
      <span className="text-ds-label font-medium text-ds-fg-strong">{title}</span>
      <span className="mt-[2px] text-ds-value text-ds-fg-subtle">{line}</span>
    </button>
  );
}

/**
 * A new account's dashboard: "Start a pattern" over two ways to begin, from a blank grid or
 * from a template (the Templates card opens the picker).
 */
export function EmptyState({ onNew }: { onNew: () => void }) {
  const [picking, setPicking] = useState(false);

  return (
    <main className="flex-1 flex flex-col items-center justify-center gap-[32px] px-[16px] pt-[24px] pb-[12vh]">
      <h2 className="text-ds-display font-normal text-ds-fg-subtle text-center">Start a pattern</h2>
      <div className="flex gap-[10px] w-full max-w-[490px]">
        <StartCard title="Blank" line="Start from an empty grid" art={<BlankArt />} onClick={onNew} />
        <StartCard title="Templates" line="Start from a ready pattern" art={<TemplatesArt />} onClick={() => setPicking(true)} />
      </div>
      <TemplatePicker open={picking} onClose={() => setPicking(false)} />
    </main>
  );
}

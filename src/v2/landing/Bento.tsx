import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../design-system/cn';
import { IconShare } from '../components/icons';
import { NEW_PROJECT_URL } from '../projects/api';
import { editedAgo } from '../projects/relativeTime';
import type { UiTheme } from '../../store/slices/ui';
import { LivePattern } from './LivePattern';
import { graphState } from './previewState';
import { SectionHeader } from './SectionHeader';
import './landing.css';

const CARD = "flex flex-col gap-[16px] p-[12px] bg-ds-surface border border-ds-hairline rounded-ds-popover";
/** Where each card acts its part: fades out at the bottom, as Raycast's mock windows do */
const STAGE = "relative overflow-hidden rounded-ds-card bg-ds-canvas border border-ds-hairline [mask-image:linear-gradient(to_bottom,black_72%,transparent)]";
/** A pattern's thumbnail in the mocks: a still dot grid in the accent */
const DOTS = "shrink-0 rounded-ds-control bg-ds-surface border border-ds-hairline bg-[radial-gradient(var(--ds-accent)_1.2px,transparent_1.7px)] bg-size-[6px_6px]";

function Caption({ title, line }: { title: string; line: string }) {
  return (
    <div className="px-[8px] pb-[6px]">
      <h3 className="text-ds-heading font-medium text-ds-fg-strong">{title}</h3>
      <p className="mt-[4px] max-w-[460px] text-ds-label text-ds-fg-muted">{line}</p>
    </div>
  );
}

/** A label giving way to the next, both in one grid cell so nothing moves */
function Swap({ from, to }: { from: string; to: string }) {
  return (
    <span className="grid">
      <span className="col-start-1 row-start-1 bento-swap-out">{from}</span>
      <span className="col-start-1 row-start-1 bento-swap-in">{to}</span>
    </span>
  );
}

const FORMATS = [
  { label: "MP4", kind: "Video" }, { label: "GIF", kind: "Video" },
  { label: "PNG", kind: "Image" }, { label: "SVG", kind: "Image" },
  { label: "CSS", kind: "Code" }, { label: "React", kind: "Code" },
];
const STEPS = [
  { text: "Rendering frames", cls: "bento-in-1" },
  { text: "Encoding MP4", cls: "bento-in-2" },
  { text: "Ready to download", cls: "bento-in-3" },
];

/** The wide card: an export window, its steps ticking through */
function ExportMock({ theme }: { theme: UiTheme }) {
  const state = useMemo(() => graphState('dot', 'distance-euclidean', 'ripple', theme, 72), [theme]);
  return (
    <div className={cn(STAGE, "h-[300px] md:h-[340px] grid sm:grid-cols-[170px_minmax(0,1fr)]")}>
      <ul className="max-sm:hidden flex flex-col gap-[2px] p-[10px] border-r border-ds-hairline">
        {FORMATS.map((f, i) => (
          <li
            key={f.label}
            className={cn(
              "h-[30px] px-[10px] flex items-center justify-between rounded-ds-control text-ds-ui",
              i === 0 ? "bg-ds-surface text-ds-fg-strong font-medium shadow-ds-segment" : "text-ds-fg-muted",
            )}
          >
            {f.label}
            <span className="text-ds-caption text-ds-fg-muted">{f.kind}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-[14px] p-[14px] min-w-0">
        <LivePattern state={state} className="h-[150px] md:h-[180px] w-full rounded-ds-control overflow-hidden border border-ds-hairline" />
        <ol className="flex flex-col gap-[8px]">
          {STEPS.map((s, i) => (
            <li key={s.text} className={cn("flex items-center gap-[8px] text-ds-ui", s.cls, i === STEPS.length - 1 ? "text-ds-fg-strong font-medium" : "text-ds-fg")}>
              <span className={cn("flex items-center justify-center w-[16px] h-[16px] rounded-full", i === STEPS.length - 1 ? "bg-ds-accent text-ds-on-accent" : "bg-ds-control text-ds-fg-muted")}>
                <Check aria-hidden="true" strokeWidth={3} className="w-[10px] h-[10px]" />
              </span>
              {s.text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** A share link being copied, and the read-only preview it opens */
function ShareMock() {
  return (
    <div className={cn(STAGE, "h-[240px] flex flex-col gap-[12px] p-[16px]")}>
      <div className="flex items-center gap-[8px] h-[36px] pl-[10px] pr-[4px] rounded-ds-control bg-ds-surface border border-ds-hairline">
        <IconShare aria-hidden="true" className="w-[14px] h-[14px] text-ds-fg-muted" />
        <span className="flex-1 min-w-0 truncate font-mono text-ds-ui text-ds-fg">dottra.app/s/k3Xa9QpL2v</span>
        <span className="h-[28px] px-[10px] flex items-center rounded-ds-control bg-ds-control text-ds-ui font-medium text-ds-fg-strong">
          <Swap from="Copy" to="Copied" />
        </span>
      </div>
      <div className="flex items-center gap-[12px] p-[10px] bg-ds-surface border border-ds-hairline rounded-ds-card">
        <span aria-hidden="true" className={cn(DOTS, "w-[64px] h-[64px]")} />
        <span className="flex flex-col gap-[2px] min-w-0">
          <span className="text-ds-label font-medium text-ds-fg-strong truncate">Ripple study</span>
          <span className="text-ds-caption text-ds-fg-muted">Read-only preview</span>
        </span>
      </div>
    </div>
  );
}

/** The patterns list, the top one saving as it changes */
function AutosaveMock() {
  // Fixed offsets, formatted the way the patterns page writes them (editedAgo)
  const [now] = useState(() => Date.now());
  const rows = [
    { name: "Launch banner", meta: editedAgo(now - 2 * 3600e3, now) },
    { name: "Loader", meta: editedAgo(now - 26 * 3600e3, now) },
    { name: "Halftone poster", meta: editedAgo(now - 4 * 86400e3, now) },
  ];
  return (
    <div className={cn(STAGE, "h-[240px] p-[10px]")}>
      <ul className="flex flex-col">
        <li className="flex items-center gap-[10px] h-[48px] px-[8px] rounded-ds-control bg-ds-surface border border-ds-hairline">
          <span aria-hidden="true" className={cn(DOTS, "w-[30px] h-[30px]")} />
          <span className="flex-1 min-w-0 truncate text-ds-label font-medium text-ds-fg-strong">Ripple study</span>
          <span className="text-ds-caption text-ds-fg-muted"><Swap from="Saving" to="Saved" /></span>
        </li>
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-[10px] h-[48px] px-[8px]">
            <span aria-hidden="true" className={cn(DOTS, "w-[30px] h-[30px]")} />
            <span className="flex-1 min-w-0 truncate text-ds-label text-ds-fg">{r.name}</span>
            <span className="text-ds-caption text-ds-fg-muted">{r.meta}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * After raycast.com's AI bento ("Meet your new virtual assistant"): one wide card and two
 * beside each other, each a small mock of the product acting its part above a title and a
 * line. Dottra's are what happens after the editor, all real today: export (frames rendered,
 * then encoded), share links (a public read-only preview at /s/<id>) and autosave.
 */
export function Bento({ theme }: { theme: UiTheme }) {
  return (
    <section aria-label="After the editor" className="w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <SectionHeader label="After the editor" title="Take it anywhere." line="Export it, share it, come back to it." />
      <div className="mt-[40px] grid md:grid-cols-2 gap-[12px]">
        <div className={cn(CARD, "md:col-span-2")}>
          <ExportMock theme={theme} />
          <Caption title="Export" line="Render MP4 or GIF, save PNG or SVG, or take it as a React component." />
        </div>
        <div className={CARD}>
          <ShareMock />
          <Caption title="Share" line="A link opens a read-only preview. No sign-in needed." />
        </div>
        <div className={CARD}>
          <AutosaveMock />
          <Caption title="Autosave" line="Every change saves to your account, so your patterns follow you." />
        </div>
      </div>
      <div className="mt-[24px] flex justify-center">
        <a
          href={NEW_PROJECT_URL}
          className="text-ds-label text-ds-fg-muted hover:text-ds-fg-strong transition-colors rounded-ds-control outline-none focus-visible:ring-2 focus-visible:ring-ds-accent"
        >
          Start a pattern →
        </a>
      </div>
    </section>
  );
}

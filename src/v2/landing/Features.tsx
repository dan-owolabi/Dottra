import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '../design-system/cn';
import { IconShare } from '../components/icons';
import { MARK_OPTIONS } from '../components/ui/complex/IconPicker';
import { editedAgo } from '../projects/relativeTime';
import { PALETTE } from './editorDemo';
import { LivePattern } from './LivePattern';
import { useTilt } from './motion/tilt';
import { FEATURE_LOOKS, lookState, type Look } from './previewState';
import { SectionHeader } from './SectionHeader';
import './landing.css';

/** A bento tile: its picture edge to edge on top, the title and line under it */
const TILE = "flex flex-col overflow-hidden rounded-[24px] bg-ds-surface";
const PICTURE = "relative h-[200px] overflow-hidden";
/** A small piece of the product floating on a tile's colour */
const FLOAT = "bg-ds-surface shadow-ds-popover";
/** A pattern's thumbnail in the mocks: a still dot grid in the accent */
const DOTS = "shrink-0 bg-ds-canvas bg-[radial-gradient(var(--ds-accent)_1.2px,transparent_1.7px)] bg-size-[6px_6px]";

const ground = (colour: string): CSSProperties => ({ backgroundColor: colour });
/** A piece that follows its tile in (landing.css .child-*): the `i`th, `step` ms apart, from `after` ms */
const follow = (i: number, step: number, after: number) => ({ '--i': i, '--step': `${step}ms`, '--after': `${after}ms` }) as CSSProperties;

/** A bento tile: it rises in with its row (the li) and leans toward the pointer (the box in it) */
function Tile({ className, children }: { className?: string; children: ReactNode }) {
  const tilt = useTilt<HTMLDivElement>();
  return (
    <li data-reveal="tile" className={cn("flex", className)}>
      <div ref={tilt} className={cn(TILE, "flex-1")}>{children}</div>
    </li>
  );
}

function Caption({ title, line, large }: { title: string; line: string; large?: boolean }) {
  return (
    <div className={large ? "p-[24px] md:p-[32px]" : "p-[24px]"}>
      <h3 className={cn("font-medium text-ds-fg-strong", large ? "text-[22px] leading-[30px] md:text-[24px] md:leading-[32px]" : "text-[18px] leading-[26px]")}>{title}</h3>
      <p className={cn("mt-[8px] text-ds-fg-muted text-pretty", large ? "max-w-[520px] text-[18px] leading-[26px]" : "text-[16px] leading-[24px]")}>{line}</p>
    </div>
  );
}

/** A tile whose picture is a pattern playing */
function PatternTile({ look, title, line, fit }: { look: Look; title: string; line: string; fit?: 'cover' | 'contain' }) {
  const state = useMemo(() => lookState(look), [look]);
  return (
    <Tile>
      <div aria-hidden="true" className={PICTURE} style={ground(look.background)}>
        <LivePattern state={state} fit={fit} className="scrub-zoom absolute inset-0" />
      </div>
      <Caption title={title} line={line} />
    </Tile>
  );
}

/** A tile whose picture is a piece of the product on a colour */
function MockTile({ colour, title, line, children }: { colour: string; title: string; line: string; children: ReactNode }) {
  return (
    <Tile>
      <div aria-hidden="true" className={cn(PICTURE, "flex items-center justify-center")} style={ground(colour)}>
        {children}
      </div>
      <Caption title={title} line={line} />
    </Tile>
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

/** The editor's thirteen marks, as its picker lists them; they pop in one after another */
function Marks() {
  return (
    <ul className="flex flex-wrap justify-center gap-[8px] w-[300px]">
      {MARK_OPTIONS.map((mark, i) => (
        <li
          key={mark.value}
          style={follow(i, 30, 250)}
          className={cn(
            "child-pop w-[36px] h-[36px] grid place-items-center rounded-[10px] shadow-ds-segment [&>svg]:w-[18px] [&>svg]:h-[18px]",
            i === 0 ? "bg-ds-accent text-ds-on-accent" : "bg-ds-surface text-ds-fg-strong",
          )}
        >
          {mark.icon}
        </li>
      ))}
    </ul>
  );
}

const FORMATS = ["MP4", "GIF", "PNG", "SVG"];

/** The four files a pattern leaves as */
function Files() {
  return (
    <ul className="flex gap-[10px]">
      {FORMATS.map((format) => (
        <li key={format} className={cn(FLOAT, "w-[66px] p-[6px] pb-[8px] flex flex-col items-center gap-[8px] rounded-[14px]")}>
          <span className={cn(DOTS, "w-full aspect-square rounded-[9px]")} />
          <span className="text-[13px] leading-[16px] font-medium text-ds-fg-strong">{format}</span>
        </li>
      ))}
    </ul>
  );
}

/** A share link being copied, and the read-only preview it opens */
function ShareLink() {
  return (
    <div className="flex flex-col gap-[10px] w-[290px]">
      <div className={cn(FLOAT, "flex items-center gap-[8px] h-[44px] pl-[12px] pr-[6px] rounded-[14px]")}>
        <IconShare className="shrink-0 w-[15px] h-[15px] text-ds-fg-muted" />
        <span className="flex-1 min-w-0 truncate font-mono text-[13px] text-ds-fg">dottra.app/s/k3Xa9QpL2v</span>
        <span className="h-[32px] px-[12px] flex items-center rounded-[9px] bg-ds-fg-strong text-[13px] font-medium text-ds-surface">
          <Swap from="Copy" to="Copied" />
        </span>
      </div>
      <div className={cn(FLOAT, "flex items-center gap-[12px] p-[8px] rounded-[14px]")}>
        <span className={cn(DOTS, "w-[48px] h-[48px] rounded-[9px]")} />
        <span className="flex flex-col gap-[2px] min-w-0">
          <span className="text-[14px] leading-[18px] font-medium text-ds-fg-strong truncate">Ripple study</span>
          <span className="text-[12px] leading-[16px] text-ds-fg-muted">Read-only preview</span>
        </span>
      </div>
    </div>
  );
}

/** The patterns list, the top one saving as it changes; the list runs off the tile's edge */
function Saving() {
  // Fixed offsets, formatted the way the patterns page writes them (editedAgo)
  const [now] = useState(() => Date.now());
  const rows = [
    { name: "Launch banner", meta: editedAgo(now - 2 * 3600e3, now) },
    { name: "Halftone poster", meta: editedAgo(now - 26 * 3600e3, now) },
  ];
  return (
    <ul className={cn(FLOAT, "absolute left-1/2 -translate-x-1/2 top-[32px] w-[290px] p-[6px] rounded-[16px]")}>
      <li className="flex items-center gap-[10px] h-[52px] px-[8px] rounded-[10px] bg-ds-control">
        <span className={cn(DOTS, "w-[34px] h-[34px] rounded-[8px]")} />
        <span className="flex-1 min-w-0 truncate text-[14px] font-medium text-ds-fg-strong">Ripple study</span>
        <span className="text-[12px] text-ds-fg-muted"><Swap from="Saving" to="Saved" /></span>
      </li>
      {rows.map((row) => (
        <li key={row.name} className="flex items-center gap-[10px] h-[52px] px-[8px]">
          <span className={cn(DOTS, "w-[34px] h-[34px] rounded-[8px]")} />
          <span className="flex-1 min-w-0 truncate text-[14px] text-ds-fg">{row.name}</span>
          <span className="text-[12px] text-ds-fg-muted">{row.meta}</span>
        </li>
      ))}
    </ul>
  );
}

/** The large tile: a pattern playing with the React export's real usage over it */
function Code() {
  const state = useMemo(() => lookState(FEATURE_LOOKS.code), []);
  return (
    <Tile className="md:col-span-2 md:row-span-2">
      <div aria-hidden="true" className="relative flex-1 min-h-[300px] overflow-hidden" style={ground(FEATURE_LOOKS.code.background)}>
        <LivePattern state={state} className="scrub-zoom absolute inset-0" />
        <pre className="absolute left-[16px] right-[16px] bottom-[16px] sm:right-auto md:left-[32px] md:bottom-[32px] m-0 px-[20px] py-[18px] md:px-[24px] md:py-[20px] overflow-x-auto bg-ds-popover rounded-[16px] shadow-ds-popover font-mono text-[13px] md:text-[15px] leading-[1.7] text-ds-popover-fg-muted">
          {/* The two lines type in one after the other once the tile is in */}
          <code>
            <span className="child-up block" style={follow(0, 160, 350)}>
              <span className="text-ds-popover-fg">import</span> DottraCanvas <span className="text-ds-popover-fg">from</span> './DottraCanvas'
            </span>
            <span className="block h-[1.7em]" />
            <span className="child-up block" style={follow(1, 160, 350)}>
              {'<'}<span className="text-ds-popover-fg">DottraCanvas</span> width={'{'}800{'}'} height={'{'}400{'}'} {'/>'}
            </span>
          </code>
        </pre>
      </div>
      <Caption large title="Ship it as code" line="Your patterns aren't limited to the editor. Export them as React components and bring your creations directly into websites and digital products." />
    </Tile>
  );
}

/**
 * Features as one bento, at the scale of the bento sections on saaspo.com: a large tile (ship it
 * as code: a pattern with the React export's usage over it) with two beside it, then two rows of
 * three. Each tile's picture runs edge to edge: five are patterns playing in the page's looks
 * (FEATURE_LOOKS), four are a piece of the product on one of the palette's colours. One column
 * on phones, the large tile first. The tiles rise in a row at a time, each leaning toward the
 * pointer on desktop; the code types in and the marks pop in once their tile is up.
 */
export function Features() {
  return (
    <section id="features" className="scroll-mt-[24px] w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <SectionHeader
        title="Everything you need to make patterns your own."
        line="From the smallest detail to the overall composition, Dottra puts creative control in your hands. Experiment freely and build patterns that match your vision."
      />
      <ul className="mt-[48px] md:mt-[72px] grid gap-[16px] md:grid-cols-3">
        <Code />
        <MockTile colour={PALETTE.mist} title="Thirteen unique marks" line="Explore thirteen different building blocks to create a variety of shapes, structures and visual compositions."><Marks /></MockTile>
        <PatternTile look={FEATURE_LOOKS.fields} title="Flexible fields" line="Fine-tune your patterns with controls for distance, rows and noise. Adjust the structure until everything feels right." />
        <PatternTile look={FEATURE_LOOKS.motion} title="Motion controls" line="Add movement and personality to your patterns. Experiment with different motion settings to create dynamic visual experiences." />
        <PatternTile look={FEATURE_LOOKS.ramps} title="Colour ramps" line="Take control of your colour palette. Build smooth colour transitions and explore different combinations to achieve your desired look." />
        <PatternTile look={FEATURE_LOOKS.masks} fit="contain" title="Custom masks" line="Control the boundaries of your patterns. Use masks to create more intentional compositions and distinctive visual arrangements." />
        <MockTile colour={PALETTE.orange} title="Multiple export formats" line="Take your work beyond Dottra. Export your creations as MP4, GIF, PNG or SVG, depending on where you plan to use them."><Files /></MockTile>
        <MockTile colour={PALETTE.ice} title="Shareable creations" line="Share your work with others through unique links. Make it easier to present your ideas and collaborate around your creations."><ShareLink /></MockTile>
        <MockTile colour={PALETTE.lilac} title="Automatic saving" line="Focus on experimenting without worrying about losing your progress. Your work is automatically saved to your account."><Saving /></MockTile>
      </ul>
    </section>
  );
}

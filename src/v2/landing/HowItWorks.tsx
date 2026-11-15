import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from '../design-system/cn';
import { IconMarkCross, IconMarkDash, IconMarkDia, IconMarkDot } from '../components/icons/mark-icons';
import { Button } from '../components/ui/primitives/Button';
import { PAGE_BUTTON } from './styles';
import { SegmentedControl } from '../components/ui/primitives/SegmentedControl';
import { NEW_PROJECT_URL } from '../projects/api';
import type { UiTheme } from '../../store/slices/ui';
import { LivePattern } from './LivePattern';
import { graphState, type GraphField, type GraphMark, type GraphMotion } from './previewState';
import { SectionHeader } from './SectionHeader';

const ICON = "w-[14px] h-[14px]";
const MARKS = [
  { value: 'dot', ariaLabel: "Dot", label: <IconMarkDot className={ICON} aria-hidden="true" /> },
  { value: 'dash', ariaLabel: "Dash", label: <IconMarkDash className={ICON} aria-hidden="true" /> },
  { value: 'cross', ariaLabel: "Cross", label: <IconMarkCross className={ICON} aria-hidden="true" /> },
  { value: 'diamond', ariaLabel: "Diamond", label: <IconMarkDia className={ICON} aria-hidden="true" /> },
] satisfies { value: GraphMark; ariaLabel: string; label: ReactNode }[];
const FIELDS = [
  { value: 'distance-euclidean', label: "Distance" },
  { value: 'radial-angle', label: "Radial" },
  { value: 'flow-noise', label: "Noise" },
] satisfies { value: GraphField; label: string }[];
const MOTIONS = [
  { value: 'ripple', label: "Ripple" },
  { value: 'wave', label: "Wave" },
  { value: 'spiral', label: "Spiral" },
] satisfies { value: GraphMotion; label: string }[];

/** A source node: title, what it decides, a real control, and the port its wire leaves from */
function Node({ title, tag, port, children }: { title: string; tag: string; port: (el: HTMLSpanElement | null) => void; children: ReactNode }) {
  return (
    <div className="relative w-full md:max-w-[300px] flex flex-col gap-[10px] p-[12px] bg-ds-surface border border-ds-hairline rounded-ds-card shadow-ds-raised">
      <div className="flex items-center justify-between gap-[8px]">
        <span className="text-ds-label font-medium text-ds-fg-strong">{title}</span>
        <span className="text-ds-caption font-medium uppercase tracking-[0.08em] text-ds-fg-muted">{tag}</span>
      </div>
      {children}
      <span ref={port} aria-hidden="true" className="max-md:hidden absolute -right-[6px] top-1/2 -mt-[5px] w-[10px] h-[10px] rounded-full bg-ds-surface border-2 border-ds-fg-muted" />
    </div>
  );
}

/**
 * How it works, after pryzm.design's "Wire it up as a graph": three source nodes (Marks, Field,
 * Motion), each a real control, wired into a Pattern node that plays the result live. Choices
 * are React state (they change on click); the preview is the export renderer (LivePattern).
 * The wires are measured from the ports on layout and written straight to the SVG paths.
 */
export function HowItWorks({ theme }: { theme: UiTheme }) {
  const [mark, setMark] = useState<GraphMark>('dot');
  const [field, setField] = useState<GraphField>('distance-euclidean');
  const [motion, setMotion] = useState<GraphMotion>('ripple');
  const state = useMemo(() => graphState(mark, field, motion, theme), [mark, field, motion, theme]);

  const stage = useRef<HTMLDivElement>(null);
  const ports = useRef<(HTMLSpanElement | null)[]>([]);
  const inlet = useRef<HTMLSpanElement>(null);
  const wires = useRef<(SVGPathElement | null)[]>([]);

  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const draw = () => {
      const b = box.getBoundingClientRect();
      const end = inlet.current?.getBoundingClientRect();
      ports.current.forEach((p, i) => {
        const wire = wires.current[i];
        if (!p || !wire || !end) return;
        const s = p.getBoundingClientRect();
        const sx = s.left + s.width / 2 - b.left, sy = s.top + s.height / 2 - b.top;
        const ex = end.left + end.width / 2 - b.left, ey = end.top + end.height / 2 - b.top;
        const dx = Math.max(40, (ex - sx) / 2);
        wire.setAttribute('d', `M ${sx} ${sy} C ${sx + dx} ${sy}, ${ex - dx} ${ey}, ${ex} ${ey}`);
      });
    };
    draw();
    const sizes = new ResizeObserver(draw);
    sizes.observe(box);
    return () => sizes.disconnect();
  }, []);

  return (
    <section id="how" className="scroll-mt-[24px] w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <SectionHeader
        title="Marks, field and motion, wired into a pattern."
        line="Change any part and the pattern redraws."
        action={<Button size="lg" className={PAGE_BUTTON} onClick={() => { window.location.href = NEW_PROJECT_URL; }}>Open the editor ↗</Button>}
      />

      {/* The floor: a still dot grid, Pryzm's graph paper in Dottra's own terms */}
      <div
        ref={stage}
        className="relative mt-[40px] overflow-hidden rounded-ds-popover border border-ds-hairline bg-ds-canvas bg-[radial-gradient(var(--ds-border-strong)_1px,transparent_1.5px)] bg-size-[18px_18px]"
      >
        <svg aria-hidden="true" className="max-md:hidden absolute inset-0 w-full h-full pointer-events-none">
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              ref={(el) => { wires.current[i] = el; }}
              fill="none"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              className="stroke-ds-fg-muted"
            />
          ))}
        </svg>

        <div className="relative grid md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] items-center gap-[32px] md:gap-[96px] p-[16px] md:p-[40px]">
          <div className="flex flex-col gap-[16px] md:gap-[28px]">
            <Node title="Marks" tag="What" port={(el) => { ports.current[0] = el; }}>
              <SegmentedControl value={mark} onChange={setMark} options={MARKS} />
            </Node>
            <Node title="Field" tag="Where" port={(el) => { ports.current[1] = el; }}>
              <SegmentedControl value={field} onChange={setField} options={FIELDS} />
            </Node>
            <Node title="Motion" tag="When" port={(el) => { ports.current[2] = el; }}>
              <SegmentedControl value={motion} onChange={setMotion} options={MOTIONS} />
            </Node>
          </div>

          <div className="relative w-full max-w-[460px] md:justify-self-end flex flex-col gap-[10px] p-[12px] bg-ds-surface border border-ds-hairline rounded-ds-card shadow-ds-raised">
            <span ref={inlet} aria-hidden="true" className="max-md:hidden absolute -left-[6px] top-1/2 -mt-[5px] w-[10px] h-[10px] rounded-full bg-ds-surface border-2 border-ds-fg-muted" />
            <div className="flex items-center justify-between gap-[8px]">
              <span className="text-ds-label font-medium text-ds-fg-strong">Pattern</span>
              <span className="text-ds-caption font-medium uppercase tracking-[0.08em] text-ds-fg-muted">Preview</span>
            </div>
            <LivePattern state={state} fit="contain" className={cn("aspect-square w-full rounded-ds-control overflow-hidden")} />
          </div>
        </div>
      </div>
    </section>
  );
}

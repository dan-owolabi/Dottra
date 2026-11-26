import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { useStore, type StoreState } from '../../store';
import type { CanvasViewportControls } from '../../components/canvas/CanvasPanel';
import type { MarkType } from '../../core/marks';
import { cn } from '../design-system/cn';
import { CanvasToolbar } from '../components/CanvasToolbar';
import { ExportPanel } from '../components/ExportPanel';
import { FieldControlsV2 } from '../components/controls/FieldControlsV2';
import { MotionControlsV2 } from '../components/controls/MotionControlsV2';
import { MARK_OPTIONS } from '../components/ui/complex/IconPicker';
import { EditorTopBar, StoreCanvas } from './LiveEditor';
import { Lines } from './motion/Lines';
import { reducedMotion } from './motion/ticker';
import './landing.css';

/** The frame the section's lines run down: 1200px between them, 40px gutters */
const FRAME = "w-full max-w-[1280px] mx-auto px-[16px] sm:px-[24px] lg:px-[40px]";

const STEPS = [
  { title: "Pick your marks", line: "Start with the building blocks of your design. Choose from thirteen unique marks to establish the visual language of your pattern." },
  { title: "Shape your field", line: "Decide how your pattern comes together. Adjust spacing, rows, density and noise to explore different compositions and visual structures." },
  { title: "Set the motion", line: "Give your creation a sense of movement. Experiment with motion settings to create anything from subtle animations to expressive visual effects." },
  { title: "Export your creation", line: "When you're happy with the result, take it wherever you need it. Export your pattern in different formats or integrate it directly into your product as code." },
];

/**
 * A cell's picture: pinned to the cell's top, under the caption's room, cropped. Each one fades
 * the way wonder.design's do (the masks are theirs, stop for stop):
 * - FADE_DOWN: an editor window, gone over the last quarter
 * - FADE_SOFT: the same, eased out in steps from just under half way
 * - FADE_LEFT: the export panel, running off the left edge, and its foot
 * - FADE_EDGES: the marks' frame (the second reference's fade), gone at the left, which runs off
 *   the cell, and softened at the foot
 */
const PICTURE = "pointer-events-none absolute inset-x-0 overflow-hidden";
const FADE_DOWN = "[mask-image:linear-gradient(black_75%,transparent)]";
const FADE_SOFT = "[mask-image:linear-gradient(black_45%,rgb(0_0_0/0.95)_60%,rgb(0_0_0/0.65)_75%,rgb(0_0_0/0.2)_90%,transparent)]";
const FADE_LEFT = "[mask-image:linear-gradient(to_left,black_60%,rgb(0_0_0/0.8)_70%,transparent_84%),linear-gradient(black_70%,transparent)] [mask-composite:intersect]";
const FADE_EDGES = "[mask-image:linear-gradient(to_right,transparent,black_35%),linear-gradient(black_75%,transparent)] [mask-composite:intersect]";
/** wonder's window edge and drop shadow, at the editor's own scale */
const WINDOW_SHADOW = "shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_0_0_1px_rgb(54_54_54/0.8),0_1px_2px_-0.5px_rgb(0_0_0/0.3),0_4px_8px_-3px_rgb(0_0_0/0.34),0_8px_20px_-2px_rgb(0_0_0/0.3)]";

/** The pointer glides between controls on the house movement curve, presses, and holds */
const GLIDE_MS = 700;
const PRESS_MS = 120;
const HOLD_MS = 2400;

/** The toolbar's zoom controls, which a picture has no use for */
const STILL_VIEW: CanvasViewportControls = { scale: 1, zoomTo: () => undefined, fit: () => undefined, reset: () => undefined };

/**
 * Lays a stage out at `width` px and scales it to its box's width, transform only, as wonder lays
 * its product windows out at full size and shrinks them into the cell.
 */
function useFit(width: number) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const b = box.current;
    const s = stage.current;
    if (!b || !s) return;
    const fit = () => { s.style.transform = `scale(${b.clientWidth / width})`; };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(b);
    return () => sizes.disconnect();
  }, [width]);
  return { box, stage };
}

/**
 * A window onto the editor: its top bar, then the workspace and the sidebar, laid out at `width`
 * × `height` and scaled to the box. Inert: only the cell's pointer works it.
 */
function EditorWindow({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const { box, stage } = useFit(width);
  return (
    <div ref={box} className="relative h-full">
      <div
        ref={stage}
        inert
        style={{ width, height }}
        className={cn("absolute left-0 top-0 origin-top-left flex flex-col gap-[8px] p-[8px] rounded-t-[16px] bg-ds-canvas", WINDOW_SHADOW)}
      >
        <EditorTopBar />
        <div className="flex-1 min-h-0 flex gap-[8px]">{children}</div>
      </div>
    </div>
  );
}

/** The artwork on the workspace, as the editor shows it, drawn at the picture's size */
function Workspace({ className }: { className: string }) {
  return (
    <div className="flex-1 min-w-0 flex items-center justify-center">
      <StoreCanvas density={0.6} className={cn("shrink-0", className)} />
    </div>
  );
}

/** The sidebar, scrolled to the step's section */
function Sidebar({ children }: { children: ReactNode }) {
  return (
    <div className="w-(--ds-sidebar-w) h-full shrink-0 flex flex-col items-start bg-ds-surface rounded-ds-card pl-[19px] pr-[15px] pt-[16px]">
      <div className="w-full flex flex-col items-start">{children}</div>
    </div>
  );
}

/**
 * The tiles, laid as the second reference lays its cards: rows of nine, every other row set half
 * a tile across. The thirteen marks sit in the middle three rows (four, five and four); every
 * other place holds an empty card, some with a bar, so the field runs past the frame on every side.
 */
const TILE_W = 148;
const TILE_H = 64;
const TILE_GAP = 12;
const PITCH_X = TILE_W + TILE_GAP;
const PITCH_Y = TILE_H + TILE_GAP;
const FIELD_COLS = 9;
const FIELD_ROWS = 7;
/** Where the marks go: row, then the columns they take */
const MARK_ROWS: [number, number, number][] = [[2, 3, 7], [3, 2, 7], [4, 3, 7]];
const TILES = (() => {
  const tiles: { x: number; y: number; mark?: (typeof MARK_OPTIONS)[number]; bar: boolean }[] = [];
  let next = 0;
  for (let row = 0; row < FIELD_ROWS; row++) {
    const marks = MARK_ROWS.find(([r]) => r === row);
    for (let col = 0; col < FIELD_COLS; col++) {
      const mark = marks && col >= marks[1] && col < marks[2] ? MARK_OPTIONS[next++] : undefined;
      tiles.push({ x: (row % 2 ? PITCH_X / 2 : 0) + col * PITCH_X, y: row * PITCH_Y, mark, bar: (row * 5 + col * 3) % 4 === 0 });
    }
  }
  return tiles;
})();

/**
 * The thirteen marks as cards among empty ones, behind a frame, the picked one bright and the
 * rest ghosts, the field sliding to keep the picked one in the frame's middle (the second
 * reference: one card in focus among faint ones, fading out to the edges). A card's click picks
 * its mark for the whole design, so the other pictures change with it.
 */
function MarkTiles() {
  const markType = useStore((s) => s.markType);
  const setMarkType = useStore((s) => s.setMarkType);
  const field = useRef<HTMLDivElement>(null);

  // The picked card to the frame's middle: at once the first time, then gliding
  useLayoutEffect(() => {
    const f = field.current;
    const frame = f?.parentElement;
    if (!f || !frame) return;
    const tile = TILES.find((t) => t.mark?.value === markType) ?? TILES.find((t) => t.mark)!;
    const place = () => {
      const x = frame.clientWidth / 2 - (tile.x + TILE_W / 2);
      const y = frame.clientHeight / 2 - (tile.y + TILE_H / 2);
      f.style.transform = `translate3d(${x}px,${y}px,0)`;
    };
    place();
    const ready = requestAnimationFrame(() => f.setAttribute('data-ready', ''));
    const sizes = new ResizeObserver(place);
    sizes.observe(frame);
    return () => {
      cancelAnimationFrame(ready);
      sizes.disconnect();
    };
  }, [markType]);

  return (
    <div className="absolute -left-[40px] right-[24px] md:right-[40px] top-[24px] md:top-[40px] bottom-[16px] md:bottom-[24px] overflow-hidden rounded-[20px] border border-ds-hairline bg-ds-surface/30">
      {/* The cards fade from the middle out to the frame, which stays */}
      <div className="absolute inset-0 [mask-image:radial-gradient(closest-side,black_40%,transparent)]">
        <div
          ref={field}
          inert
          className="absolute left-0 top-0 data-[ready]:transition-transform data-[ready]:duration-700 data-[ready]:ease-[cubic-bezier(0.77,0,0.175,1)]"
        >
          {TILES.map(({ x, y, mark, bar }) => {
            const box = { left: x, top: y, width: TILE_W, height: TILE_H };
            const ghost = "absolute flex items-center gap-[12px] px-[14px] rounded-[14px] border border-ds-hairline bg-ds-fg-strong/[0.02] text-left";
            if (!mark) {
              return (
                <span key={`${x},${y}`} style={box} className={ghost}>
                  {bar && <span className="h-[8px] w-[64px] rounded-full bg-ds-fg-strong/[0.05]" />}
                </span>
              );
            }
            const picked = mark.value === markType;
            return (
              <button key={mark.value} type="button" data-mark={mark.value} onClick={() => setMarkType(mark.value as MarkType)} style={box} className={ghost}>
                {/* The ghost: its mark faint, a bar where the name goes */}
                <span className="shrink-0 grid place-items-center w-[32px] h-[32px] rounded-[9px] bg-ds-fg-strong/[0.04] text-ds-fg-strong/30">{mark.icon}</span>
                <span className="h-[8px] w-[52px] rounded-full bg-ds-fg-strong/[0.06]" />
                {/* The picked card over it, faded in */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -inset-px flex items-center gap-[12px] px-[14px] rounded-[14px] border border-ds-border-strong bg-ds-surface shadow-ds-popover transition-opacity duration-200",
                    picked ? "opacity-100" : "opacity-0",
                  )}
                >
                  <span className="shrink-0 grid place-items-center w-[32px] h-[32px] rounded-[9px] bg-ds-accent text-ds-on-accent">{mark.icon}</span>
                  <span className="text-[15px] leading-[20px] font-medium text-ds-fg-strong">{mark.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** The cell's pointer, wonder's: white with a dark edge; its inner box presses */
function Pointer({ ref }: { ref: RefObject<HTMLDivElement | null> }) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.77,0,0.175,1)]"
    >
      <div className="origin-top-left transition-transform duration-[120ms] ease-out">
        <svg width="24" height="24" viewBox="0 0 24 24" className="-ml-[4px] -mt-[3px] drop-shadow-[0_1px_2px_rgb(0_0_0/0.45)]">
          <path d="M4 3 L4 19.5 L8.4 15.4 L11.3 21.8 L14.2 20.5 L11.4 14.2 L17.4 14.2 Z" fill="#fff" stroke="#111" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

/** What a cell's script can do with its pointer */
interface Driver {
  /** The cell's picture */
  picture: HTMLElement;
  /** A control in the picture; a missing one ends this pass */
  find: (selector: string, within?: ParentNode) => HTMLElement;
  /** A button or segment in `within` by its text */
  byText: (within: ParentNode, text: string) => HTMLElement;
  /** Glides the pointer onto an element's middle */
  to: (el: HTMLElement) => Promise<void>;
  /** Presses, clicking the element as it lets go */
  click: (el: HTMLElement) => Promise<void>;
  wait: (ms: number) => Promise<void>;
}

/** Thrown into a pass when the cell leaves the window; PASS when a control isn't there, which
 *  skips to the next pass */
const STOP = new Error('stop');
const PASS = new Error('pass');

const checked = (el: HTMLElement) => el.getAttribute('aria-checked') === 'true';

/**
 * Plays a cell's script on a loop while at least half the cell is in the window and the tab is
 * showing, as wonder's pointers work their windows. The pointer clicks the real controls, so the
 * store, the controls and the canvases change as they do in the editor. Off with reduced motion.
 */
function useCellDemo(cell: RefObject<HTMLElement | null>, pointer: RefObject<HTMLDivElement | null>, script: (d: Driver) => Promise<void>) {
  useEffect(() => {
    const root = cell.current;
    const hand = pointer.current;
    const picture = root?.querySelector<HTMLElement>('[data-picture]');
    if (!root || !hand || !picture || reducedMotion()) return;
    const press = hand.firstElementChild as HTMLElement;
    let run = 0;
    let running = false;
    let inView = false;
    const timers = new Set<number>();

    const start = () => {
      if (running) return;
      running = true;
      const me = ++run;
      const wait = (ms: number) => new Promise<void>((resolve, reject) => {
        if (me !== run) return reject(STOP);
        const t = window.setTimeout(() => {
          timers.delete(t);
          if (me === run) resolve();
          else reject(STOP);
        }, ms);
        timers.add(t);
      });
      const place = (x: number, y: number) => { hand.style.transform = `translate3d(${x}px,${y}px,0)`; };
      const d: Driver = {
        picture,
        find: (selector, within = picture) => {
          const el = within.querySelector<HTMLElement>(selector);
          if (!el) throw PASS;
          return el;
        },
        byText: (within, text) => {
          for (const el of within.querySelectorAll<HTMLElement>('button, [role="radio"], [role="option"]')) {
            if (el.textContent?.trim() === text) return el;
          }
          throw PASS;
        },
        to: async (el) => {
          const c = root.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          place(r.left - c.left + r.width / 2, r.top - c.top + r.height / 2);
          await wait(GLIDE_MS);
        },
        click: async (el) => {
          press.style.transform = 'scale(0.86)';
          await wait(PRESS_MS);
          press.style.transform = '';
          el.click();
        },
        wait,
      };
      // In from a resting place right of the middle, then round and round
      hand.style.transition = 'none';
      place(root.clientWidth * 0.62, root.clientHeight * 0.3);
      void hand.offsetWidth;
      hand.style.transition = '';
      hand.style.opacity = '1';
      void (async () => {
        for (;;) {
          try {
            await script(d);
          } catch (e) {
            if (e === STOP) return;
            if (e !== PASS) throw e;
            try {
              await wait(HOLD_MS);
            } catch {
              return;
            }
          }
        }
      })();
    };
    const stop = () => {
      if (!running) return;
      running = false;
      run++;
      for (const t of timers) window.clearTimeout(t);
      timers.clear();
      press.style.transform = '';
      hand.style.opacity = '0';
    };
    const sync = () => (inView && !document.hidden ? start() : stop());
    const seen = new IntersectionObserver(([e]) => {
      inView = !!e?.isIntersecting;
      sync();
    }, { threshold: 0.5 });
    seen.observe(root);
    document.addEventListener('visibilitychange', sync);
    return () => {
      seen.disconnect();
      document.removeEventListener('visibilitychange', sync);
      stop();
    };
  }, [cell, pointer, script]);
}

// The scripts. Each takes one turn of its tour per pass; the tours skip the Wave noise field
// and the Glow motion, as the page's patterns do.

let markTurn = 0;
/** Picks a mark next to the picked one: a tile in the clear middle of the picture */
async function pickMarks(d: Driver) {
  const box = d.picture.getBoundingClientRect();
  const picked = useStore.getState().markType;
  const near = [...d.picture.querySelectorAll<HTMLElement>('[data-mark]')].filter((tile) => {
    if (tile.dataset.mark === picked) return false;
    const r = tile.getBoundingClientRect();
    const x = (r.left + r.width / 2 - box.left) / box.width;
    const y = (r.top + r.height / 2 - box.top) / box.height;
    return x > 0.12 && x < 0.88 && y > 0.1 && y < 0.9;
  });
  const tile = near[markTurn++ % Math.max(1, near.length)];
  if (!tile) throw PASS;
  await d.to(tile);
  await d.click(tile);
  await d.wait(HOLD_MS);
}

const FIELD_TOUR = [['Radial', 'Angle'], ['Noise', 'Turb'], ['Directional', 'Diagonal'], ['Distance', 'Hollow']] as const;
let fieldTurn = 0;
/** A field type, then one of its modes */
async function shapeFields(d: Driver) {
  const [type, mode] = FIELD_TOUR[fieldTurn++ % FIELD_TOUR.length]!;
  const radio = d.find(`[role="radio"][aria-label="${type}"]`);
  await d.to(radio);
  if (!checked(radio)) await d.click(radio);
  await d.wait(400);
  const tile = d.byText(d.find('[data-controls]'), mode);
  await d.to(tile);
  if (!checked(tile)) await d.click(tile);
  await d.wait(HOLD_MS);
}

const MOTION_TOUR = ['Wave', 'Sweep', 'Pulse', 'Ripple'];
let motionTurn = 0;
/** Opens Motion → Type and picks the next motion */
async function setMotions(d: Driver) {
  const name = MOTION_TOUR[motionTurn++ % MOTION_TOUR.length]!;
  const trigger = d.find('button[aria-label="Motion type"]');
  const menu = () => trigger.parentElement?.querySelector<HTMLElement>('[role="listbox"]');
  if (!menu()) {
    await d.to(trigger);
    await d.click(trigger);
    await d.wait(220);
  }
  const list = menu();
  if (!list) throw PASS;
  const option = d.byText(list, name);
  await d.to(option);
  await d.click(option);
  await d.wait(HOLD_MS);
}

const FORMAT_TOUR = ['SVG', 'React', 'PNG'];
let formatTurn = 0;
/** The export panel's next format */
async function pickFormats(d: Driver) {
  const option = d.byText(d.find('[data-export]'), FORMAT_TOUR[formatTurn++ % FORMAT_TOUR.length]!);
  await d.to(option);
  if (!checked(option)) await d.click(option);
  await d.wait(HOLD_MS);
}

/**
 * One step: its picture across the top, its pointer, and the caption at the foot, the title
 * bright and the line after it faded (wonder's cells). Wide cells span two of the three columns.
 */
function Cell({ index, wide, picture, script }: { index: number; wide?: boolean; picture: ReactNode; script: (d: Driver) => Promise<void> }) {
  const cell = useRef<HTMLLIElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  useCellDemo(cell, pointer, script);
  const step = STEPS[index]!;
  return (
    <li
      ref={cell}
      className={cn(
        "relative flex flex-col justify-end gap-[8px] min-h-[360px] md:min-h-[448px] overflow-clip border-b border-ds-hairline p-[24px] md:p-[40px]",
        wide && "md:col-span-2",
        index % 2 === 0 && "md:border-r",
      )}
    >
      {picture}
      <div className="min-h-[224px] md:min-h-[288px] flex-1" />
      <div data-reveal="up" className="relative max-w-[448px] text-[15px] leading-[22px] font-normal text-ds-fg-strong/50 text-pretty">
        <h3 className="inline font-[inherit] text-ds-fg-strong">{step.title}.</h3> <p className="inline">{step.line}</p>
      </div>
      <Pointer ref={pointer} />
    </li>
  );
}

/** What the pointers change, put back when the section leaves the window */
type Demoed = Pick<StoreState, 'markType' | 'fieldType' | 'animationType'>;

/**
 * How it works, as wonder.design's "From live product to editable design" section, in the dark
 * theme: the heading in its own row, then the four steps in a grid of hairlines (a third and two
 * thirds, then two thirds and a third; one column on phones). Each step shows a piece of the real
 * editor, laid out at full size, shrunk into the cell and faded out as wonder fades its
 * screenshots, and a pointer works it while it's in view: it picks marks, changes the field and
 * the motion, and steps through the export formats. The pictures share one design (the store's,
 * the hero editor's), so a change in one shows in the others; what the pointers change is put
 * back when the section leaves the window, for the hero's demo to pick up where it was.
 */
export function HowItWorks() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let saved: Demoed | null = null;
    const seen = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        if (saved) return;
        const { markType, fieldType, animationType } = useStore.getState();
        saved = { markType, fieldType, animationType };
      } else if (saved) {
        useStore.setState(saved);
        saved = null;
      }
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      if (saved) useStore.setState(saved);
    };
  }, []);

  return (
    <section
      ref={section}
      id="how"
      data-theme="dark"
      aria-labelledby="how-title"
      className="v2-root mt-[120px] md:mt-[160px] bg-ds-canvas text-ds-fg-strong"
    >
      <div className={FRAME}>
        <div className="border-x border-ds-hairline">
          <div className="px-[24px] md:px-[40px] pt-[80px] md:pt-[128px] pb-[40px] border-b border-ds-hairline">
            <h2 id="how-title" data-reveal="lines" aria-label="Your ideas, shaped into motion." className="max-w-[720px] font-ds-display text-[30px] md:text-[40px] leading-[1.1] tracking-[-1px] font-normal text-ds-fg-strong text-balance">
              <Lines text="Your ideas, shaped into motion." />
            </h2>
            <p data-reveal="up" className="mt-[8px] max-w-[600px] text-[18px] leading-[26px] text-ds-fg-muted text-pretty">
              Creating generative patterns doesn't have to be complicated. Dottra gives you intuitive controls to experiment, customise and bring your ideas to life.
            </p>
          </div>

          <ol className="grid md:grid-cols-3">
            <Cell
              index={0}
              script={pickMarks}
              picture={
                <div data-picture aria-hidden="true" data-reveal="fade" className={cn(PICTURE, "top-0 h-[224px] md:h-[320px]", FADE_EDGES)}>
                  <MarkTiles />
                </div>
              }
            />
            <Cell
              index={1}
              wide
              script={shapeFields}
              picture={
                <div data-picture aria-hidden="true" data-reveal="fade" className={cn(PICTURE, "top-0 h-[224px] md:h-[320px]", FADE_DOWN)}>
                  <div className="mx-auto w-11/12 max-w-[672px] h-full pt-[24px] md:pt-[36px]">
                    <EditorWindow width={1200} height={600}>
                      <Workspace className="w-[500px] h-[500px]" />
                      <Sidebar><div data-controls className="w-full"><FieldControlsV2 /></div></Sidebar>
                    </EditorWindow>
                  </div>
                </div>
              }
            />
            <Cell
              index={2}
              wide
              script={setMotions}
              picture={
                <div data-picture aria-hidden="true" data-reveal="fade" className={cn(PICTURE, "top-0 h-[224px] md:h-[256px]")}>
                  <div className={cn("absolute inset-0", FADE_SOFT)}>
                    <div className="mx-auto w-11/12 max-w-[672px] h-full pt-[16px]">
                      <EditorWindow width={1400} height={700}>
                        <Workspace className="w-[600px] h-[600px]" />
                        <Sidebar><MotionControlsV2 /></Sidebar>
                      </EditorWindow>
                    </div>
                  </div>
                  {/* The canvas's toolbar over the fade, sharp, as wonder floats its tools */}
                  <div inert className="absolute bottom-[8px] inset-x-[24px] flex justify-center">
                    <div className="origin-bottom scale-[0.75] md:scale-[0.9]"><CanvasToolbar vp={STILL_VIEW} /></div>
                  </div>
                </div>
              }
            />
            <Cell
              index={3}
              script={pickFormats}
              picture={
                <div data-picture aria-hidden="true" data-reveal="fade" className={cn(PICTURE, "top-[16px] h-[224px] md:h-[288px]", FADE_LEFT)}>
                  {/* The top bar's Export open, its panel dropped under it, running off the left */}
                  <div inert className="absolute right-[24px] top-[8px] w-[640px] origin-top-right scale-[0.9]">
                    <EditorTopBar>
                      <div data-export className="absolute top-[calc(100%+8px)] right-[15px]"><ExportPanel /></div>
                    </EditorTopBar>
                  </div>
                </div>
              }
            />
          </ol>
          <div aria-hidden="true" className="h-[80px] md:h-[120px]" />
        </div>
      </div>
    </section>
  );
}

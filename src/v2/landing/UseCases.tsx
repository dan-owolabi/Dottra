import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Play } from 'lucide-react';
import { cn } from '../design-system/cn';
import { LivePattern } from './LivePattern';
import { SectionHeader } from './SectionHeader';
import { WebBookings, WebClaims, WebCrops, WebFooter, WebFreight, WebSignIn, WebSignUp, WebSolar } from './WebExperiences';
import { PostEvent, PostHiring, PostNote, PostOpenDay, PosterGrey, PosterLemon, PostStudio, PosterConcert, PostTeam, TalkSlide } from './SocialCampaigns';
import { USE_CASE_LOOKS, lookState, type Look } from './previewState';
import './landing.css';

/** A mock floating on its slide's pattern, centred and scaled up with the display. Its opaque
 *  parts are the surface colour; the rest is left open, so the pattern behind is what the mock
 *  shows. */
const FLOAT = "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-[1.1] sm:scale-[1.4] lg:scale-[1.7]";
const WINDOW = "overflow-hidden rounded-ds-card shadow-ds-popover";
const BAR = "rounded-full bg-ds-control-strong";

/** A video frame over its timeline: the pattern is the footage, and the playhead runs */
function MotionMock() {
  return (
    <div className={cn(FLOAT, WINDOW, "w-[212px]")}>
      <div className="aspect-video border-[3px] border-b-0 border-ds-surface" />
      <div className="flex items-start gap-[8px] p-[8px] bg-ds-surface">
        <span className="shrink-0 w-[18px] h-[18px] grid place-items-center rounded-full bg-ds-fg-strong text-ds-surface">
          <Play className="w-[8px] h-[8px] fill-current" />
        </span>
        <div className="relative flex-1 flex flex-col gap-[5px] py-[2px]">
          <div className="h-[7px] rounded-full bg-ds-control"><span className="block ml-[8%] w-[52%] h-full rounded-full bg-ds-fg-subtle" /></div>
          <div className="h-[7px] rounded-full bg-ds-control"><span className="block ml-[34%] w-[58%] h-full rounded-full bg-ds-border-strong" /></div>
          <div className="h-[7px] rounded-full bg-ds-control"><span className="block ml-[18%] w-[30%] h-full rounded-full bg-ds-border-strong" /></div>
          <div className="mock-playhead pointer-events-none absolute -inset-y-[2px] inset-x-0">
            <span className="absolute left-0 inset-y-0 w-[2px] rounded-full bg-ds-accent" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A slide over the deck's thumbnails: the pattern fills the slide's other half */
function SlidesMock() {
  return (
    <div className={cn(FLOAT, "w-[216px] flex flex-col gap-[8px]")}>
      <div className={cn(WINDOW, "aspect-video grid grid-cols-2 border-[3px] border-ds-surface")}>
        <div className="flex flex-col justify-center gap-[5px] pl-[9px] pr-[12px] bg-ds-surface">
          <span className="w-[82%] h-[8px] rounded-full bg-ds-fg-strong" />
          <span className="w-[56%] h-[8px] rounded-full bg-ds-fg-strong" />
          <span className={cn(BAR, "mt-[5px] w-[90%] h-[4px]")} />
          <span className={cn(BAR, "w-[70%] h-[4px]")} />
        </div>
      </div>
      <div className="flex gap-[6px]">
        <span className="flex-1 aspect-video rounded-ds-chip border-2 border-ds-accent shadow-ds-popover" />
        <span className="flex-1 aspect-video rounded-ds-chip bg-ds-surface shadow-ds-popover" />
        <span className="flex-1 aspect-video rounded-ds-chip bg-ds-surface shadow-ds-popover" />
        <span className="flex-1 aspect-video rounded-ds-chip bg-ds-surface shadow-ds-popover" />
      </div>
    </div>
  );
}

/** Hover moves: 180ms on the house curve; `scale` and `translate` are their own properties */
const HOVER = "transition-[scale,translate] duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)]";

/** A case still shown as a mock: a live pattern with the setting floating on it. On hover the
 *  pattern leans in and the mock lifts. */
function MockPicture({ look, mock }: { look: Look; mock: ReactNode }) {
  const state = useMemo(() => lookState(look), [look]);
  return (
    <>
      <LivePattern state={state} className={cn("absolute inset-0", HOVER, "motion-safe:group-hover:scale-[1.04]")} />
      <div className={cn("absolute inset-0", HOVER, "motion-safe:group-hover:-translate-y-[6px]")}>{mock}</div>
    </>
  );
}

/** One slide in a use case's display; its title names it for screen readers */
interface Slide { title: string; picture: ReactNode }
/** A use case: its tab on the left, and its slides. Cases are made real one by one; until then
 *  a case has the one picture it had before, its pattern with a mock of the setting. */
interface UseCase {
  title: string;
  line: string;
  slides: Slide[];
  /** Landscape slides (6:5), for web pages in browser windows; portrait (5:6) without */
  wide?: boolean;
}

const POSTS = { title: "A post" };
const POSTERS = { title: "A poster" };

const CASES: UseCase[] = [
  {
    title: "Web & Digital Experiences",
    line: "Give your websites and digital products a distinctive visual identity. Create generative backgrounds, interactive elements and patterns that make digital experiences more engaging.",
    wide: true,
    slides: [
      { title: "A freight company's home page", picture: <WebFreight /> },
      { title: "An insurer's home page", picture: <WebClaims /> },
      { title: "A sign-in page", picture: <WebSignIn /> },
      { title: "A booking service's home page", picture: <WebBookings /> },
      { title: "A solar company's home page", picture: <WebSolar /> },
      { title: "A travel company's footer", picture: <WebFooter /> },
      { title: "A farm-data company's home page", picture: <WebCrops /> },
      { title: "A sign-up page", picture: <WebSignUp /> },
    ],
  },
  {
    title: "Motion Graphics",
    line: "Explore movement, rhythm and visual expression. Create animated patterns that bring energy and character to your motion design projects.",
    slides: [{ title: "Loops for any timeline", picture: <MockPicture look={USE_CASE_LOOKS.motion} mock={<MotionMock />} /> }],
  },
  {
    title: "Social Media & Campaigns",
    line: "Move beyond ordinary graphics. Create distinctive visuals for social posts, digital campaigns, promotional content and creative storytelling.",
    slides: [
      { ...POSTS, picture: <PostStudio /> },
      { ...POSTS, picture: <PostHiring /> },
      { ...POSTS, picture: <PostEvent /> },
      { ...POSTS, picture: <PostNote /> },
      { ...POSTS, picture: <PostTeam /> },
      { ...POSTS, picture: <PostOpenDay /> },
      { ...POSTERS, picture: <PosterLemon /> },
      { ...POSTERS, picture: <PosterGrey /> },
      { title: "A summit's title card", picture: <TalkSlide /> },
      { title: "A concert poster", picture: <PosterConcert /> },
    ],
  },
  {
    title: "Presentations & Editorial",
    line: "Make your ideas more visually engaging. Use custom patterns, textures and compositions to add personality to presentations and editorial layouts.",
    slides: [{ title: "Slides with texture", picture: <MockPicture look={USE_CASE_LOOKS.slides} mock={<SlidesMock />} /> }],
  },
];

/** The case open when the page loads: the first made real */
const FIRST_OPEN = 2;

/** The display's ground: near black, with a faint, still pattern of tiny dots that's only just
 *  there (Danny, 18 Nov 2026: dark, the pattern very faint, not distracting, and tiny) */
const GROUND: Look = { mark: 'dot', side: 50, rows: 60, cols: 50, sizes: [0.12, 0.4], quantize: 3, field: 'turbulence-noise', motion: 'none', background: '#141414', marks: ['#1A1A1A', '#222222'] };

function Ground() {
  const state = useMemo(() => lookState(GROUND), []);
  return <LivePattern state={state} fit="cover" playing={false} className="absolute inset-0" />;
}

/** How long each slide takes to pass through the display (s). Danny asked for fast, then for
 *  slower (18 Nov 2026): 1.6 → 2.6 */
const PASS_S = 2.6;

/**
 * A case's display: its slides in a row running through a portrait window without stopping, a
 * marquee at one even speed (Danny, 18 Nov 2026: "fast, smooth, no stopping"; no arrows, count or
 * caption). The row is there twice and moves one row's width each loop, so the loop never
 * shows a seam. The motion is a CSS animation on `transform` (landing.css), so it runs on the
 * compositor and stays smooth while the patterns draw. It pauses offscreen and in a hidden tab,
 * and stands still under reduced motion.
 *
 * The window fills the wide column (Danny, 18 Nov 2026: wider): landscape, 6:5, from 1024px, so
 * a poster and part of the next show at once; portrait, 5:6, below, one at a time. Each slide is
 * 5:6 at the window's height and a container itself, so the work on it can be inset evenly in
 * its own cqw. Patterns on slides out
 * of the window stop (LivePattern watches its own visibility).
 */
function Display({ name, slides, wide = false }: { name: string; slides: Slide[]; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const count = slides.length;
  const loops = count > 1;

  useEffect(() => {
    const el = box.current;
    if (!el || !loops) return;
    let seen = false;
    const update = () => setRunning(seen && document.visibilityState === 'visible');
    const io = new IntersectionObserver((entries) => {
      seen = entries[entries.length - 1]?.isIntersecting ?? false;
      update();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [loops]);

  /* A slide in the row is as tall as the display and 5:6, so it's sized from the display's height
     (cqh, the display is a size container); a case with one slide fills the display */
  const slide = (s: Slide, key: string, copy: boolean) => (
    <div
      key={key}
      role={copy ? undefined : "group"}
      aria-roledescription={copy ? undefined : "slide"}
      aria-label={copy ? undefined : s.title}
      aria-hidden={copy || undefined}
      className={cn("@container group overflow-hidden", !loops ? "absolute inset-0" : wide ? "relative shrink-0 h-full w-[calc(100cqh*6/5)]" : "relative shrink-0 h-full w-[calc(100cqh*5/6)]")}
    >
      <div aria-hidden="true" className="absolute inset-0">{s.picture}</div>
    </div>
  );

  return (
    <div
      ref={box}
      role="region"
      aria-roledescription="carousel"
      aria-label={name}
      className="relative w-full max-lg:max-w-[560px] aspect-[5/6] lg:aspect-[6/5] overflow-hidden rounded-[8px] bg-[#141414] [container-type:size]"
    >
      <Ground />
      {loops ? (
        <div
          data-running={running || undefined}
          style={{ '--pass': `${count * PASS_S}s` } as CSSProperties}
          className="marquee relative flex w-max h-full"
        >
          {slides.map((s, i) => slide(s, `a${i}`, false))}
          {slides.map((s, i) => slide(s, `b${i}`, true))}
        </div>
      ) : (
        slide(slides[0]!, 'only', false)
      )}
    </div>
  );
}

/**
 * Where the patterns go, laid out as the product section Danny sent, in two columns (Danny, 18
 * Nov 2026): a narrow one listing the four use cases as tabs, the open one's line under its name,
 * hairlines between, and one for the open case's display filling the rest, its work running
 * through it one piece after another (Display). A new tab's display fades in (opacity only, as a panel switch
 * should). The list and the display rise in as the section scrolls in.
 *
 * Below 1024px the list stacks over the display.
 */
export function UseCases() {
  const [open, setOpen] = useState(FIRST_OPEN);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = CASES[open]!;

  // The tabs are one stop for Tab; the arrow keys, Home and End move between them
  const onKey = (e: KeyboardEvent) => {
    const last = CASES.length - 1;
    const to = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (open === last ? 0 : open + 1)
      : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (open === 0 ? last : open - 1)
        : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    setOpen(to);
    tabs.current[to]?.focus();
  };

  return (
    <section id="use-cases" className="scroll-mt-[24px] w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <SectionHeader
        title="One tool. Countless ways to create."
        line="Dottra gives you the freedom to create unique visual patterns for almost any digital experience. From subtle backgrounds to expressive motion graphics, turn simple shapes into something memorable."
      />
      <div className="mt-[48px] md:mt-[72px] grid gap-y-[40px] lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-x-[48px]">
        <div role="tablist" aria-label="Use cases" aria-orientation="vertical" data-reveal="up" className="self-start flex flex-col max-w-[480px]">
          {CASES.map((c, i) => {
            const on = i === open;
            return (
              <button
                key={c.title}
                ref={(el) => { tabs.current[i] = el; }}
                type="button"
                role="tab"
                id={`case-tab-${i}`}
                aria-selected={on}
                aria-controls="case-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setOpen(i)}
                onKeyDown={onKey}
                className="group/tab text-left py-[16px] first:pt-0 border-b border-ds-hairline outline-none focus-visible:ring-2 focus-visible:ring-ds-accent focus-visible:ring-offset-4 focus-visible:ring-offset-ds-canvas rounded-[2px]"
              >
                <span className={cn("block text-[16px] leading-[24px] font-medium", on ? "text-ds-fg-strong" : "text-ds-fg-subtle group-hover/tab:text-ds-fg-strong")}>{c.title}</span>
                {on && <span className="tab-in block mt-[6px] text-[15px] leading-[22px] text-ds-fg-muted text-pretty">{c.line}</span>}
              </button>
            );
          })}
        </div>
        <div role="tabpanel" id="case-panel" aria-labelledby={`case-tab-${open}`} data-reveal="up" className="min-w-0">
          <div key={open} className="tab-in">
            <Display name={current.title} slides={current.slides} wide={current.wide} />
          </div>
        </div>
      </div>
    </section>
  );
}

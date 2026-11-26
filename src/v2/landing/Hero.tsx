import type { CSSProperties } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../design-system/cn';
import { Logo } from '../components/brand/Logo';
import { Button } from '../components/ui/primitives/Button';
import { NEW_PROJECT_URL, PROJECTS_URL } from '../projects/api';
import type { UiTheme } from '../../store/slices/ui';
import { LiveEditor } from './LiveEditor';
import { Sky } from './Sky';
import { Magnetic } from './motion/Magnetic';
import { scrollToElement } from './motion/smoothScroll';
import { PRESS } from './styles';
import './landing.css';

/** The hero's two buttons: a size up from the DS lg */
const HERO_BUTTON = "h-[44px] px-[22px] text-ds-heading";

const WIDE = "w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px]";
/** When a piece of the hero comes in after the page opens (landing.css, .hero-*) */
const at = (ms: number) => ({ '--at': `${ms}ms` }) as CSSProperties;

/** White on the orange, as mindcloud's are on its blue */
const LINK = "h-[30px] px-[10px] flex items-center gap-[2px] rounded-ds-control text-ds-label text-ds-on-accent hover:bg-ds-on-accent/10 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ds-on-accent";

/**
 * The landing page's top, laid out like mindcloud.co's hero: the orange sky (Sky.tsx) with a
 * faint live pattern, the headline and two buttons, then the editor demoed, rising out of the
 * sky (LiveEditor.tsx), tilted back until it scrolls into view. Text on the sky is white.
 *
 * It plays in as the page opens, 100ms between stages, without waiting for a scroll: the header
 * fades in, the headline's two lines rise from their masks, the line and buttons follow, then the
 * editor rises. Scrolling away, the words drift up and fade while the sky falls behind
 * (landing.css). The main button is magnetic.
 */
export function Hero({ theme, account, accountReady }: { theme: UiTheme; account: string; accountReady: boolean }) {
  const go = (url: string) => () => { window.location.href = url; };
  /** Glides to a section of this page, as the page's own links do (LandingPage) */
  const glideTo = (id: string) => () => {
    const el = document.getElementById(id);
    if (!el) return;
    history.pushState(null, '', `#${id}`);
    scrollToElement(el);
  };

  return (
    // The sky keeps mindcloud's 860px proportions on its own layer, whatever the section's height;
    // the editor rises out of its bottom, its top third in the first screen
    // Clipped, not hidden: overflow-hidden would make the section a scroll container, and the
    // editor's tilt (a view() timeline on the nearest one) would never move
    <section className="relative overflow-clip flex flex-col">
      <div aria-hidden="true" className="sky-drift absolute inset-x-0 top-0 h-[760px] md:h-[860px]">
        <Sky theme={theme} sequence={['hive', 'shards']} clear="opacity-70 [mask-image:linear-gradient(to_bottom,transparent_4%,black_28%),radial-gradient(ellipse_30%_20%_at_50%_42%,transparent_35%,black_90%)] [mask-composite:intersect]" />
        {/* The content column's edges, as faint lines */}
        <div className="pointer-events-none absolute inset-0 max-sm:hidden">
          <div className="h-full max-w-[1120px] mx-auto border-x border-ds-on-accent/15" />
        </div>
      </div>

      <header className="hero-fade relative z-10 border-b border-ds-on-accent/15" style={at(0)}>
        <div className={cn(WIDE, "grid grid-cols-[1fr_auto_1fr] items-center gap-[12px] h-[64px]")}>
          {/* The mark's dots take the text colour here, or they'd vanish into the orange */}
          <a href="/" aria-label="Dottra" className="justify-self-start flex rounded-ds-control outline-none focus-visible:ring-2 focus-visible:ring-ds-on-accent [--ds-accent:var(--ds-on-accent)]">
            <Logo className="h-[18px] w-auto text-ds-on-accent" />
          </a>
          <nav aria-label="Page" className="max-md:hidden flex items-center gap-[2px]">
            <a href="#use-cases" className={LINK}>Use cases</a>
            <a href="#how" className={LINK}>How it works</a>
            <a href="#features" className={LINK}>Features</a>
            <a href="#faq" className={LINK}>FAQ</a>
          </nav>
          {/* Buttons, each in its own container: glass for the account, white for starting.
              The same in both themes, because the header always sits on the dark top of the sky. */}
          <div className="col-start-3 justify-self-end flex items-center gap-[6px]">
            {/* Hidden until the session is known, so the label doesn't flip */}
            <Button
              className={cn(PRESS, "whitespace-nowrap bg-ds-on-accent/10 hover:bg-ds-on-accent/20 border border-ds-on-accent/20 text-ds-on-accent", !accountReady && "invisible")}
              onClick={go(PROJECTS_URL)}
            >
              {account}
            </Button>
            <Button className={cn(PRESS, "whitespace-nowrap max-sm:hidden bg-ds-on-accent hover:bg-ds-on-accent/90 text-ds-popover")} onClick={go(NEW_PROJECT_URL)}>
              Start a pattern
              <ChevronRight aria-hidden="true" strokeWidth={2} className="w-[14px] h-[14px] -mr-[4px]" />
            </Button>
          </div>
        </div>
      </header>

      <div className={cn(WIDE, "relative z-10 flex flex-col items-center text-center pt-[96px] md:pt-[136px]")}>
        {/* The words drift up and fade as the page scrolls away (.hero-out) */}
        <div className="hero-out flex flex-col items-center">
          {/* White on the sky, as mindcloud's is on its blue; each line rises from its own mask */}
          <h1 className="font-ds-display text-ds-display md:text-[48px] md:leading-[1.05] tracking-[-1px] font-normal text-balance">
            <span className="line"><span className="line-in hero-line text-ds-on-accent" style={at(100)}>Dot patterns that move.</span></span>
            <span className="line"><span className="line-in hero-line text-ds-on-accent/80" style={at(180)}>Made in your browser.</span></span>
          </h1>
          <p className="hero-up mt-[8px] max-w-[520px] text-ds-heading text-ds-on-accent" style={at(300)}>
            Pick the marks, shape the field and set the motion. Dottra draws it live, then exports video, images or code.
          </p>

          {/* Bigger than the DS lg, and the primary stays dark in both themes (the DS primary
              turns white in dark) */}
          <div className="hero-up mt-[32px] flex flex-wrap justify-center gap-[10px]" style={at(400)}>
            <Magnetic>
              <Button size="lg" className={cn(HERO_BUTTON, PRESS, "bg-ds-popover hover:bg-ds-popover-active text-ds-popover-fg")} onClick={go(NEW_PROJECT_URL)}>
                Start a pattern
              </Button>
            </Magnetic>
            <Button size="lg" className={cn(HERO_BUTTON, PRESS)} onClick={glideTo('how')}>See how it works</Button>
          </div>
        </div>

        {/* The editor, demoed, rising out of the sky; it lies back and flattens as it scrolls in.
            It's in the dark theme whatever the page's, and wider than the page's column: from
            768px, 24px in from the window's edges up to 1200px, the width of the page's vertical
            lines below (Danny, 18 Nov 2026: wider, then not that wide); on phones 10px into the
            page's margins either side, a wide, short frame. As a centred flex item wider than its
            column, it spills evenly over both sides. */}
        <div className="hero-rise w-full max-md:w-[calc(100%+20px)] max-md:-mx-[10px] md:w-[calc(100vw-48px)] md:max-w-[1200px] mt-[56px]" style={at(550)}>
          <div data-theme="dark" className="v2-root editor-tilt w-full">
            <LiveEditor theme="dark" />
          </div>
        </div>
      </div>
    </section>
  );
}

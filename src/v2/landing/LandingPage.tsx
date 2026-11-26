import { useEffect, useLayoutEffect, useRef } from 'react';
import { authClient } from '../../auth/client';
import { useStore } from '../../store';
import { cn } from '../design-system/cn';
import { Logo, WordmarkDots } from '../components/brand/Logo';
import { PROJECTS_URL } from '../projects/api';
import { ClosingCard } from './ClosingCard';
import { Faq } from './Faq';
import { Hero } from './Hero';
import { UseCases } from './UseCases';
import { HowItWorks } from './HowItWorks';
import { Features } from './Features';
import { startReveals } from './motion/reveal';
import { scrollToElement, startSmoothScroll } from './motion/smoothScroll';

const WIDE = "w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px]";
const FOOT_HEAD = "mb-[4px] text-[14px] leading-[20px] font-medium text-ds-fg-strong";
const FOOT_LINK = "self-start text-[16px] leading-[24px] text-ds-fg-muted hover:text-ds-fg-strong transition-colors rounded-ds-control outline-none focus-visible:ring-2 focus-visible:ring-ds-accent";
/**
 * The page's two vertical lines, the ones How it works frames itself with (its FRAME: 1280px at
 * most, inset 16/24/40px), run behind every section below the hero (Danny, 18 Nov 2026). They sit
 * under the sections, so a section with its own ground (How it works) covers them and draws its
 * own at the same place, and take the hairline of the theme they're in. From 768px: on a phone
 * they'd sit on the text's edge.
 */
function Rails() {
  return (
    <div aria-hidden="true" className="max-md:hidden pointer-events-none absolute inset-0 -z-10">
      <div className="h-full w-full max-w-[1280px] mx-auto px-[16px] sm:px-[24px] lg:px-[40px]">
        <div className="h-full border-x border-ds-hairline" />
      </div>
    </div>
  );
}

/** A link whose page doesn't exist yet: the name, not clickable, marked Soon */
const FOOT_SOON = "flex flex-wrap items-center gap-x-[8px] gap-y-[4px] md:whitespace-nowrap text-[16px] leading-[24px] text-ds-fg-muted";
const SOON = "px-[6px] py-[1px] rounded-full border border-ds-hairline text-[11px] leading-[16px] font-medium text-ds-fg-muted";

/** Footer columns with no pages yet (Danny, 15 Nov 2026: show them as Soon) */
const LATER = [
  { name: "Resources", links: ["Getting started", "Changelog", "Contact"] },
  { name: "Legal", links: ["Privacy policy", "Terms of service"] },
];

/**
 * dottra.app, in the owner's words (the "Dottra landing page content" document), top to bottom:
 * - the hero: an orange sky with a faint live pattern, and the editor demoed by a cursor
 * - use cases: two columns, the four cases as tabs and the open one's display, a carousel of its
 *   work one piece to a slide (after a product section Danny sent); the cases are made real one
 *   by one, Social Media & Campaigns first
 * - how it works: wonder.design's "From live product to editable design" grid, in the dark theme,
 *   each step a piece of the real editor faded out as wonder fades its screenshots, worked by a
 *   pointer
 * - features: one bento, as the bento sections on saaspo.com
 * - on dark: the FAQ accordion, the brand-colour closing card and the footer, its wordmark in dots
 * The references set the scale and structure; the design system gives colours, type and controls.
 *
 * Motion (motion/, GSAP's effects without GSAP): smoothed wheel scrolling on desktop, reveals that
 * play once as each piece scrolls in, headings whose lines rise from a mask, scroll-scrubbed
 * depth, and pointer effects. The page's own links glide to their section.
 */
export function LandingPage() {
  const uiTheme = useStore((s) => s.uiTheme);
  const { data: session, isPending } = authClient.useSession();
  const account = session ? "Open patterns" : "Sign in";
  const page = useRef<HTMLDivElement>(null);

  // Before the first paint: from here on, what reveals on scroll starts hidden (landing.css)
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add('motion-on');
    return () => root.classList.remove('motion-on');
  }, []);

  useEffect(() => {
    const stopReveals = page.current ? startReveals(page.current) : () => {};
    const stopSmooth = startSmoothScroll();
    // The page's own links (nav, footer) glide to their section; anything that handled its own
    // click, or a click meant for a new tab, is left alone
    const glide = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      const id = link?.getAttribute('href')?.slice(1);
      const to = id ? document.getElementById(id) : null;
      if (!to) return;
      e.preventDefault();
      history.pushState(null, '', `#${id}`);
      scrollToElement(to);
    };
    document.addEventListener('click', glide);
    return () => {
      stopReveals();
      stopSmooth();
      document.removeEventListener('click', glide);
    };
  }, []);

  return (
    <div ref={page} data-theme={uiTheme} className="v2-root min-h-dvh bg-ds-canvas text-ds-fg-strong">
      <main>
        {/* The hero carries the editor, demoed, rising out of its sky */}
        <Hero theme={uiTheme} account={account} accountReady={!isPending} />
        {/* Below the hero, the page's two lines run down the sections. The space before the dark
            part is inside this, so they don't break. */}
        <div className="relative isolate flow-root pb-[120px] md:pb-[160px]">
          <Rails />
          <UseCases />
          <HowItWorks />
          <Features />
        </div>
      </main>

      {/* From the FAQs down, the page is dark whatever its theme */}
      <div data-theme="dark" className="v2-root relative isolate flow-root bg-ds-canvas text-ds-fg-strong">
        <Rails />
        <Faq />
        <ClosingCard theme="dark" />

        <footer className={cn(WIDE, "mt-[120px] md:mt-[160px] pb-[32px]")}>
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-[48px]">
            {/* The description and each column rise in as a wave */}
            <div data-reveal="up" className="lg:flex-1 flex flex-col gap-[16px] max-w-[360px]">
              <Logo className="h-[24px] w-auto self-start" />
              <p className="text-[16px] leading-[24px] text-ds-fg-muted text-pretty">
                A creative space for generative patterns and motion. Explore shapes, experiment with possibilities and bring your visual ideas to life.
              </p>
            </div>
            <div className="shrink-0 grid grid-cols-2 md:grid-cols-[repeat(4,auto)] gap-x-[24px] md:gap-x-[48px] gap-y-[40px]">
              <nav data-reveal="up" aria-label="Product" className="flex flex-col gap-[10px]">
                <p className={FOOT_HEAD}>Product</p>
                <a href="#use-cases" className={FOOT_LINK}>Use cases</a>
                <a href="#how" className={FOOT_LINK}>How it works</a>
                <a href="#features" className={FOOT_LINK}>Features</a>
                <a href="#faq" className={FOOT_LINK}>FAQs</a>
              </nav>
              <nav data-reveal="up" aria-label="Account" className={cn("flex flex-col gap-[10px]", isPending && "invisible")}>
                <p className={FOOT_HEAD}>Account</p>
                {session ? (
                  <a href={PROJECTS_URL} className={FOOT_LINK}>Open patterns</a>
                ) : (
                  <>
                    <a href={PROJECTS_URL} className={FOOT_LINK}>Sign in</a>
                    <a href={`${PROJECTS_URL}?signup`} className={FOOT_LINK}>Create account</a>
                  </>
                )}
              </nav>
              {LATER.map((column) => (
                <div key={column.name} data-reveal="up" className="flex flex-col gap-[10px]">
                  <p className={FOOT_HEAD}>{column.name}</p>
                  {column.links.map((link) => (
                    <span key={link} className={FOOT_SOON}>{link}<span className={SOON}>Soon</span></span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {/* The name, as large as the page is wide, set in dots */}
          <WordmarkDots className="mt-[64px] md:mt-[96px] w-full h-auto text-ds-border-strong" />
          <p className="mt-[32px] pt-[20px] border-t border-ds-hairline text-[14px] leading-[20px] text-ds-fg-muted">© 2026 Dottra. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}

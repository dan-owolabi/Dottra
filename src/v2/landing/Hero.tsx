import { ChevronRight } from 'lucide-react';
import { cn } from '../design-system/cn';
import { Logo } from '../components/brand/Logo';
import { Button } from '../components/ui/primitives/Button';
import { NEW_PROJECT_URL, PROJECTS_URL } from '../projects/api';
import type { UiTheme } from '../../store/slices/ui';
import { Sky } from './Sky';

/** What Export offers today (ExportPanel.tsx) */
const FORMATS = ["MP4", "GIF", "PNG", "SVG", "CSS", "React"];

const WIDE = "w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px]";
/** White on the orange, as mindcloud's are on its blue */
const LINK = "h-[30px] px-[10px] flex items-center gap-[2px] rounded-ds-control text-ds-label text-ds-on-accent hover:bg-ds-on-accent/10 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ds-on-accent";

/**
 * The landing page's top, laid out like mindcloud.co's hero: the orange sky (Sky.tsx) with a
 * faint live pattern, a pill, the headline, two buttons, then the export formats where
 * mindcloud lists its customers. Text on the sky is white; the formats sit where the sky has
 * faded into the page.
 */
export function Hero({ theme, account, accountReady }: { theme: UiTheme; account: string; accountReady: boolean }) {
  const go = (url: string) => () => { window.location.href = url; };

  return (
    // mindcloud's proportions: an 860px hero whose sky is 95% of it, with the pill at a quarter
    // of the sky, the headline from 34%, the paragraph from 49%, the buttons from 60% and the
    // formats row at the very bottom, so each line sits on the same part of the dome
    <section className="relative overflow-hidden flex flex-col md:min-h-[860px]">
      <Sky theme={theme} sequence={['hive', 'shards']} clear="[mask-image:linear-gradient(to_bottom,transparent_10%,black_50%),radial-gradient(ellipse_34%_22%_at_50%_42%,transparent_40%,black_100%)] [mask-composite:intersect]" />
      {/* The content column's edges, as faint lines */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 max-sm:hidden">
        <div className="h-full max-w-[1120px] mx-auto border-x border-ds-on-accent/15" />
      </div>

      <header className="relative z-10 border-b border-ds-on-accent/15">
        <div className={cn(WIDE, "grid grid-cols-[1fr_auto_1fr] items-center gap-[12px] h-[64px]")}>
          {/* The mark's dots take the text colour here, or they'd vanish into the orange */}
          <a href="/" aria-label="Dottra" className="justify-self-start flex rounded-ds-control outline-none focus-visible:ring-2 focus-visible:ring-ds-on-accent [--ds-accent:var(--ds-on-accent)]">
            <Logo className="h-[18px] w-auto text-ds-on-accent" />
          </a>
          <nav aria-label="Page" className="max-md:hidden flex items-center gap-[2px]">
            <a href="#how" className={LINK}>How it works</a>
            <a href="#faq" className={LINK}>FAQ</a>
          </nav>
          <div className="col-start-3 justify-self-end flex items-center gap-[2px]">
            {/* Hidden until the session is known, so the label doesn't flip */}
            <a href={PROJECTS_URL} className={cn(LINK, !accountReady && "invisible")}>{account}</a>
            <a href={NEW_PROJECT_URL} className={cn(LINK, "font-medium max-sm:hidden")}>
              Start a pattern
              <ChevronRight aria-hidden="true" strokeWidth={1.75} className="w-[14px] h-[14px]" />
            </a>
          </div>
        </div>
      </header>

      <div className={cn(WIDE, "relative z-10 flex-1 flex flex-col items-center text-center pt-[96px] md:pt-[144px]")}>
        {/* White on the sky, as mindcloud's is on its blue */}
        <a
          href="#how"
          className="inline-flex items-center h-[32px] rounded-full border border-ds-on-accent/20 bg-ds-on-accent/10 backdrop-blur-md text-ds-label text-ds-on-accent hover:bg-ds-on-accent/15 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ds-on-accent"
        >
          <span className="pl-[14px] pr-[10px]">Export to MP4, GIF, SVG and React</span>
          <span aria-hidden="true" className="w-px h-[14px] bg-ds-on-accent/30" />
          <span className="pl-[10px] pr-[14px] font-medium">See how</span>
        </a>

        <h1 className="mt-[28px] md:mt-[40px] text-ds-display md:text-ds-hero font-normal">
          <span className="block text-ds-on-accent">Dot patterns that move.</span>
          <span className="block text-ds-on-accent/80">Made in your browser.</span>
        </h1>
        <p className="mt-[16px] max-w-[520px] text-ds-heading text-ds-on-accent">
          Pick the marks, shape the field and set the motion. Dottra draws it live, then exports video, images or code.
        </p>

        <div className="mt-[32px] flex flex-wrap justify-center gap-[8px]">
          <Button variant="primary" size="lg" onClick={go(NEW_PROJECT_URL)}>Start a pattern</Button>
          <Button variant="secondary" size="lg" onClick={go('#how')}>See how it works</Button>
        </div>

        {/* Where mindcloud lists its customers: what a pattern becomes */}
        <div className="w-full mt-[120px] md:mt-auto md:pt-[96px] pb-[40px] flex flex-col md:flex-row items-center justify-between gap-[20px]">
          <p className="text-ds-label text-ds-fg">Exports to</p>
          <ul className="flex flex-wrap items-center justify-center gap-x-[36px] gap-y-[8px]">
            {FORMATS.map((f) => (
              <li key={f} className="text-ds-display font-medium text-ds-fg">{f}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

import { authClient } from '../../auth/client';
import { useStore } from '../../store';
import { cn } from '../design-system/cn';
import { Logo } from '../components/brand/Logo';
import { NEW_PROJECT_URL, PROJECTS_URL } from '../projects/api';
import { ClosingCard } from './ClosingCard';
import { EditorShot } from './EditorShot';
import { Faq } from './Faq';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { ShipAsCode } from './ShipAsCode';
import { Bento } from './Bento';

/**
 * Where the artwork sits in public/landing/editor-*.png, as a share of the 1440×900 shot: the
 * capture found the marks at 188,148 (660×659 px) and adds a third of a cell all round
 */
const CANVAS_AREA = "left-[12.778%] top-[16%] w-[46.389%] h-[74.222%]";

const WIDE = "w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px]";
const FOOT_LINK = "text-ds-label text-ds-fg-muted hover:text-ds-fg-strong transition-colors rounded-ds-control outline-none focus-visible:ring-2 focus-visible:ring-ds-accent";

/**
 * dottra.app, picked from three sites:
 * - the hero from mindcloud.co (an orange sky with a faint live pattern of the page's own looks)
 * - the editor, playing, with a link under it, and How it works as a graph of live nodes, from
 *   pryzm.design's "Try the Studio" and "Wire it up as a graph"
 * - raycast.com's AI bento, acted out with export, share and autosave
 * - "Ship it as code" and the two-column FAQ from pryzm.design
 * - mindcloud.co's brand-colour closing card and its footer
 */
export function LandingPage() {
  const uiTheme = useStore((s) => s.uiTheme);
  const { data: session, isPending } = authClient.useSession();
  const account = session ? "Open patterns" : "Sign in";

  return (
    <div data-theme={uiTheme} className="v2-root min-h-dvh bg-ds-canvas text-ds-fg-strong">
      <main>
        <Hero theme={uiTheme} account={account} accountReady={!isPending} />

        {/* The editor, its canvas playing (Pryzm's "Try the Studio") */}
        <section aria-label="The editor" className={cn(WIDE, "mt-[56px] md:mt-[72px] flex flex-col items-center gap-[16px]")}>
          <div className="w-full">
            <EditorShot theme={uiTheme} area={CANVAS_AREA} />
          </div>
          <a href={NEW_PROJECT_URL} className={FOOT_LINK}>Open the editor →</a>
        </section>

        <HowItWorks theme={uiTheme} />
        <Bento theme={uiTheme} />
        <ShipAsCode theme={uiTheme} />
        <Faq />
        <ClosingCard theme={uiTheme} />
      </main>

      <footer className={cn(WIDE, "mt-[96px] pb-[32px]")}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-[32px] py-[32px] border-t border-ds-hairline">
          <div className="flex flex-col gap-[10px]">
            <Logo className="h-[16px] w-auto self-start" />
            <p className="text-ds-label text-ds-fg-muted">Dot patterns that move.</p>
          </div>
          <div className="flex gap-[56px]">
            <div className="flex flex-col gap-[8px]">
              <p className="text-ds-label font-medium text-ds-fg-strong">Product</p>
              <a href="#how" className={FOOT_LINK}>How it works</a>
              <a href="#export" className={FOOT_LINK}>Export</a>
              <a href="#faq" className={FOOT_LINK}>FAQ</a>
            </div>
            <div className="flex flex-col gap-[8px]">
              <p className="text-ds-label font-medium text-ds-fg-strong">Account</p>
              <a href={PROJECTS_URL} className={cn(FOOT_LINK, isPending && "invisible")}>{account}</a>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-[16px] pt-[20px] border-t border-ds-hairline text-ds-value text-ds-fg-muted">
          <p>© 2026 Dottra</p>
          <p>Runs in your browser</p>
        </div>
      </footer>
    </div>
  );
}

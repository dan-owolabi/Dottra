import { authClient } from '../../auth/client';
import { useStore } from '../../store';
import { cn } from '../design-system/cn';
import { Logo } from '../components/brand/Logo';
import { PROJECTS_URL } from '../projects/api';
import { ClosingCard } from './ClosingCard';
import { Faq } from './Faq';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { ShipAsCode } from './ShipAsCode';
import { Bento } from './Bento';

const WIDE = "w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px]";
const FOOT_LINK = "text-ds-label text-ds-fg-muted hover:text-ds-fg-strong transition-colors rounded-ds-control outline-none focus-visible:ring-2 focus-visible:ring-ds-accent";

/**
 * dottra.app, picked from three sites:
 * - the hero from mindcloud.co (an orange sky with a faint live pattern of the page's own looks)
 * - the editor, demoed by a cursor working its controls (orelin.app's hero), and How it works
 *   as a graph of live nodes, from pryzm.design's "Wire it up as a graph"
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
        {/* The hero carries the editor, demoed, rising out of its sky */}
        <Hero theme={uiTheme} account={account} accountReady={!isPending} />
        <HowItWorks theme={uiTheme} />
        <Bento theme={uiTheme} />
        <ShipAsCode theme={uiTheme} />
        <Faq />
        <ClosingCard />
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

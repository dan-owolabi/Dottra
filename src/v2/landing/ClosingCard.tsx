import { GridBackdrop } from '../components/auth/GridBackdrop';
import { Button } from '../components/ui/primitives/Button';
import { NEW_PROJECT_URL } from '../projects/api';
import { cn } from '../design-system/cn';
import { Lines } from './motion/Lines';
import { Magnetic } from './motion/Magnetic';
import { PRESS } from './styles';
import type { UiTheme } from '../../store/slices/ui';

/** A faint white line on the orange: the card's inner border */
const LINE = "border-[color-mix(in_oklab,var(--ds-on-accent)_28%,transparent)]";

/**
 * The last way in: one brand-colour card (the closing cards of Wiza, n8n and Outerbase on
 * saaspo.com), the line and its button centred over a faint pattern of white marks that plays
 * as the hero's sky does and clears behind the words. Text is white on the orange. The card grows
 * to full size as it rises into view (scrubbed), its heading's lines rise in, and the button is
 * magnetic.
 */
export function ClosingCard({ theme }: { theme: UiTheme }) {
  return (
    <section className="w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <div className="scrub-grow relative overflow-hidden rounded-[28px] bg-ds-accent">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-50 [--ds-fg-subtle:var(--ds-on-accent)] [--ds-fg:var(--ds-on-accent)] [--ds-accent:var(--ds-on-accent)] [mask-image:radial-gradient(ellipse_44%_52%_at_50%_50%,transparent_58%,black_100%)]"
        >
          <GridBackdrop sequence={['ripple', 'flow']} cellSize={20} theme={theme} />
        </div>
        {/* The inner border, 9px in */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-[9px] rounded-[19px] border ${LINE}`} />

        <div className="relative flex flex-col items-center text-center px-[24px] py-[88px] md:py-[128px]">
          <h2 data-reveal="lines" aria-label="There's a pattern in everything. Create yours." className="w-full font-ds-display text-[30px] md:text-[40px] leading-[1.1] tracking-[-1px] font-normal text-ds-on-accent text-balance">
            <Lines text="There's a pattern in everything. Create yours." />
          </h2>
          <p data-reveal="up" className="mt-[8px] max-w-[560px] text-[18px] leading-[26px] text-ds-on-accent/85 text-pretty">
            Explore shapes, experiment with movement and turn your ideas into visuals worth sharing. Your next creation starts with a few simple clicks.
          </p>
          <Magnetic className="mt-[32px]">
            <Button
              size="lg"
              data-reveal="up"
              className={cn(PRESS, "h-[44px] px-[22px] text-ds-heading bg-ds-on-accent hover:bg-ds-on-accent/90 text-ds-popover")}
              onClick={() => { window.location.href = NEW_PROJECT_URL; }}
            >
              Start creating
            </Button>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

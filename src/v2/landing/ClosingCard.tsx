import { Button } from '../components/ui/primitives/Button';
import { NEW_PROJECT_URL } from '../projects/api';
import type { UiTheme } from '../../store/slices/ui';
import { Sky } from './Sky';

/**
 * After mindcloud.co's closing card: a big card in the brand colour (the hero's two oranges,
 * here without the fade into the page) with its own landing look behind a two-tone line and
 * two buttons. White text: the card's middle is the darker blend (checked like the hero).
 */
export function ClosingCard({ theme }: { theme: UiTheme }) {
  const go = (url: string) => () => { window.location.href = url; };

  return (
    <section className="w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <div className="relative overflow-hidden rounded-ds-popover px-[24px] py-[80px] md:py-[104px] flex flex-col items-center text-center">
        <Sky theme={theme} sequence={['tide']} card clear="[mask-image:radial-gradient(ellipse_40%_36%_at_50%_45%,transparent_40%,black_100%)]" />
        <h2 className="relative text-ds-display font-medium">
          <span className="block text-ds-on-accent">Ready to make one?</span>
          <span className="block text-ds-on-accent/80">Start a pattern in seconds.</span>
        </h2>
        <div className="relative mt-[28px] flex flex-wrap justify-center gap-[8px]">
          <Button variant="primary" size="lg" onClick={go(NEW_PROJECT_URL)}>Start a pattern</Button>
          <Button variant="secondary" size="lg" onClick={go('#how')}>See how it works</Button>
        </div>
      </div>
    </section>
  );
}

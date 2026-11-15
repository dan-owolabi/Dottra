import { LogoMarkOutline } from '../components/brand/Logo';
import { Button } from '../components/ui/primitives/Button';
import { NEW_PROJECT_URL } from '../projects/api';
import './landing.css';

/** Faint white lines on the orange: the card's inner border and the art's grid */
const LINE = "border-[color-mix(in_oklab,var(--ds-on-accent)_28%,transparent)]";
const GRID = "bg-[linear-gradient(to_right,color-mix(in_oklab,var(--ds-on-accent)_22%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--ds-on-accent)_22%,transparent)_1px,transparent_1px)] bg-size-[20%_50%]";

/**
 * The last way in, laid out like mindcloud.co's closing card (read from its live page): one
 * solid brand-colour card with a thin inner border, a left-aligned two-tone line over a solid
 * and an outlined button, and line art on the right: a faint grid over its top half and the
 * logo drawn in outline across the bottom. Dottra's mark is its five dots, each breathing in
 * turn (CSS: opacity and scale; still under reduced motion). The art hides on phones.
 */
export function ClosingCard() {
  const go = (url: string) => () => { window.location.href = url; };

  return (
    <section className="w-full max-w-[1120px] mx-auto px-[16px] sm:px-[24px] mt-[120px] md:mt-[160px]">
      <div className="relative overflow-hidden rounded-ds-popover bg-ds-accent shadow-ds-raised grid md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:min-h-[340px]">
        {/* The inner border, 9px in */}
        <div aria-hidden="true" className={`pointer-events-none absolute inset-[9px] rounded-[7px] border ${LINE}`} />

        <div className="relative flex flex-col justify-center gap-[24px] px-[28px] py-[56px] md:pl-[64px] md:pr-[24px]">
          <h2 className="font-ds-display text-ds-display font-normal text-balance">
            <span className="block text-ds-on-accent">Ready to make one?</span>
            <span className="block text-ds-on-accent/75">Start a pattern in seconds.</span>
          </h2>
          <div className="flex flex-wrap gap-[8px]">
            <Button className="bg-ds-on-accent hover:bg-ds-on-accent/90 text-ds-popover" onClick={go(NEW_PROJECT_URL)}>
              Start a pattern
            </Button>
            <Button className={`bg-transparent hover:bg-ds-on-accent/10 border ${LINE} text-ds-on-accent`} onClick={go('#how')}>
              See how it works
            </Button>
          </div>
        </div>

        {/* The line art: the grid's top half, a small square where its lines meet the edge, the mark */}
        <div aria-hidden="true" className={`max-md:hidden relative my-[9px] mr-[9px] border-l ${LINE}`}>
          <div className={`absolute inset-x-0 top-0 h-1/2 border-b ${LINE} ${GRID}`} />
          <span className="absolute -left-[3px] top-1/2 -mt-[3px] w-[6px] h-[6px] bg-ds-on-accent/70" />
          {/* Inside the inner border, sitting on its bottom edge as mindcloud's logo does */}
          <div className="absolute inset-0 overflow-hidden rounded-r-[7px]">
            <LogoMarkOutline className="mark-breathe absolute right-[7%] bottom-[2%] h-[74%] w-auto text-ds-on-accent" />
          </div>
        </div>
      </div>
    </section>
  );
}

import { cn } from '../design-system/cn';
import { GridBackdrop } from '../components/auth/GridBackdrop';
import type { BackdropVariant } from '../components/auth/backdrops';
import type { UiTheme } from '../../store/slices/ui';

/*
 * The hero's sky, rebuilt from mindcloud.co's own layers (read from its live CSS, 9 Nov 2026):
 *
 * 1. A radial gradient, not a linear one: `radial-gradient(201.67% 105.6% at 50% -6.34%, …)`.
 *    The ellipse is twice the box's width and sits just above its top, so the colour bands
 *    curve like a dome. Six stops at mindcloud's positions, in Dottra's orange:
 *    near-black 0% → dark 24.25% → deep 40.62% → the accent 60.21% → a light tint 78.77% → the
 *    page colour 96.71%. Each is the accent mixed with black or with the page colour (oklab),
 *    so light and dark themes each end in their own page colour.
 * 2. A mask on that layer (solid to 72%, 70% at 84%, clear at 100%), so it melts into the page.
 * 3. A light beam: one shape, narrow at the top centre and widening downward, filled with a
 *    vertical gradient at 12% opacity, blurred 56px and added with plus-lighter. Its shape is
 *    our own; the recipe is mindcloud's.
 *
 * Written out in full because Tailwind only sees literal class names.
 */
const RADIAL =
  "bg-[radial-gradient(201.67%_105.6%_at_50%_-6.34%_in_oklab,color-mix(in_oklab,var(--ds-accent)_10%,black)_0%,color-mix(in_oklab,var(--ds-accent)_20%,black)_24.25%,color-mix(in_oklab,var(--ds-accent)_55%,black)_40.62%,var(--ds-accent)_60.21%,color-mix(in_oklab,var(--ds-accent)_55%,var(--ds-canvas))_78.77%,var(--ds-canvas)_96.71%)]";
const MELT = "[mask-image:linear-gradient(black_0%,black_72%,rgb(0_0_0/0.7)_84%,transparent_100%)]";
/** The closing card: the same dome, ending in the accent instead of the page */
const CARD =
  "bg-[radial-gradient(201.67%_105.6%_at_50%_-6.34%_in_oklab,color-mix(in_oklab,var(--ds-accent)_10%,black)_0%,color-mix(in_oklab,var(--ds-accent)_20%,black)_24.25%,color-mix(in_oklab,var(--ds-accent)_55%,black)_40.62%,var(--ds-accent)_60.21%,var(--ds-accent)_100%)]";

/** The beam's colours, top to bottom: clear, light orange, peach, the accent, a pale fade */
const BEAM_STOPS = [
  { offset: 0, cls: "[stop-color:color-mix(in_oklab,var(--ds-accent)_70%,white)]", opacity: 0 },
  { offset: 0.25, cls: "[stop-color:color-mix(in_oklab,var(--ds-accent)_70%,white)]", opacity: 1 },
  { offset: 0.51, cls: "[stop-color:color-mix(in_oklab,var(--ds-accent)_35%,white)]", opacity: 1 },
  { offset: 0.76, cls: "[stop-color:var(--ds-accent)]", opacity: 1 },
  { offset: 1, cls: "[stop-color:color-mix(in_oklab,var(--ds-accent)_15%,white)]", opacity: 0 },
];

/**
 * The sky, its light beam, and a live Dottra pattern drawn faintly in the page colour. The
 * landing page has its own looks (`sequence`, see backdrops.ts), so it doesn't repeat sign-in's.
 * `clear` masks the pattern away behind the text. `card` is the closing card's version.
 */
export function Sky({ theme, sequence, clear, card = false }: {
  theme: UiTheme;
  sequence: BackdropVariant[];
  clear: string;
  card?: boolean;
}) {
  const beamId = card ? 'sky-beam-card' : 'sky-beam';
  return (
    <>
      <div aria-hidden="true" className={cn("absolute inset-x-0 top-0", card ? cn("bottom-0", CARD) : cn("h-[95%]", RADIAL, MELT))} />

      {/* The light beam: blurred and added, as mindcloud's is */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-full flex justify-center mix-blend-plus-lighter blur-[56px]">
        <svg viewBox="0 0 1440 850" preserveAspectRatio="xMidYMin slice" className="w-full max-w-[1440px] h-full">
          <defs>
            <linearGradient id={beamId} x1="720" y1="100" x2="720" y2="740" gradientUnits="userSpaceOnUse">
              {BEAM_STOPS.map((s) => (
                <stop key={s.offset} offset={s.offset} stopOpacity={s.opacity} className={s.cls} />
              ))}
            </linearGradient>
          </defs>
          <path d="M 772 0 C 772 430, 1140 650, 1400 740 L 40 740 C 300 650, 668 430, 668 0 Z" fill={`url(#${beamId})`} fillOpacity={0.12} />
        </svg>
      </div>

      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 opacity-35 [--ds-fg-subtle:var(--ds-canvas)] [--ds-fg:var(--ds-canvas)] [--ds-accent:var(--ds-canvas)]",
          clear,
        )}
      >
        <GridBackdrop sequence={sequence} cellSize={20} theme={theme} />
      </div>
    </>
  );
}

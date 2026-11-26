/**
 * A secondary button sitting on the page (not the sky): the DS secondary fill is #f3f3f3 on a
 * #f6f6f6 page, which shows no container, so it takes the surface colour, a hairline and the
 * segment shadow instead. Passed to Button as className.
 */
export const PAGE_BUTTON = "bg-ds-surface hover:bg-ds-control border border-ds-hairline shadow-ds-segment text-ds-fg-strong";

/**
 * A landing button's press: it gives a little (scale 0.98) over 120ms on the house curve. The
 * scale is its own property, so a Magnetic wrapper's translate never meets it. It replaces the
 * DS button's colour transition, so hover colours change at once (the house rule).
 */
export const PRESS = "transition-[scale] duration-[120ms] ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] motion-reduce:active:scale-100";

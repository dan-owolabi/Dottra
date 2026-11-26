import type { ReactNode } from 'react';
import { cn } from '../../design-system/cn';
import { usePointerEase } from './pointer';

/** At most this far toward the pointer (px), and this share of the pointer's distance from centre */
const REACH = 6;
const PULL = 0.25;

const clamp = (v: number) => Math.max(-REACH, Math.min(REACH, v));

/** The pointer's offset from the button's centre, less the button's own pull, scaled and capped */
const aim = (x: number, y: number, box: DOMRect, a: number, b: number): [number, number] => [
  clamp((x - (box.left - a + box.width / 2)) * PULL),
  clamp((y - (box.top - b + box.height / 2)) * PULL),
];
const paint = (el: HTMLElement, a: number, b: number) => {
  el.style.transform = a || b ? `translate3d(${a}px,${b}px,0)` : '';
};

/**
 * A magnetic button (a GSAP showcase staple): the button drifts up to 6px toward the pointer
 * while it's over it, and eases back when it leaves. Wraps the button, so the button keeps its
 * own press scale. Fine pointers only; still under reduced motion.
 */
export function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = usePointerEase<HTMLSpanElement>(aim, paint);
  return <span ref={ref} className={cn("inline-flex", className)}>{children}</span>;
}

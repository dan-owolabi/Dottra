import { cn } from './SegmentedControl';

interface AvatarProps {
  /** Picks the colour: the same seed always gets the same gradient. Use the user id. */
  seed?: string | null;
  size?: 'sm' | 'lg';
  className?: string;
}

// The ds-avatar-* token pairs (tokens.css), written out whole so Tailwind generates them
const GRADIENTS = [
  'from-ds-avatar-1-from to-ds-avatar-1-to',
  'from-ds-avatar-2-from to-ds-avatar-2-to',
  'from-ds-avatar-3-from to-ds-avatar-3-to',
  'from-ds-avatar-4-from to-ds-avatar-4-to',
  'from-ds-avatar-5-from to-ds-avatar-5-to',
  'from-ds-avatar-6-from to-ds-avatar-6-to',
  'from-ds-avatar-7-from to-ds-avatar-7-to',
  'from-ds-avatar-8-from to-ds-avatar-8-to',
] as const;

/** FNV-1a: a stable, evenly spread pick for any string */
function gradientFor(seed: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  return GRADIENTS[(h >>> 0) % GRADIENTS.length]!;
}

/**
 * A person as a gradient circle, one of eight gradients picked by their id, with an inner
 * shadow (ds-shadow-avatar) so it reads as a lit, raised disc. No photo: the
 * app's COEP header (needed by video export) blocks cross-origin images such as Google
 * profile pictures. Decorative: the surrounding control carries the person's name.
 */
export function Avatar({ seed, size = 'sm', className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "shrink-0 inline-block rounded-full bg-linear-to-b shadow-ds-avatar",
        gradientFor(seed ?? ''),
        size === 'sm' ? "w-[30px] h-[30px]" : "w-[40px] h-[40px]",
        className
      )}
    />
  );
}

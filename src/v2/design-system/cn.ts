import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge doesn't know the ds-* theme tokens. Without this it reads
// `text-ds-ui` as a colour and drops it when merged with `text-ds-fg`.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['ds-caption', 'ds-value', 'ds-ui', 'ds-field', 'ds-title', 'ds-label', 'ds-heading', 'ds-display', 'ds-hero'] }],
      shadow: [{ shadow: ['ds-segment', 'ds-segment-inverse', 'ds-popover', 'ds-raised', 'ds-accent-ring', 'ds-avatar'] }],
      rounded: [{ rounded: ['ds-chip', 'ds-icon', 'ds-segment', 'ds-control', 'ds-card', 'ds-popover'] }],
      // A family, not a weight: kept alongside font-medium / font-normal
      'font-family': [{ font: ['ds-display'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

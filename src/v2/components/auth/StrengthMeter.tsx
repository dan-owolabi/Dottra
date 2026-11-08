import { cn } from '../../design-system/cn';
import { passwordStrength } from './passwordStrength';

// Meter colours from the design system: weak is the danger red, fair the accent, then strong text
const METER_FILL = ['', 'bg-ds-danger', 'bg-ds-accent', 'bg-ds-fg-strong', 'bg-ds-fg-strong'] as const;
const METER_TEXT = ['', 'text-ds-danger', 'text-ds-accent', 'text-ds-fg', 'text-ds-fg'] as const;

/** Four segments filling with strength, and the word for it (sign-up, reset, profile) */
export function StrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  if (!score) return null;
  return (
    <div className="flex items-center gap-[8px] px-[2px]" aria-live="polite">
      <div className="flex-1 grid grid-cols-4 gap-[4px]" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={cn("h-[3px] rounded-full transition-colors", n <= score ? METER_FILL[score] : "bg-ds-control-strong")} />
        ))}
      </div>
      <span className={cn("text-ds-caption w-[40px] text-right", METER_TEXT[score])}>{label}</span>
    </div>
  );
}

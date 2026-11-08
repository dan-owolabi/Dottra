import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../design-system/cn';

/** What the page is doing with the code: checking it, or it was wrong, or it was right */
export type CodeStatus = 'idle' | 'loading' | 'error' | 'success';

// Interactions follow HextaUI's Input OTP (hextaui.com/docs/input-otp, MIT): characters rise
// in and sink out, a pasted or autofilled code cascades in, a wave while checking, a shake
// when wrong, a pop when right. Drawn with the design system's tokens; motion is transform and
// opacity only, through the Web Animations API (no CSS added), and fades only under reduced
// motion.
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const SHAKE_EASE = 'cubic-bezier(0.36, 0.07, 0.19, 0.97)';
/** Gap between characters when a whole code lands at once */
const STAGGER = 45;
const MAX_STAGGER_STEPS = 5;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Ghost { key: number; index: number; char: string }

interface CodeInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Called once when the last box fills */
  onComplete?: (value: string) => void;
  status?: CodeStatus;
  length?: number;
  autoFocus?: boolean;
  'aria-label': string;
}

/**
 * One box per digit. A single real input sits over the boxes, so typing, deleting, pasting
 * and one-time-code autofill (iOS, Android, password managers) all behave natively; the boxes
 * only draw its value. Edits always happen at the end of the code.
 */
export function CodeInput({ value, onChange, onComplete, status = 'idle', length = 6, autoFocus, 'aria-label': label }: CodeInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const chars = useRef<(HTMLSpanElement | null)[]>([]);
  const previous = useRef(value);
  const ghostKey = useRef(0);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [focused, setFocused] = useState(false);
  const locked = status === 'loading' || status === 'success';
  const dropGhost = useCallback((key: number) => setGhosts((all) => all.filter((g) => g.key !== key)), []);

  // New characters rise in (one by one when several land at once); removed ones sink out
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = value;
    if (before === value) return;
    let start = 0;
    while (start < before.length && start < value.length && before[start] === value[start]) start++;

    const reduce = reducedMotion();
    const added = value.length - start;
    for (let i = start; i < value.length; i++) {
      const el = chars.current[i];
      if (!el) continue;
      const delay = added > 1 && !reduce ? Math.min(i - start, MAX_STAGGER_STEPS) * STAGGER : 0;
      el.animate(
        reduce
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [{ opacity: 0, transform: 'translateY(40%) scale(0.8)' }, { opacity: 1, transform: 'none' }],
        { duration: reduce ? 150 : 340, delay, easing: EASE_OUT, fill: 'backwards' },
      );
    }
    if (before.length > start) {
      const removed: Ghost[] = [];
      for (let i = start; i < before.length; i++) {
        if (i < value.length) continue; // replaced in place: the new character's rise covers it
        removed.push({ key: ++ghostKey.current, index: i, char: before[i]! });
      }
      if (removed.length) setGhosts((g) => [...g, ...removed]);
    }
  }, [value]);

  // Status motion: a wave while checking, a pop when right, a shake when wrong
  useEffect(() => {
    const reduce = reducedMotion();
    const running: Animation[] = [];
    const filled = chars.current.slice(0, value.length).filter((el): el is HTMLSpanElement => !!el);
    if (status === 'loading') {
      filled.forEach((el, i) => running.push(el.animate(
        reduce
          ? [{ opacity: 1 }, { opacity: 0.45 }, { opacity: 1 }]
          : [
              { transform: 'translateY(0)', opacity: 1, offset: 0 },
              { transform: 'translateY(-0.18em)', opacity: 0.45, offset: 0.3 },
              { transform: 'translateY(0)', opacity: 1, offset: 0.6 },
              { transform: 'translateY(0)', opacity: 1, offset: 1 },
            ],
        { duration: 1200, delay: reduce ? 0 : i * 90, iterations: Infinity, easing: 'ease-in-out' },
      )));
    }
    if (status === 'success' && !reduce) {
      filled.forEach((el, i) => running.push(el.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: 0.4 }, { transform: 'scale(1)' }],
        { duration: 360, delay: i * 40, easing: EASE_OUT },
      )));
    }
    if (status === 'error' && !reduce && row.current) {
      running.push(row.current.animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-3px)', offset: 0.2 },
          { transform: 'translateX(3px)', offset: 0.4 },
          { transform: 'translateX(-2px)', offset: 0.6 },
          { transform: 'translateX(2px)', offset: 0.8 },
          { transform: 'translateX(0)' },
        ],
        { duration: 320, easing: SHAKE_EASE },
      ));
    }
    return () => running.forEach((a) => a.cancel());
    // Restart only when the status changes; the characters are read when it does
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const change = (raw: string) => {
    if (locked) return;
    const next = raw.replace(/\D/g, '').slice(0, length);
    if (next === value) return;
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  // Keep the caret at the end, so edits always happen there
  const toEnd = () => {
    const el = input.current;
    if (el && document.activeElement === el) el.setSelectionRange(el.value.length, el.value.length);
  };

  const active = Math.min(value.length, length - 1);

  return (
    <div ref={row} className="relative w-full flex gap-[8px]" onPointerUp={toEnd}>
      {Array.from({ length }, (_, i) => {
        const char = value[i];
        const isActive = focused && !locked && i === active && value.length < length;
        return (
          <div
            key={i}
            aria-hidden="true"
            className={cn(
              'relative flex-1 min-w-0 h-[44px] flex items-center justify-center rounded-ds-control bg-ds-control',
              'text-[18px] font-medium tabular-nums text-ds-fg-strong',
              isActive && 'ring-1 ring-ds-accent',
              status === 'error' && 'ring-1 ring-ds-danger',
            )}
          >
            {char && <span ref={(el) => { chars.current[i] = el; }} className="inline-block">{char}</span>}
            {!char && isActive && <Caret />}
            {ghosts.filter((g) => g.index === i).map((g) => <GhostChar key={g.key} ghost={g} onDone={dropGhost} />)}
          </div>
        );
      })}
      {/* The real field: transparent, over the boxes. 16px text so iOS doesn't zoom on focus. */}
      <input
        ref={input}
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
        onFocus={() => { setFocused(true); requestAnimationFrame(toEnd); }}
        onBlur={() => setFocused(false)}
        onSelect={toEnd}
        readOnly={locked}
        autoFocus={autoFocus}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern={`\\d{${length}}`}
        maxLength={length}
        aria-invalid={status === 'error' || undefined}
        aria-busy={status === 'loading' || undefined}
        className="absolute inset-0 w-full h-full p-0 border-0 bg-transparent text-transparent caret-transparent text-[16px] outline-none selection:bg-transparent cursor-text"
      />
    </div>
  );
}

/** A blinking bar in the box the next digit goes into */
function Caret() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const animation = ref.current?.animate(
      [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0, offset: 1 }],
      { duration: 1000, iterations: Infinity },
    );
    return () => animation?.cancel();
  }, []);
  return <span ref={ref} className="w-px h-[18px] bg-ds-fg-strong" />;
}

/** A deleted character, sinking out of its box */
function GhostChar({ ghost, onDone }: { ghost: Ghost; onDone: (key: number) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const reduce = reducedMotion();
    const animation = ref.current?.animate(
      reduce
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(35%) scale(0.8)' }],
      { duration: reduce ? 100 : 180, easing: EASE_OUT, fill: 'both' },
    );
    if (!animation) return;
    animation.onfinish = () => onDone(ghost.key);
    return () => animation.cancel();
  }, [ghost.key, onDone]);
  return <span ref={ref} className="absolute inset-0 flex items-center justify-center">{ghost.char}</span>;
}

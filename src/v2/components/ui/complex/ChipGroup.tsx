import { useEffect, useRef, useState } from 'react';
import { cn } from '../../../design-system/cn';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

interface ChipGroupProps<T extends string> {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  'aria-label'?: string;
}

/**
 * Single-select filter chips in a horizontally scrolling row, with a thin
 * scroll indicator when they overflow. Chips use the segment type and radius;
 * the selected chip is filled with the text colour (dark grey; inverts in dark theme).
 */
export function ChipGroup<T extends string>({ options, value, onChange, className, 'aria-label': ariaLabel }: ChipGroupProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Thumb size follows the visible fraction; position moves with transform only
    const update = () => {
      const ratio = el.clientWidth / el.scrollWidth;
      setOverflowing(ratio < 1);
      const thumb = thumbRef.current;
      if (!thumb) return;
      const travel = el.scrollWidth - el.clientWidth;
      thumb.style.width = `${ratio * 100}%`;
      thumb.style.transform = `translateX(${travel > 0 ? (el.scrollLeft / travel) * ((1 - ratio) / ratio) * 100 : 0}%)`;
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [options.length]);

  return (
    <div className={cn("flex flex-col gap-[8px] w-full min-w-0", className)}>
      <div
        ref={scrollRef}
        role="radiogroup"
        aria-label={ariaLabel}
        className="flex gap-[4px] overflow-x-auto p-px [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {options.map((option) => {
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onChange(option.value)}
              className={cn(
                "shrink-0 px-[10px] py-[7px] rounded-ds-segment text-ds-ui font-medium whitespace-nowrap transition-[color,background-color,box-shadow]",
                isActive
                  ? "bg-ds-fg text-ds-surface"
                  : "bg-ds-control text-ds-fg-muted hover:text-ds-fg"
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <div className={cn("h-[2px] rounded-full bg-ds-control overflow-hidden", !overflowing && "invisible")} aria-hidden="true">
        <div ref={thumbRef} className="h-full rounded-full bg-ds-fg-subtle" />
      </div>
    </div>
  );
}

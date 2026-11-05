import { type InputHTMLAttributes, useState, useEffect, useRef } from 'react';
import { cn } from './SegmentedControl';

export interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: number | string;
  onChange: (value: number) => void;
  suffix?: string;
  className?: string;
  theme?: 'light' | 'dark';
  /** false: apply only on Enter or blur, for values that are costly to apply per keystroke */
  live?: boolean;
}

export function NumberInput({ value, onChange, suffix, className, theme = 'light', min, max, step, live = true, ...props }: NumberInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState<string>(value.toString());

  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  const lo = Number(min ?? -Infinity), hi = Number(max ?? Infinity);
  // On commit the box shows what was actually applied, not an out-of-range number the parent rejected
  const clamp = (v: number) => {
    const stepped = step ? Math.round(v / Number(step)) * Number(step) : v;
    return Math.max(lo, Math.min(hi, stepped));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    const parsed = parseFloat(e.target.value);
    // Live updates only for in-range values: clamping mid-typing would rewrite the box
    // under the cursor (typing "15" into Rows would turn the "1" into "2")
    if (live && !isNaN(parsed) && parsed >= lo && parsed <= hi) {
      onChange(parsed);
    }
  };

  const commitValue = () => {
    let parsed = parseFloat(inputValue);
    if (isNaN(parsed)) {
      setInputValue(value.toString()); // Revert if empty/invalid
      return;
    }
    parsed = clamp(parsed);
    onChange(parsed);
    setInputValue(parsed.toString());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commitValue();
      inputRef.current?.blur();
    }
  };

  return (
    <div className={cn("flex items-center justify-between overflow-clip px-[8px] py-[6px] rounded-ds-control", theme === 'dark' ? "bg-ds-popover-control" : "bg-ds-control", className)}>
      <input
        ref={inputRef}
        type="number"
        className={cn("bg-transparent font-medium text-ds-value w-full outline-none focus:ring-0 p-0 m-0 border-none appearance-none", theme === 'dark' ? "text-ds-popover-fg" : "text-ds-fg")}
        value={inputValue}
        onChange={handleInputChange}
        onBlur={commitValue}
        onKeyDown={handleKeyDown}
        min={min}
        max={max}
        step={step}
        {...props}
      />
      {suffix && (
        <span className={cn("font-medium text-ds-value ml-1 shrink-0 select-none", theme === 'dark' ? "text-ds-fg-subtle" : "text-ds-fg-muted")}>
          {suffix}
        </span>
      )}
    </div>
  );
}

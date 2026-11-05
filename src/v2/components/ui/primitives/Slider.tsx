import { type InputHTMLAttributes, useRef, useState, useEffect } from 'react';
import { cn } from './SegmentedControl';

export interface SliderInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'min' | 'max'> {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
  className?: string;
  /**
   * Collapsed to just the value at rest, so it takes only the value's width;
   * `open` widens it to `className`'s width and brings the track out. The
   * parent decides when it is open (see CanvasToolbar), since that depends on
   * the controls around it.
   */
  reveal?: boolean;
  /** With `reveal`: the track is out and the field is at its full width */
  open?: boolean;
}

export function SliderInput({ value, min, max, step = 1, onChange, suffix, className, reveal = false, open = false, ...props }: SliderInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Local state for the input text, allowing intermediate empty or invalid states while typing
  const [inputValue, setInputValue] = useState<string>(value.toString());

  // Sync with external value changes (e.g. from the range slider)
  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  // Typed values land on the same steps as dragging (e.g. whole numbers for Detail or Quantize)
  const decimals = Math.max(...[step, min].map((n) => (String(n).split('.')[1] ?? '').length));
  const snap = (v: number) => {
    const clamped = Math.max(min, Math.min(max, v));
    return Number((Math.round((clamped - min) / step) * step + min).toFixed(decimals));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    const parsed = parseFloat(e.target.value);
    // Update the slider as you type, but only with in-range values: clamping mid-typing
    // would rewrite the box under the cursor. Commit clamps and snaps.
    if (!isNaN(parsed) && parsed >= min && parsed <= max) {
      onChange(parsed);
    }
  };

  const commitValue = () => {
    let parsed = parseFloat(inputValue);
    if (isNaN(parsed)) {
      setInputValue(value.toString()); // Revert if empty/invalid
      return;
    }
    parsed = snap(parsed);
    onChange(parsed);
    setInputValue(parsed.toString());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commitValue();
      inputRef.current?.blur();
    }
  };
  
  // Calculate percentage for thumb position
  const percentage = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  // The "Door" - grows and shrinks based on value
  const door = (
    <div 
      className="bg-ds-control-strong h-full rounded-ds-control flex items-center justify-end px-[7px] pointer-events-none absolute left-0 top-0"
      style={{ width: `calc(14px + (100% - 14px) * ${percentage / 100})` }}
    >
      {/* Thumb line (Handle) */}
      <div className="w-[1.5px] h-[10.5px] bg-ds-fg-subtle rounded-full" />
    </div>
  );

  // Invisible range input: the drag surface
  const range = (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      aria-label={props['aria-label']}
      className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10"
    />
  );

  const numberInput = (
    <>
      <input
        ref={inputRef}
        type="number"
        min={min}
        max={max}
        step={step}
        className="bg-transparent text-ds-fg font-normal text-ds-value w-[24px] text-right outline-none focus:ring-0 p-0 m-0 border-none appearance-none pointer-events-auto"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={commitValue}
        onKeyDown={handleKeyDown}
        {...props}
      />
      {suffix && (
        <span className="text-ds-fg-muted font-normal text-ds-value shrink-0 select-none ml-[1px]">
          {suffix}
        </span>
      )}
    </>
  );

  if (reveal) {
    // The width switches in one step (CLAUDE.md: never animate width); the
    // Toolbar around it plays the change with transforms, from what is
    // marked data-flip here: the track scales out of the value, and the value
    // slides from the middle to the end.
    return (
      <div data-open={open} className={cn("relative flex items-center rounded-ds-control h-(--ds-control-h)", className, !open && "w-auto")}>
        <div
          aria-hidden
          data-flip="scale"
          className={cn(
            "absolute inset-0 bg-ds-control rounded-ds-control pointer-events-none transition-opacity duration-200 ease-(--dropdown-ease) motion-reduce:transition-none",
            open ? "opacity-100" : "opacity-0"
          )}
        >
          {door}
        </div>
        {range}
        <div data-flip className={cn("relative z-20 ml-auto flex items-center justify-end pointer-events-none", open ? "pl-[10px] pr-[24px]" : "px-[10px]")}>
          {numberInput}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("group/slider relative flex items-center rounded-ds-control h-(--ds-control-h) w-full bg-ds-control", className)}>
      {door}
      {range}

      {/* Value Display / Number Input */}
      <div className="absolute right-0 top-0 bottom-0 flex items-center justify-end pr-[24px] pl-[10px] z-20 pointer-events-none">
        {numberInput}
      </div>
    </div>
  );
}

import { type InputHTMLAttributes, useState, useEffect, useRef } from 'react';
import { cn } from './SegmentedControl';

export interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: number | string;
  onChange: (value: number) => void;
  suffix?: string;
  className?: string;
  theme?: 'light' | 'dark';
}

export function NumberInput({ value, onChange, suffix, className, theme = 'light', ...props }: NumberInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState<string>(value.toString());

  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    const parsed = parseFloat(e.target.value);
    if (!isNaN(parsed)) {
      onChange(parsed);
    }
  };

  const commitValue = () => {
    let parsed = parseFloat(inputValue);
    if (isNaN(parsed)) {
      setInputValue(value.toString()); // Revert if empty/invalid
      return;
    }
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

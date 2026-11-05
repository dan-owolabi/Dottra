import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './SegmentedControl';

interface SelectProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: { label: ReactNode; value: T }[];
  className?: string;
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  className,
}: SelectProps<T>) {
  const selectedOption = options.find((o) => o.value === value) || options[0];

  return (
    <div className={cn("relative bg-ds-control flex items-center justify-between overflow-clip pl-[8px] pr-[8px] py-[5px] rounded-ds-control shrink-0", className)}>
      <select
        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((option) => (
          <option key={String(option.value)} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-[6px] pointer-events-none">
        <span className="font-normal text-ds-fg-muted text-ds-field whitespace-nowrap">
          {selectedOption?.label}
        </span>
      </div>
      <ChevronDown className="w-3 h-3 text-ds-fg-muted pointer-events-none ml-2" />
    </div>
  );
}

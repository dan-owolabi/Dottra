import type { ReactNode } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from './SegmentedControl';
import { usePopover } from '../hooks/usePopover';

export interface ListDropdownOption {
  label: string;
  value: string;
  icon: ReactNode;
}

interface ListDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: ListDropdownOption[];
  className?: string;
  origin?: 'top-right' | 'bottom-right';
  'aria-label'?: string;
}

export function ListDropdown({
  value,
  onChange,
  options,
  className,
  origin = 'top-right',
  'aria-label': ariaLabel
}: ListDropdownProps) {
  const { open, ref, toggle, close, stateClass } = usePopover();

  const selectedOption = options.find(o => o.value === value) || options[0];

  const handleSelect = (val: string) => {
    onChange(val);
    close();
  };

  return (
    <div ref={ref} className={cn("relative shrink-0", className)}>
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="w-full h-(--ds-control-h) bg-ds-control flex items-center justify-between p-[4px] pr-[8px] rounded-ds-control cursor-pointer"
      >
        <div className="flex items-center gap-[8px] pointer-events-none">
          <div className="bg-ds-control-strong rounded-ds-icon flex items-center justify-center w-[22px] h-[22px] text-ds-fg-muted">
            {selectedOption?.icon}
          </div>
          <span className="font-normal text-ds-fg text-ds-field whitespace-nowrap">
            {selectedOption?.label}
          </span>
        </div>
        <ChevronsUpDown className="w-[12px] h-[12px] text-ds-fg-muted pointer-events-none" />
      </button>

      {/* Dropdown Menu — hover moves the highlight; the selected item is marked by text + check */}
      <div
        role="listbox"
        inert={!open}
        className={cn(
          "t-dropdown absolute right-0 w-[180px] bg-ds-popover shadow-ds-popover rounded-ds-popover z-50 p-[8px] flex flex-col gap-[4px] max-h-[260px] overflow-y-auto",
          origin === 'top-right' ? "top-[calc(100%+4px)]" : "bottom-[calc(100%+4px)]",
          stateClass
        )}
        data-origin={origin}
      >
        {options.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => handleSelect(option.value)}
              className={cn(
                "flex items-center gap-[12px] w-full px-[8px] py-[8px] transition-colors rounded-ds-control hover:bg-ds-popover-active hover:text-ds-popover-fg",
                isSelected ? "text-ds-popover-fg" : "text-ds-popover-fg-muted"
              )}
            >
              <div className="flex items-center justify-center">
                {option.icon}
              </div>
              <span className="font-normal text-ds-ui whitespace-nowrap flex-1 text-left">
                {option.label}
              </span>
              {isSelected && <Check className="w-[12px] h-[12px] shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

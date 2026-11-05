import type { ReactNode } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import { cn } from '../primitives/SegmentedControl';
import { usePopover } from '../hooks/usePopover';
import type { MarkType } from '../../../../core/marks';
import {
  IconMarkDot,
  IconMarkEclipse,
  IconMarkPixel,
  IconMarkDash,
  IconMarkLongDash,
  IconMarkBar,
  IconMarkTaper,
  IconMarkTri,
  IconMarkHex,
  IconMarkDia,
  IconMarkCorner,
  IconMarkCross,
  IconMarkStem
} from '../../icons/mark-icons';

interface Option {
  label: string;
  value: MarkType;
  icon: ReactNode;
}

export const MARK_OPTIONS: Option[] = [
  { label: 'Dot', value: 'dot', icon: <IconMarkDot className="w-[14px] h-[14px]" /> },
  { label: 'Eclipse', value: 'ellipse', icon: <IconMarkEclipse className="w-[14px] h-[14px]" /> },
  { label: 'Pixel', value: 'pixel', icon: <IconMarkPixel className="w-[14px] h-[14px]" /> },
  { label: 'Dash', value: 'dash', icon: <IconMarkDash className="w-[14px] h-[14px]" /> },
  { label: 'L-Dash', value: 'long-dash', icon: <IconMarkLongDash className="w-[14px] h-[14px]" /> },
  { label: 'Bar', value: 'bar', icon: <IconMarkBar className="w-[14px] h-[14px]" /> },
  { label: 'Taper', value: 'tapered-bar', icon: <IconMarkTaper className="w-[14px] h-[14px]" /> },
  { label: 'Tri', value: 'triangle', icon: <IconMarkTri className="w-[14px] h-[14px]" /> },
  { label: 'Hex', value: 'hexagon', icon: <IconMarkHex className="w-[14px] h-[14px]" /> },
  { label: 'Dia', value: 'diamond', icon: <IconMarkDia className="w-[14px] h-[14px]" /> },
  { label: 'Corner', value: 'corner-pair', icon: <IconMarkCorner className="w-[14px] h-[14px]" /> },
  { label: 'Cross', value: 'cross', icon: <IconMarkCross className="w-[14px] h-[14px]" /> },
  { label: 'Stem', value: 'stem', icon: <IconMarkStem className="w-[14px] h-[14px]" /> },
];

interface MarkTypeDropdownProps {
  value: MarkType;
  onChange: (value: MarkType) => void;
  className?: string;
}

export function MarkTypeDropdown({ value, onChange, className }: MarkTypeDropdownProps) {
  const { open, ref, toggle, close, stateClass } = usePopover();

  const selectedOption = MARK_OPTIONS.find(o => o.value === value) || MARK_OPTIONS[0];

  const handleSelect = (val: MarkType) => {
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
        aria-label={`Mark type: ${selectedOption?.label}`}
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

      {/* Mark grid — selected tile is filled; hover shows a lighter fill on the others */}
      <div 
        role="listbox"
        inert={!open}
        className={cn(
          "t-dropdown absolute top-[calc(100%+4px)] right-0 w-[248px] bg-ds-popover shadow-ds-popover rounded-ds-popover z-50 p-[12px] grid grid-cols-4 gap-[8px]",
          stateClass
        )}
        data-origin="top-right"
      >
        {MARK_OPTIONS.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => handleSelect(option.value)}
              className={cn(
                "flex flex-col gap-[6px] items-center justify-center w-[50px] py-[8px] shrink-0 transition-colors rounded-ds-control",
                isSelected 
                  ? "bg-ds-popover-active text-ds-popover-fg" 
                  : "text-ds-popover-fg-muted hover:bg-ds-popover-active/60 hover:text-ds-popover-fg"
              )}
            >
              <div className="h-[14px] flex items-center justify-center">
                {option.icon}
              </div>
              <span className="font-normal text-ds-caption whitespace-nowrap">
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

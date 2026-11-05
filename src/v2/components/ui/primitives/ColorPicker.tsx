import { cn } from './SegmentedControl';
import { usePopover } from '../hooks/usePopover';
import { AnchoredPopover } from '../complex/AnchoredPopover';
import { SolidColorEditor } from '../complex/ColorEditor';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  className?: string;
  /** What the colour is for, e.g. "Background"; read as "Background colour: F6F6F6" */
  label?: string;
}

/** Swatch + hex field control; opens the colour picker popover */
export function ColorPicker({ color, onChange, className, label }: ColorPickerProps) {
  const popover = usePopover<HTMLButtonElement>();
  const displayHex = color.replace('#', '').toUpperCase();

  return (
    <>
      <button
        ref={popover.ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-label={label ? `${label} colour: ${displayHex}` : `Choose colour, currently ${displayHex}`}
        onClick={popover.toggle}
        className={cn("bg-ds-control flex items-center overflow-clip p-[4px] relative rounded-ds-control cursor-pointer text-left", className)}
      >
        <div className="flex gap-[10px] items-center relative shrink-0 w-full">
          <div className="relative rounded-ds-icon shrink-0 w-[22px] h-[22px] shadow-sm" style={{ backgroundColor: color }} />
          <span className="font-normal text-ds-fg-muted text-ds-ui uppercase truncate">{displayHex}</span>
        </div>
      </button>
      <AnchoredPopover aria-label="Colour" anchorRef={popover.ref} panelRef={popover.panelRef} open={popover.open} stateClass={popover.stateClass}>
        <SolidColorEditor value={color} onChange={onChange} />
      </AnchoredPopover>
    </>
  );
}

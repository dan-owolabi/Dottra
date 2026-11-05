import { Check, ChevronsUpDown } from 'lucide-react';
import { useStore } from '../../../../store';
import { cn } from '../primitives/SegmentedControl';
import { usePopover } from '../hooks/usePopover';
import { Field } from '../layout/Field';
import { IconOrigin } from '../../icons';

const ActiveOriginShape = ({ x, y }: { x: number; y: number }) => {
  if (x === 0.5 && y === 0.5) {
    return <div className="absolute w-[16px] h-[16px] bg-ds-accent rounded-ds-chip left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />;
  }

  let rotate = 0;
  if (x === 0.5 && y === 0) rotate = 45;
  else if (x === 1 && y === 0) rotate = 90;
  else if (x === 1 && y === 0.5) rotate = 135;
  else if (x === 1 && y === 1) rotate = 180;
  else if (x === 0.5 && y === 1) rotate = 225;
  else if (x === 0 && y === 1) rotate = 270;
  else if (x === 0 && y === 0.5) rotate = 315;

  return (
    <svg 
      width="16" 
      height="16" 
      viewBox="0 0 13 13" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className="absolute left-1/2 top-1/2"
      style={{ transform: `translate(-50%, -50%) rotate(${rotate}deg)` }}
    >
      <path d="M8.75736 0H3C1.34315 0 0 1.34315 0 3V8.75736C0 11.4301 3.23143 12.7686 5.12132 10.8787L10.8787 5.12132C12.7686 3.23142 11.4301 0 8.75736 0Z" fill="var(--ds-accent)"/>
    </svg>
  );
};

export function OriginPicker() {
  const { open, ref: dropdownRef, toggle: toggleDropdown, close: closeDropdown, stateClass } = usePopover();

  const origin = useStore((s) => s.origin);
  const setOrigin = useStore((s) => s.setOrigin);
  // Custom: the next click on the canvas sets the origin (CanvasPanel handles the click)
  const picking = useStore((s) => s.setOriginMode);
  const setPicking = useStore((s) => s.setSetOriginMode);
  const pickPoint = (x: number, y: number) => { setOrigin({ x, y }); setPicking(false); };
  const points = [
    { x: 0, y: 0, label: 'Top Left' },
    { x: 0.5, y: 0, label: 'Top Center' },
    { x: 1, y: 0, label: 'Top Right' },
    { x: 0, y: 0.5, label: 'Center Left' },
    { x: 0.5, y: 0.5, label: 'Center' },
    { x: 1, y: 0.5, label: 'Center Right' },
    { x: 0, y: 1, label: 'Bottom Left' },
    { x: 0.5, y: 1, label: 'Bottom Center' },
    { x: 1, y: 1, label: 'Bottom Right' },
  ];
  const matchedPoint = points.find(p => p.x === origin.x && p.y === origin.y);
  const isCustom = !matchedPoint;
  const currentPoint = picking
    ? { x: origin.x, y: origin.y, label: 'Click canvas' }
    : matchedPoint ?? { x: origin.x, y: origin.y, label: 'Custom' };

  return (
    <Field label="Origin" icon={<IconOrigin className="w-[14px] h-[14px]" />}>
      <div className="flex gap-[4px] items-start w-full">
        <div className="bg-ds-control h-[64px] rounded-ds-control shrink-0 w-[85px] relative">
          <div className="absolute top-[10px] left-[9px] flex flex-col justify-between w-[67px] h-[45px]">
            {[0, 0.5, 1].map((y) => (
              <div key={y} className="flex items-center justify-between w-full h-[5px]">
                {[0, 0.5, 1].map((x) => {
                  const isActive = origin.x === x && origin.y === y;
                  return (
                    <div key={`${x}-${y}`} className="relative w-[5px] h-[5px]">
                      <button
                        type="button"
                        aria-label={`Origin ${points.find(p => p.x === x && p.y === y)?.label}`}
                        data-tooltip={points.find(p => p.x === x && p.y === y)?.label}
                        aria-pressed={isActive}
                        onClick={() => pickPoint(x, y)}
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[20px] h-[20px] flex items-center justify-center z-10"
                      >
                        {isActive ? (
                          <ActiveOriginShape x={x} y={y} />
                        ) : (
                          <div className="w-[5px] h-[5px] rounded-full bg-ds-border-strong hover:bg-ds-fg-subtle transition-colors" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        
        <div
          ref={dropdownRef}
          className="flex-1 relative"
        >
          <button
            type="button"
            onClick={toggleDropdown}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={`Origin: ${currentPoint.label}`}
            className="w-full h-(--ds-control-h) bg-ds-control flex items-center justify-between px-[9px] rounded-ds-control cursor-pointer"
          >
            <span className="font-normal text-ds-fg text-ds-field whitespace-nowrap pointer-events-none">
              {currentPoint.label}
            </span>
            <ChevronsUpDown className="w-[12px] h-[12px] text-ds-fg-muted pointer-events-none" />
          </button>

          <div
            data-origin="top-right"
            role="listbox"
            inert={!open}
            className={cn(
              "t-dropdown absolute top-[calc(100%+4px)] right-0 w-[180px] bg-ds-popover shadow-ds-popover rounded-ds-popover z-50 p-[8px] flex flex-col gap-[4px] max-h-[260px] overflow-y-auto",
              stateClass
            )}
          >
            {[...points, { x: -1, y: -1, label: 'Custom' }].map((p, i) => {
              const isActive = p.label === 'Custom' ? (isCustom || picking) : (!picking && !isCustom && p.x === origin.x && p.y === origin.y);
              return (
                <button
                  key={i}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => {
                    if (p.label === 'Custom') setPicking(true);
                    else pickPoint(p.x, p.y);
                    closeDropdown();
                  }}
                  className={cn(
                    "flex items-center gap-[12px] w-full px-[8px] py-[8px] transition-colors rounded-ds-control hover:bg-ds-popover-active hover:text-ds-popover-fg",
                    isActive ? "text-ds-popover-fg" : "text-ds-popover-fg-muted"
                  )}
                >
                  <span className="font-normal text-ds-ui whitespace-nowrap flex-1 text-left">
                    {p.label}
                  </span>
                  {isActive && <Check className="w-[12px] h-[12px] shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Field>
  );
}

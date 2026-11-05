import { useId, useState } from 'react';
import { ArrowLeftRight, Minus, Plus } from 'lucide-react';
import type { ColorMappingMode } from '../../../../store/slices/color';
import { cn } from '../../../design-system/cn';
import { usePopover } from '../hooks/usePopover';
import { AnchoredPopover } from './AnchoredPopover';
import { SolidColorEditor } from './ColorEditor';

const MAX_STEPS = 8;

interface MarkColorPickerProps {
  mode: ColorMappingMode;
  onMode: (mode: ColorMappingMode) => void;
  solid: string;
  onSolid: (hex: string) => void;
  /** Field value 0 → 1. The renderer only reads the two ends. */
  gradient: [string, string];
  onGradient: (from: string, to: string) => void;
  palette: string[];
  onPalette: (colors: string[]) => void;
  className?: string;
}

const paletteCss = (colors: string[]) =>
  `linear-gradient(to right, ${colors.map((c, i) => `${c} ${(i / colors.length) * 100}% ${((i + 1) / colors.length) * 100}%`).join(', ')})`;

function IconSolid() {
  return <svg viewBox="0 0 14 14" className="w-[14px] h-[14px]" aria-hidden="true"><rect x="2" y="2" width="10" height="10" rx="2.5" fill="currentColor" /></svg>;
}
function IconGradient() {
  const id = useId();
  return (
    <svg viewBox="0 0 14 14" className="w-[14px] h-[14px]" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor="currentColor" stopOpacity="0.15" /><stop offset="1" stopColor="currentColor" /></linearGradient></defs>
      <rect x="2" y="2" width="10" height="10" rx="2.5" fill={`url(#${id})`} stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
function IconPalette() {
  return (
    <svg viewBox="0 0 14 14" className="w-[14px] h-[14px]" aria-hidden="true" fill="currentColor">
      <rect x="2" y="2" width="2.6" height="10" rx="1" opacity="0.4" /><rect x="5.7" y="2" width="2.6" height="10" rx="1" opacity="0.7" /><rect x="9.4" y="2" width="2.6" height="10" rx="1" />
    </svg>
  );
}

const TYPES: { mode: ColorMappingMode; label: string; icon: () => React.ReactNode }[] = [
  { mode: 'solid', label: 'Solid', icon: IconSolid },
  { mode: 'field-gradient', label: 'Gradient', icon: IconGradient },
  { mode: 'palette-steps', label: 'Palette', icon: IconPalette },
];

/** One selectable colour row (gradient stop / palette step) */
function ColorRow({ label, color, selected, onSelect, onRemove }: { label: string; color: string; selected: boolean; onSelect: () => void; onRemove?: () => void }) {
  return (
    <div className={cn("flex items-center rounded-ds-control", selected && "bg-ds-popover-active")}>
      <button type="button" aria-pressed={selected} onClick={onSelect} className="flex flex-1 min-w-0 items-center gap-[8px] px-[6px] py-[5px] text-left">
        <span className="w-[32px] text-ds-value text-ds-popover-fg-muted">{label}</span>
        <span className="w-[18px] h-[18px] rounded-ds-chip shrink-0" style={{ background: color }} />
        <span className="text-ds-value text-ds-popover-fg uppercase">{color.replace('#', '')}</span>
      </button>
      {onRemove && (
        <button type="button" aria-label={`Remove ${label}`} data-tooltip="Remove" onClick={onRemove} className="w-[26px] h-[26px] mr-[2px] flex items-center justify-center rounded-ds-chip text-ds-popover-fg-muted hover:text-ds-popover-fg hover:bg-ds-popover-control">
          <Minus className="w-[12px] h-[12px]" strokeWidth={1.5} />
        </button>
      )}
    </div>
  );
}

const ICON_BUTTON = "w-[26px] h-[26px] flex items-center justify-center rounded-ds-chip text-ds-popover-fg-muted hover:text-ds-popover-fg hover:bg-ds-popover-active transition-colors";

/** Mark colour: Solid / Gradient / Palette, edited in one popover */
export function MarkColorPicker({ mode, onMode, solid, onSolid, gradient, onGradient, palette, onPalette, className }: MarkColorPickerProps) {
  const popover = usePopover<HTMLButtonElement>();
  const [stop, setStop] = useState<0 | 1>(0);
  const [step, setStep] = useState(0);
  const selectedStep = Math.min(step, palette.length - 1);

  const preview = mode === 'solid' ? solid : mode === 'field-gradient' ? `linear-gradient(to right, ${gradient[0]}, ${gradient[1]})` : paletteCss(palette);
  const label = mode === 'solid' ? solid.replace('#', '').toUpperCase() : mode === 'field-gradient' ? 'Gradient' : 'Palette';

  const setStopColor = (hex: string) => (stop === 0 ? onGradient(hex, gradient[1]) : onGradient(gradient[0], hex));

  return (
    <>
      <button
        ref={popover.ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        aria-label={`Mark colour: ${label}`}
        onClick={popover.toggle}
        className={cn("bg-ds-control flex items-center overflow-clip p-[4px] rounded-ds-control cursor-pointer text-left", className)}
      >
        <div className="flex gap-[10px] items-center w-full">
          <div className="rounded-ds-icon shrink-0 w-[22px] h-[22px] shadow-sm" style={{ background: preview }} />
          <span className={cn("font-normal text-ds-fg-muted text-ds-ui truncate", mode === 'solid' && "uppercase")}>{label}</span>
        </div>
      </button>

      <AnchoredPopover aria-label="Mark colour" anchorRef={popover.ref} panelRef={popover.panelRef} open={popover.open} stateClass={popover.stateClass}>
        {/* Type row */}
        <div className="flex gap-[4px]" role="radiogroup" aria-label="Colour type">
          {TYPES.map(({ mode: m, label: l, icon: Icon }) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              aria-label={l}
              title={l}
              onClick={() => onMode(m)}
              className={cn(
                "w-[32px] h-[32px] flex items-center justify-center rounded-ds-control transition-[color,background-color,box-shadow]",
                mode === m ? "bg-ds-popover-active text-ds-popover-fg shadow-ds-accent-ring" : "text-ds-popover-fg-muted hover:text-ds-popover-fg"
              )}
            >
              <Icon />
            </button>
          ))}
        </div>
        <div className="h-px bg-ds-popover-active -mx-[10px]" />

        {mode === 'solid' && <SolidColorEditor value={solid} onChange={onSolid} />}

        {mode === 'field-gradient' && (
          <>
            <div className="flex items-center gap-[6px]">
              <div className="relative flex-1 h-[24px] rounded-ds-control" style={{ background: preview }}>
                {([0, 1] as const).map((i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={i === 0 ? 'Start colour' : 'End colour'}
                    aria-pressed={stop === i}
                    onClick={() => setStop(i)}
                    className={cn(
                      "absolute top-1/2 -translate-y-1/2 w-[16px] h-[16px] rounded-ds-chip border-2",
                      i === 0 ? "left-[4px]" : "right-[4px]",
                      stop === i ? "border-ds-accent" : "border-white"
                    )}
                    style={{ background: gradient[i] }}
                  />
                ))}
              </div>
              <button type="button" aria-label="Swap colours" data-tooltip="Swap colours" onClick={() => onGradient(gradient[1], gradient[0])} className={ICON_BUTTON}>
                <ArrowLeftRight className="w-[14px] h-[14px]" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex flex-col gap-[2px]">
              <ColorRow label="0%" color={gradient[0]} selected={stop === 0} onSelect={() => setStop(0)} />
              <ColorRow label="100%" color={gradient[1]} selected={stop === 1} onSelect={() => setStop(1)} />
            </div>
            <SolidColorEditor value={gradient[stop]} onChange={setStopColor} />
          </>
        )}

        {mode === 'palette-steps' && (
          <>
            <div className="h-[24px] rounded-ds-control" style={{ background: preview }} />
            <div className="flex items-center justify-between">
              <span className="text-ds-ui text-ds-popover-fg">Steps</span>
              <button
                type="button"
                aria-label="Add step"
                data-tooltip="Add step"
                disabled={palette.length >= MAX_STEPS}
                onClick={() => { onPalette([...palette, palette[palette.length - 1] ?? '#ffffff']); setStep(palette.length); }}
                className={cn(ICON_BUTTON, "disabled:opacity-40 disabled:pointer-events-none")}
              >
                <Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex flex-col gap-[2px]">
              {palette.map((c, i) => (
                <ColorRow
                  key={i}
                  label={String(i + 1)}
                  color={c}
                  selected={selectedStep === i}
                  onSelect={() => setStep(i)}
                  onRemove={palette.length > 1 ? () => { onPalette(palette.filter((_, j) => j !== i)); setStep(Math.max(0, i - 1)); } : undefined}
                />
              ))}
            </div>
            <SolidColorEditor value={palette[selectedStep]!} onChange={(hex) => onPalette(palette.map((c, i) => (i === selectedStep ? hex : c)))} />
          </>
        )}
      </AnchoredPopover>
    </>
  );
}

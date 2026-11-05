import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Pipette } from 'lucide-react';
import { cn } from '../../../design-system/cn';
import { hexToHsv, hsvToHex, normalizeHex, type Hsv } from './colorMath';

// Building blocks of the colour picker popover (inverse surface).

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Pointer drag over an element, reporting 0–1 coordinates */
function useDrag(onMove: (x: number, y: number) => void) {
  const update = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onMove(clamp01((e.clientX - r.left) / r.width), clamp01((e.clientY - r.top) / r.height));
  };
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); update(e); },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e); },
  };
}

/** Saturation (x) / brightness (y) square for the current hue */
function ColorArea({ hsv, onChange }: { hsv: Hsv; onChange: (hsv: Hsv) => void }) {
  const drag = useDrag((x, y) => onChange({ ...hsv, s: x, v: 1 - y }));
  return (
    <div
      {...drag}
      role="slider"
      aria-label="Saturation and brightness"
      aria-valuetext={`${Math.round(hsv.s * 100)}% saturation, ${Math.round(hsv.v * 100)}% brightness`}
      tabIndex={0}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.1 : 0.01;
        if (e.key === 'ArrowRight') onChange({ ...hsv, s: clamp01(hsv.s + step) });
        else if (e.key === 'ArrowLeft') onChange({ ...hsv, s: clamp01(hsv.s - step) });
        else if (e.key === 'ArrowUp') onChange({ ...hsv, v: clamp01(hsv.v + step) });
        else if (e.key === 'ArrowDown') onChange({ ...hsv, v: clamp01(hsv.v - step) });
        else return;
        e.preventDefault();
      }}
      className="relative w-full aspect-square rounded-ds-control overflow-hidden cursor-crosshair touch-none outline-none focus-visible:ring-1 focus-visible:ring-ds-accent"
      style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))` }}
    >
      {/* Positioned with transform only: the layer spans the area, so % is of the area */}
      <div className="absolute inset-0 pointer-events-none" style={{ transform: `translate(${hsv.s * 100}%, ${(1 - hsv.v) * 100}%)` }}>
        <div className="absolute top-0 left-0 w-[14px] h-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-ds-popover" style={{ background: hsvToHex(hsv) }} />
      </div>
    </div>
  );
}

function HueSlider({ hue, onChange }: { hue: number; onChange: (h: number) => void }) {
  const drag = useDrag((x) => onChange(Math.min(359.9, x * 360)));
  return (
    <div
      {...drag}
      role="slider"
      aria-label="Hue"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hue)}
      tabIndex={0}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(359.9, hue + step));
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(0, hue - step));
        else return;
        e.preventDefault();
      }}
      className="relative flex-1 h-[12px] rounded-full cursor-pointer touch-none outline-none focus-visible:ring-1 focus-visible:ring-ds-accent"
      style={{ background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }}
    >
      <div className="absolute inset-0 pointer-events-none" style={{ transform: `translateX(${(hue / 360) * 100}%)` }}>
        <div className="absolute top-1/2 left-0 w-[14px] h-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-ds-popover" style={{ background: `hsl(${hue} 100% 50%)` }} />
      </div>
    </div>
  );
}

/** Hex text field; commits on Enter or blur, reverts if invalid */
export function HexInput({ value, onCommit, className }: { value: string; onCommit: (hex: string) => void; className?: string }) {
  const [text, setText] = useState(value.replace('#', '').toUpperCase());
  useEffect(() => setText(value.replace('#', '').toUpperCase()), [value]);
  const commit = () => {
    const hex = normalizeHex(text);
    if (hex) onCommit(hex);
    else setText(value.replace('#', '').toUpperCase());
  };
  return (
    <input
      aria-label="Hex colour"
      value={text}
      maxLength={7}
      spellCheck={false}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') { commit(); (e.target as HTMLInputElement).blur(); } }}
      className={cn("h-(--ds-control-h) min-w-0 rounded-ds-control bg-ds-popover-control px-[8px] text-ds-value text-ds-popover-fg uppercase outline-none focus-visible:ring-1 focus-visible:ring-ds-accent", className)}
    />
  );
}

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
const EyeDropperApi = (typeof window !== 'undefined' ? (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper : undefined);

/** Saturation/brightness square, hue slider (+ eyedropper where supported) and hex field */
export function SolidColorEditor({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  // Keep HSV locally so hue survives greys and black while dragging
  const [hsv, setHsv] = useState(() => hexToHsv(value));
  const emitted = useRef(value.toLowerCase());

  useEffect(() => {
    if (value.toLowerCase() !== emitted.current) {
      emitted.current = value.toLowerCase();
      setHsv(hexToHsv(value));
    }
  }, [value]);

  const emitHsv = (next: Hsv) => {
    setHsv(next);
    const hex = hsvToHex(next);
    emitted.current = hex;
    onChange(hex);
  };
  const emitHex = (hex: string) => {
    emitted.current = hex;
    setHsv(hexToHsv(hex));
    onChange(hex);
  };

  return (
    <div className="flex flex-col gap-[10px]">
      <ColorArea hsv={hsv} onChange={emitHsv} />
      <div className="flex items-center gap-[10px]">
        {EyeDropperApi && (
          <button
            type="button"
            aria-label="Pick a colour from the screen"
            data-tooltip="Pick from screen"
            onClick={async () => {
              try {
                const { sRGBHex } = await new EyeDropperApi().open();
                const hex = normalizeHex(sRGBHex);
                if (hex) emitHex(hex);
              } catch { /* dismissed */ }
            }}
            className="shrink-0 w-[24px] h-[24px] flex items-center justify-center rounded-ds-chip text-ds-popover-fg-muted hover:text-ds-popover-fg hover:bg-ds-popover-active transition-colors"
          >
            <Pipette className="w-[14px] h-[14px]" strokeWidth={1.5} />
          </button>
        )}
        <HueSlider hue={hsv.h} onChange={(h) => emitHsv({ ...hsv, h })} />
      </div>
      <HexInput className="w-full" value={value} onCommit={emitHex} />
    </div>
  );
}

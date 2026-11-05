import { useRef, useState } from 'react';
import { Maximize, Minus, Moon, Pause, Play, Plus, RotateCcw, Sun } from 'lucide-react';
import { useStore } from '../../store';
import type { CanvasViewportControls } from '../../components/canvas/CanvasPanel';
import { Toolbar } from './ui/complex/Toolbar';
import { IconButton } from './ui/primitives/IconButton';
import { SliderInput } from './ui/primitives/Slider';
import { Divider } from './ui/primitives/Divider';

const ICON = "w-[14px] h-[14px]";
const ZOOM_STEP = 1.25;
const SLIDER_W = 112; // the zoom field's open width (w-[112px] below)
const EDGE = 16;      // keep the bar this far inside the canvas, as it sits 16px from the bottom

/** Floating bar at the bottom of the v2 canvas, built from the sidebar's own controls. */
export function CanvasToolbar({ vp }: { vp: CanvasViewportControls }) {
  const rendererMode = useStore((s) => s.rendererMode);
  const uiTheme = useStore((s) => s.uiTheme);
  const setUiTheme = useStore((s) => s.setUiTheme);
  const isDark = uiTheme === 'dark';
  const isPlaying = useStore((s) => s.isPlaying);
  const setIsPlaying = useStore((s) => s.setIsPlaying);

  return (
    <Toolbar aria-label="Canvas">
      {/* Playback leads the bar; same grey control as Motion's Play in the sidebar */}
      <IconButton
        variant="secondary"
        className="text-ds-fg-muted"
        aria-label={isPlaying ? 'Pause' : 'Play'}
        icon={isPlaying
          ? <Pause className={ICON} strokeWidth={1.5} fill="currentColor" />
          : <Play className={ICON} strokeWidth={1.5} fill="currentColor" />}
        onClick={() => setIsPlaying(!isPlaying)}
      />

      <Divider orientation="vertical" className="h-[20px] mx-[2px]" />

      <ZoomGroup vp={vp} />

      <Divider orientation="vertical" className="h-[20px] mx-[2px]" />

      <IconButton variant="ghost" aria-label="Fit to screen" icon={<Maximize className={ICON} strokeWidth={1.5} />} onClick={vp.fit} />
      <IconButton variant="ghost" aria-label="Reset zoom" icon={<RotateCcw className={ICON} strokeWidth={1.5} />} onClick={vp.reset} />

      <Divider orientation="vertical" className="h-[20px] mx-[2px]" />

      {/* CLAUDE.md needs a renderer indicator. Standard is the default, so only Performance is labelled */}
      {rendererMode === 'performance' && (
        <span className="px-[4px] text-ds-ui text-ds-fg-muted whitespace-nowrap">
          <span className="sr-only">Renderer: </span>
          Performance
        </span>
      )}
      <IconButton
        variant="ghost"
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        icon={isDark ? <Sun className={ICON} strokeWidth={1.5} /> : <Moon className={ICON} strokeWidth={1.5} />}
        onClick={() => setUiTheme(isDark ? 'light' : 'dark')}
      />
    </Toolbar>
  );
}

/**
 * − value +. The value is collapsed to its own width at rest and opens to a
 * 112px slider while it is hovered, typed in, keyboard-focused or dragged.
 *
 * Opening widens the bar, which moves − and + outwards. So once open it stays
 * open while the pointer is anywhere on − value + (the wrapper covers the gaps
 * between them too): moving across to + or − never closes it and makes the
 * button jump from under the pointer. It closes on leaving all three, and not
 * mid-drag. Hovering − or + on their own does not open it.
 */
function ZoomGroup({ vp }: { vp: CanvasViewportControls }) {
  const [open, setOpen] = useState(false);
  const state = useRef({ inside: false, dragging: false, focused: false });
  const group = useRef<HTMLDivElement>(null);

  // Opening widens the bar by the slider. On a narrow canvas (about 1024px windows) that
  // pushes it past the canvas edge, so stay closed there: the value is still typeable.
  const openIfRoom = () => {
    const bar = group.current?.closest<HTMLElement>('[role=toolbar]');
    const field = group.current?.querySelector<HTMLElement>('[data-zoom-field]');
    const canvas = bar?.parentElement?.offsetParent as HTMLElement | null | undefined;
    if (bar && field && canvas && bar.offsetWidth + SLIDER_W - field.offsetWidth > canvas.clientWidth - EDGE * 2) return;
    setOpen(true);
  };

  const settle = () => {
    const z = state.current;
    if (!z.inside && !z.dragging && !z.focused) setOpen(false);
  };

  return (
    <div
      ref={group}
      data-flip-skip
      className="flex items-center gap-[4px]"
      onPointerEnter={() => { state.current.inside = true; }}
      onPointerLeave={() => { state.current.inside = false; settle(); }}
      onFocus={(e) => {
        // Keyboard focus, or the number input (typing a zoom): open
        if (e.target.matches(':focus-visible') && e.target.closest('[data-zoom-field]')) {
          state.current.focused = true;
          openIfRoom();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          state.current.focused = false;
          settle();
        }
      }}
    >
      <IconButton data-flip variant="ghost" aria-label="Zoom out" icon={<Minus className={ICON} strokeWidth={1.5} />} onClick={() => vp.zoomTo(vp.scale / ZOOM_STEP)} />
      <div
        data-flip-skip
        data-zoom-field
        onPointerEnter={openIfRoom}
        onPointerDown={() => {
          state.current.dragging = true;
          openIfRoom();
          window.addEventListener('pointerup', () => { state.current.dragging = false; settle(); }, { once: true });
        }}
      >
        <SliderInput
          reveal
          open={open}
          className="w-[112px]"
          aria-label="Zoom"
          value={Math.round(vp.scale * 100)}
          min={10}
          max={1000}
          suffix="%"
          onChange={(v) => vp.zoomTo(v / 100)}
        />
      </div>
      <IconButton data-flip variant="ghost" aria-label="Zoom in" icon={<Plus className={ICON} strokeWidth={1.5} />} onClick={() => vp.zoomTo(vp.scale * ZOOM_STEP)} />
    </div>
  );
}

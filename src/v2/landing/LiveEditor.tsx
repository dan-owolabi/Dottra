import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Copy, PanelLeft, Plus, RotateCw, Share } from 'lucide-react';
import { useStore } from '../../store';
import type { UiTheme } from '../../store/slices/ui';
import { Logo } from '../components/brand/Logo';
import { Sidebar } from '../components/Sidebar';
import { IconChevronRight, IconExportButton, IconFolder, IconShare } from '../components/icons';
import { Button } from '../components/ui/primitives/Button';
import { Divider } from '../components/ui/primitives/Divider';
import { applyTemplate, findTemplate } from '../templates/apply';
import { LivePattern } from './LivePattern';
import { DEMO_DESIGN, OPENING_AMPLITUDE, OPENING_COLOURS, OPENING_QUANTIZE, OPENING_SIZES, ramp, startEditorDemo, STAGE_H, STAGE_W } from './editorDemo';
import './landing.css';

const ICON = "w-[14px] h-[14px]";
/** A toolbar button in the window's title bar */
const TOOL = "w-[15px] h-[15px]";
/** A group of toolbar buttons, as macOS Tahoe draws them: a glass capsule */
const CAPSULE = "flex items-center gap-[14px] h-[30px] px-[11px] rounded-full bg-white/8 shadow-[inset_0_0.5px_0_rgb(255_255_255/0.14)]";
/** The traffic lights: their own colours, not the brand's */
const LIGHT = "w-[12px] h-[12px] rounded-full shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.25)]";

/** The demo's grid, in cells a side: marks big enough to read at the hero's size */
const SIDE = 40;
/** The pattern's name in the top bar, as in the editor */
const NAME = 'Ripple study';

/**
 * The design the demo opens on, which is also its last look (LOOKS in editorDemo.ts), so the loop
 * never jumps: hexagons in stepped contours on lilac, periwinkle to deep purple (Noise → Turb,
 * quantized, inverted), pulsing. It also sets what the other looks pick up without the cursor
 * touching it: each mark's fixed shape (long lines, a long thin ellipse), thickness that follows
 * the field for the marks drawn as lines, the Turb and Flow noise, and one duration and delay
 * that suit every motion. Its colours are its own, the same in both themes.
 */
async function load(theme: UiTheme) {
  const t = findTemplate(DEMO_DESIGN);
  if (t) await applyTemplate(t, theme);
  const { setRows, setCols, activateAll } = useStore.getState();
  setRows(SIDE);
  setCols(SIDE);
  activateAll();
  const s = useStore.getState();
  const shapes = s.geometryByType;
  useStore.setState({
    markType: 'hexagon',
    markOptions: { length: 0.7, thickness: 2.5, cap: 'round' },
    geometryByType: {
      ...shapes,
      dash: { ...shapes.dash, length: 1.5 },
      'long-dash': { ...shapes['long-dash'], length: 1.5 },
      cross: { ...shapes.cross, length: 1 },
      ellipse: { ...shapes.ellipse, width: 2, height: 0.4 },
    },
    dashLengthMode: 'fixed',
    dashThicknessMode: 'field',
    dashThicknessConfig: { ...s.dashThicknessConfig, minVal: 1, maxVal: 5, curve: 'linear' },
    rotation: 0,
    sizeMode: 'field',
    sizeConfig: { ...s.sizeConfig, minSize: OPENING_SIZES[0] / 100, maxSize: OPENING_SIZES[1] / 100, sizeCurve: 'ease' },
    fieldType: 'turbulence-noise',
    origin: { x: 0.5, y: 0.5 },
    modifiers: { ...s.modifiers, invert: true, quantize: OPENING_QUANTIZE },
    noiseConfig: { ...s.noiseConfig, strength: 0.9, scale: 0.05, swirl: 0.8, complexity: 1, seed: 0 },
    flowNoiseConfig: { ...s.flowNoiseConfig, scale: 2.5, octaves: 2, seed: 11 },
    animationType: 'pulse',
    duration: 4,
    delayStep: 0.5,
    easing: 'ease-in-out',
    amplitude: OPENING_AMPLITUDE,
    jitter: 0,
    backgroundColor: OPENING_COLOURS.background,
    mappingMode: 'palette-steps',
    paletteStops: ramp(OPENING_COLOURS.marks),
  });
}

/** The store's design, drawn live: every control change the cursor makes redraws it, a click's
 *  change dissolving in rather than cutting */
export function StoreCanvas({ className, density, fit = 'contain' }: { className?: string; density?: number; fit?: 'contain' | 'cover' }) {
  const state = useStore((s) => s);
  return <LivePattern state={state} fit={fit} playing={state.isPlaying} density={density} dissolve className={className} />;
}

/**
 * The editor's top bar as it looks (TopBar.tsx): where you are, then Share and Export. Anything
 * passed in sits on the bar, for a popover dropped from it.
 */
export function EditorTopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="relative shrink-0 flex items-center gap-[10px] bg-ds-surface rounded-ds-card pl-[19px] pr-[15px] h-[48px]">
      <Logo className="h-[15px] w-auto" />
      <Divider orientation="vertical" className="h-[16px] mx-[4px]" />
      <span className="flex items-center gap-[6px] px-[8px] h-(--ds-control-h) text-ds-field text-ds-fg-muted">
        <IconFolder className={ICON} />
        Patterns
      </span>
      <Divider orientation="vertical" className="h-[16px] mx-[4px]" />
      <span className="px-[8px] text-ds-field text-ds-fg">{NAME}</span>
      <div className="ml-auto flex items-center gap-[6px] w-[calc(var(--ds-sidebar-w)-34px)]">
        <Button icon={<IconShare className={ICON} />}>Share</Button>
        <Button variant="accent" className="flex-1 min-w-0 justify-between px-[9px]">
          <span className="flex items-center gap-[6px]">
            <IconExportButton className={ICON} />
            Export
          </span>
          <IconChevronRight className={ICON} />
        </Button>
      </div>
      {children}
    </header>
  );
}

/**
 * The editor in the hero, after orelin.app's: the real sidebar controls on the store, the canvas
 * drawing the store's design, and a cursor working the controls while the camera eases in on them
 * (editorDemo.ts). Laid out at the editor's 1440 × 900 and scaled to the frame. It plays like a
 * video and, like one, can't be used: the editor is inert, so nothing in it takes a click, a key
 * or focus (the hero's buttons lead to the real editor). Phones get the canvas alone (the sidebar
 * would be too small to read).
 *
 * The landing page doesn't run the editor, so the store is free to hold this demo's design;
 * nothing saves it.
 */
export function LiveEditor({ theme }: { theme: UiTheme }) {
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  // The design, loaded once the way the editor loads a template; a theme change leaves it alone,
  // since its colours are its own
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    void load(theme);
  }, [theme]);

  // Before paint, so the stage never shows at its full 1440px
  useLayoutEffect(() => {
    if (!viewport.current || !stage.current || !cursor.current || !ring.current) return;
    const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return startEditorDemo({ viewport: viewport.current, stage: stage.current, cursor: cursor.current, ring: ring.current }, motion);
  }, []);

  return (
    <div className="overflow-hidden rounded-[20px] bg-[#232323] shadow-ds-raised ring-1 ring-white/10">
      {/* Safari's toolbar on macOS Tahoe, in dark mode whatever the page's theme: the traffic
          lights, then the sidebar and back and forward buttons, the address in its field in the
          middle, and share, new tab and tabs on the right, the buttons in glass capsules. Phones
          keep the lights and the address. */}
      <div aria-hidden="true" className="relative flex items-center gap-[14px] h-[48px] px-[14px] text-white/75">
        <span className="flex gap-[8px]">
          <span className={`${LIGHT} bg-[#FF5F57]`} />
          <span className={`${LIGHT} bg-[#FEBC2E]`} />
          <span className={`${LIGHT} bg-[#28C840]`} />
        </span>
        <span className={`${CAPSULE} max-sm:hidden`}><PanelLeft className={TOOL} strokeWidth={1.75} /></span>
        <span className={`${CAPSULE} max-sm:hidden gap-[10px]`}>
          <ChevronLeft className={TOOL} strokeWidth={1.75} />
          <ChevronRight className={`${TOOL} text-white/30`} strokeWidth={1.75} />
        </span>
        <span className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center w-[46%] max-sm:w-[52%] h-[30px] rounded-full bg-white/10 shadow-[inset_0_0.5px_0_rgb(255_255_255/0.14)] text-[13px] text-white/85">
          dottra.app
          <RotateCw className="absolute right-[11px] w-[12px] h-[12px] text-white/50 max-sm:hidden" strokeWidth={2} />
        </span>
        <span className={`${CAPSULE} max-sm:hidden ml-auto`}>
          <Share className={TOOL} strokeWidth={1.75} />
          <Plus className={TOOL} strokeWidth={1.75} />
          <Copy className={TOOL} strokeWidth={1.75} />
        </span>
      </div>
      <div
        ref={viewport}
        role="img"
        aria-label="The Dottra editor: a cursor changes the marks, the field and the motion, and the pattern follows"
        className="max-md:hidden relative overflow-hidden aspect-[16/10] bg-ds-canvas"
      >
        <div
          ref={stage}
          inert
          style={{ width: STAGE_W, height: STAGE_H }}
          className="absolute left-0 top-0 origin-top-left flex flex-col gap-[8px] p-[8px] bg-ds-canvas"
        >
          <EditorTopBar />

          <div className="flex-1 min-h-0 flex gap-[8px]">
            {/* The artwork fills the workspace up to the sidebar, as wide as it goes (Danny, 18 Nov
                2026: it was a 716px square with dark either side), the pattern covering it. Drawn
                at 1.3× its laid-out size, which is how large the camera's close-ups show it. */}
            <div className="relative flex-1 min-w-0">
              <StoreCanvas density={1.3} fit="cover" className="absolute inset-0" />
            </div>
            <Sidebar />
          </div>

          {/* The demo's pointer and its click ring, on the stage so the camera carries them */}
          <div ref={ring} aria-hidden="true" className="pointer-events-none absolute left-0 top-0">
            <div className="absolute -left-[16px] -top-[16px] w-[32px] h-[32px] rounded-full border-2 border-ds-accent opacity-0" />
          </div>
          <div ref={cursor} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-300">
            <div className="origin-top-left transition-transform duration-100 ease-out">
              <svg width="26" height="26" viewBox="0 0 24 24" className="-ml-[4px] -mt-[3px] drop-shadow-[0_2px_3px_rgb(0_0_0/0.35)]">
                <path d="M4 3 L4 19.5 L8.4 15.4 L11.3 21.8 L14.2 20.5 L11.4 14.2 L17.4 14.2 Z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Phones: the canvas alone, wide and short, the pattern filling it (Danny, 18 Nov 2026) */}
      <div className="md:hidden relative aspect-[4/3] overflow-hidden bg-ds-canvas">
        <StoreCanvas fit="cover" className="absolute inset-[10px]" />
      </div>
    </div>
  );
}

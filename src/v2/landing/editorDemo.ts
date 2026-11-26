/**
 * The hero editor's demo, after orelin.app's hero video and the Screen Studio recordings it
 * comes from: a cursor works the editor's real controls while a camera eases in on them and back
 * out to the pattern. The cursor clicks the real buttons (`el.click()`) and drags the real sliders
 * (their range inputs), so the store, the sidebar and the canvas all update as they do in the
 * editor. Colours are the one shortcut: their pickers open in a popover outside the editor, so a
 * click on a swatch sets the colour through the store's setter, as picking one would.
 *
 * - The editor is laid out at STAGE_W × STAGE_H and scaled to fit its frame (transform only).
 * - The camera is a zoom and a centre on that stage, each moved by a critically damped spring, so
 *   it eases in and out like Screen Studio's; zoomed, it follows the cursor. Its zoom eases in log
 *   space, so zooming in and out feel the same speed.
 * - One rAF loop drives the camera, the cursor and the current step; it stops when nothing moves.
 * - It plays on a loop like a video, and like a video it can't be used: the stage is inert
 *   (LiveEditor.tsx), so only the script works the controls, and the sidebar doesn't take the
 *   wheel, so the page scrolls over it. Offscreen, or in a hidden tab, it waits.
 */

import { useStore } from '../../store';
import { lerpColor } from '../../core/color';

export const STAGE_W = 1440;
export const STAGE_H = 900;

/** The template the demo's design starts from (LiveEditor.tsx sets the rest): it resets
 *  everything the demo doesn't touch, and sizes marks by the field, as the script needs (the
 *  Field section only shows in that mode) */
export const DEMO_DESIGN = 'backdrop-clouds';

/** A look's colours: the background, and the marks' colours along the field (Color → Palette) */
interface Colours { background: string; marks: readonly string[] }

/** Palette steps a look's mark colours are spread over: enough that the colour follows the field
 *  smoothly, without hard bands */
const STEPS = 16;
export const ramp = (keys: readonly string[]) => Array.from({ length: STEPS }, (_, i) => {
  const t = (i / (STEPS - 1)) * (keys.length - 1);
  const k = Math.min(keys.length - 2, Math.floor(t));
  return lerpColor(keys[k]!, keys[k + 1]!, t - k);
});

/**
 * The demo's colours, the ones in the references Danny sent (the demoday deck site, Kit's
 * milestone cards, the tutu and Mivi brand boards), paired the way those pair them: a tint under
 * its own deeper shade, or a vivid ground under its tint and white. Marks run along a gradient
 * between them, following the field; the ground is one solid colour. Grounds are light or vivid
 * (white, not cream), bar one: the black of the lime-to-blue gradient Danny sent, where it's the
 * gradient's far end and the gaps between the tiles, never the main colour.
 */
export const PALETTE = {
  // Kit: orange, light blue with navy, lilac with deep purple
  orange: '#FF6A2B',
  ice: '#BFE3FF', sky: '#5AB0FF', navy: '#0B2A6B',
  lilac: '#D8C7FF', plum: '#482659',
  // tutu: magenta with lavender, green with violet and a lavender white
  magenta: '#F03AA5', lavender: '#D9D0FF',
  grass: '#01C253', violet: '#7264FF', mist: '#E8E9FF',
  // demoday: lime with dark green, and its periwinkle
  lime: '#C8F169', green: '#1E9E5A', pine: '#1E4D14', periwinkle: '#9B7BFF',
  white: '#FFFFFF',
  // The gradient Danny sent, at full strength: a near-white lime highlight, lime-yellow, mint,
  // aqua, sky blue and deep blue, down to black
  glint: '#F7FFB8', citron: '#E6FF45', mint: '#7FF5B0', aqua: '#3FD2F2', azure: '#2F8CF0', cobalt: '#1F4E8C', ink: '#070A0A',
} as const;
const C = PALETTE;

/** What one pass turns the pattern into; controls by their labels, slider values as shown */
interface Look {
  mark: string;
  /** Min and Max size, % */
  sizes: readonly [number, number];
  /** Rotation, degrees (0 unless given). Skipped on the Flow field, which turns each mark itself */
  rotation?: number;
  /** For marks drawn as lines: how thick they get where the field is strongest, px (Thickness,
   *  mapped to the field, its maximum) */
  thickness?: number;
  /** Quantize steps (0, smooth, unless given) */
  quantize?: number;
  /** The field: category, then mode */
  field: readonly [string, string];
  /** Where a Distance field starts from, an Origin preset (Center unless given) */
  origin?: string;
  /** The Flow field's Scale */
  flowScale?: number;
  colours: Colours;
  motion: string;
  /** The motion's Amplitude, 0 to 1 (AMPLITUDE unless given): low for marks that nearly fill
   *  their cells, which a full swing would swell into one flat band */
  amplitude?: number;
}

/** How far a motion swings the marks, unless a look says otherwise */
const AMPLITUDE = 0.8;

/**
 * The looks, in order. Few are plain halftones now: most are line art, where the field sets how
 * thick each line is rather than how big each mark is (hatching, a lattice, an engraving), or
 * marks turned by the Flow field (brush strokes, leaves). The cursor sets what's listed here;
 * each mark's fixed shape (line length, the ellipse's width and height) is set once, with the
 * opening design (LiveEditor.tsx). No Glow motion: it fades the marks to almost nothing
 * mid-cycle. The last look is the design the demo opens on, so the loop never jumps.
 */
const LOOKS: readonly Look[] = [
  // Danny's gradient on big tiles, lit from the top: a hot lime core, then mint, aqua and blue,
  // with black only along the bottom edge. The tiles shrink away from the light, and barely
  // breathe, so they stay tiles.
  { mark: 'Pixel', sizes: [60, 92], field: ['Distance', 'Hollow'], origin: 'Top Center', colours: { background: C.ink, marks: [C.ink, C.cobalt, C.azure, C.aqua, C.mint, C.citron, C.glint] }, motion: 'Ripple', amplitude: 0.2 },
  // Diagonal hatching that thickens into a navy sphere on light blue
  { mark: 'L-Dash', sizes: [100, 100], rotation: 45, thickness: 9, field: ['Distance', 'Hollow'], colours: { background: C.ice, marks: [C.sky, C.navy] }, motion: 'Spiral' },
  // Brush strokes along a flow on white, orange to magenta
  { mark: 'Dash', sizes: [90, 110], thickness: 5, field: ['Noise', 'Flow'], flowScale: 1.2, colours: { background: C.white, marks: [C.orange, C.magenta] }, motion: 'Sweep' },
  // A lattice on magenta, its lines swelling to a white middle
  { mark: 'Cross', sizes: [100, 100], thickness: 9, field: ['Distance', 'Full'], colours: { background: C.magenta, marks: [C.lavender, C.white] }, motion: 'Pulse' },
  // An engraving on lime: ruled lines, heavier where the noise is, green to dark green
  { mark: 'L-Dash', sizes: [100, 100], thickness: 5, field: ['Noise', 'Turb'], colours: { background: C.lime, marks: [C.green, C.pine] }, motion: 'Wave' },
  // Leaves turning along a tighter flow on green, violet to white
  { mark: 'Eclipse', sizes: [40, 110], field: ['Noise', 'Flow'], flowScale: 2.5, colours: { background: C.grass, marks: [C.violet, C.mist, C.white] }, motion: 'Spiral' },
  // Hexagons in stepped contours on lilac, periwinkle to deep purple
  { mark: 'Hex', sizes: [8, 104], quantize: 5, field: ['Noise', 'Turb'], colours: { background: C.lilac, marks: [C.periwinkle, C.plum] }, motion: 'Pulse' },
];

/** The marks the script picks, by their labels in the Type menu */
export const DEMO_MARKS = LOOKS.map((l) => l.mark);
/** The colours the demo opens on: the last look's */
const OPENING = LOOKS[LOOKS.length - 1]!;
export const OPENING_COLOURS = OPENING.colours;
/** Its sizes (Min and Max, %), its Quantize steps and its motion's amplitude */
export const OPENING_SIZES = OPENING.sizes;
export const OPENING_QUANTIZE = OPENING.quantize ?? 0;
export const OPENING_AMPLITUDE = OPENING.amplitude ?? AMPLITUDE;

/** How far in the camera goes for a control, on the stage's fitted size: close enough to read
 *  the controls, wide enough to keep most of the pattern in view as it changes */
const CLOSE = 1.45;
/** Spring rates (rad/s): settles in about 4.7 / rate seconds */
const PAN_RATE = 7.5;
const ZOOM_RATE = 8;
/** Longest frame step, so a stalled tab doesn't fling the springs */
const MAX_DT = 1 / 30;

/** Thrown into a running pass when it should stop: interrupted (restart it later) or ended */
const INTERRUPT = new Error('interrupt');
const END = new Error('end');

interface Parts {
  /** The frame's visible area: the stage is scaled and moved inside it */
  viewport: HTMLElement;
  /** The editor at STAGE_W × STAGE_H, transform-origin 0 0 */
  stage: HTMLElement;
  /** The pointer; its first child scales on press */
  cursor: HTMLElement;
  /** The click ring; its first child plays the `demo-ring` animation */
  ring: HTMLElement;
}

interface Box { x: number; y: number; w: number; h: number }

const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Where an element sits on the stage, in stage pixels, from layout (offsets and scroll), so the
 * frame's scale, the camera and the hero's scroll tilt don't change it.
 */
function boxOf(el: HTMLElement, stage: HTMLElement): Box {
  let x = 0;
  let y = 0;
  for (let n: HTMLElement | null = el; n && n !== stage; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft + (n === el ? 0 : n.clientLeft);
    y += n.offsetTop + (n === el ? 0 : n.clientTop);
  }
  for (let p = el.parentElement; p && p !== stage; p = p.parentElement) {
    x -= p.scrollLeft;
    y -= p.scrollTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/** The demo's moves, for the script below */
interface Demo {
  /** A control on the stage; a missing one restarts the pass */
  find: (selector: string, within?: ParentNode) => HTMLElement;
  /** A sidebar section by its title (Marks, Field, Color, Motion) */
  section: (title: string) => HTMLElement;
  /** A button inside `within` by its text */
  button: (within: ParentNode, text: string) => HTMLElement;
  wait: (ms: number) => Promise<void>;
  /** Camera: in on the cursor, or back out to the whole editor */
  closeUp: () => void;
  wide: () => void;
  /** Glides the cursor to an element (its centre, or `at` across its width) */
  moveTo: (el: HTMLElement, at?: number) => Promise<void>;
  /** Glides the cursor to a stage point (resting places on the canvas) */
  moveToPoint: (x: number, y: number) => Promise<void>;
  /** Presses and releases where the cursor is, doing `act` as it lets go */
  tap: (act: () => void) => Promise<void>;
  /** Taps, clicking the element */
  click: (el: HTMLElement) => Promise<void>;
  /** Drags a slider's thumb to a value, updating the control as it goes */
  drag: (input: HTMLInputElement, to: number, ms?: number) => Promise<void>;
  /** Scrolls the sidebar so `el` sits `offset` px under its top (or to the top) */
  scrollSidebar: (el: HTMLElement | null, offset?: number) => Promise<void>;
}

/** A spot on the canvas, right of centre, where the cursor rests between passes */
const REST = { x: 760, y: 600 };
/** How long each finished look holds, zoomed out, before the next */
const HOLD_MS = 1400;

/** Opens a dropdown (Mark type, Motion type) and picks an option by its label */
async function pick(d: Demo, trigger: HTMLElement, label: string) {
  await d.moveTo(trigger, 0.35);
  await d.click(trigger);
  await d.wait(160);
  const menu = trigger.parentElement?.querySelector<HTMLElement>('[role="listbox"]');
  if (!menu) throw INTERRUPT;
  const option = d.button(menu, label);
  await d.moveTo(option);
  await d.click(option);
}

/** Clicks a segmented option unless it's already the chosen one */
async function choose(d: Demo, option: HTMLElement) {
  await d.moveTo(option);
  if (option.getAttribute('aria-checked') !== 'true') await d.click(option);
}

/** Drags a slider, by its label, to a value, unless it's there already; the sidebar scrolls
 *  first when the slider sits low in it */
async function slide(d: Demo, label: string, to: number, within?: ParentNode) {
  const slider = d.find(`input[type="range"][aria-label="${label}"]`, within) as HTMLInputElement;
  if (Math.abs(Number(slider.value) - to) < (Number(slider.step) || 1) / 2) return;
  await d.scrollSidebar(slider, 320);
  await d.drag(slider, to);
}

/** Taps the Background swatch, then the Mark one, each setting its colour */
async function recolour(d: Demo, { background, marks }: Colours) {
  const { setBackgroundColor, setPaletteStops } = useStore.getState();
  await d.scrollSidebar(d.section('Color'), 24);
  await d.moveTo(d.find('button[aria-label^="Background colour"]'), 0.3);
  await d.tap(() => setBackgroundColor(background));
  await d.moveTo(d.find('button[aria-label^="Mark colour"]'), 0.3);
  await d.tap(() => setPaletteStops(ramp(marks)));
}

/** One look: the mark and its sliders, the field, colours and motion, then the whole editor to
 *  show it */
async function look(d: Demo, { mark, sizes: [min, max], rotation = 0, thickness, quantize = 0, field: [category, mode], origin = 'Center', flowScale, colours, motion, amplitude = AMPLITUDE }: Look) {
  d.closeUp();
  await pick(d, d.find('button[aria-label^="Mark type"]'), mark);
  await d.wait(120);
  await slide(d, 'Min size', min);
  await slide(d, 'Max size', max);
  if (mode !== 'Flow') await slide(d, 'Rotation', rotation);
  if (thickness) await slide(d, 'Thickness maximum', thickness);
  await slide(d, 'Quantize', quantize);

  const fields = d.section('Field');
  await d.scrollSidebar(fields, 24);
  await choose(d, d.find(`[role="radio"][aria-label="${category}"]`, fields));
  await choose(d, d.button(fields, mode));
  await d.wait(120);
  if (category === 'Distance') {
    const preset = d.find(`button[aria-label="Origin ${origin}"]`, fields);
    if (preset.getAttribute('aria-pressed') !== 'true') {
      await d.scrollSidebar(preset, 320);
      await d.moveTo(preset);
      await d.click(preset);
    }
  }
  if (flowScale) await slide(d, 'Scale', flowScale, fields);

  await recolour(d, colours);

  // The swing first, so the new motion starts at its own strength
  const motions = d.section('Motion');
  await d.scrollSidebar(motions, 24);
  await slide(d, 'Amplitude', amplitude, motions);
  await pick(d, d.find('button[aria-label="Motion type"]', motions), motion);
  await d.wait(160);

  // Out to the whole pattern, the sidebar back at its top for the next look
  d.wide();
  await d.scrollSidebar(null);
  await d.moveToPoint(REST.x, REST.y);
  await d.wait(HOLD_MS);
}

/**
 * Fits the stage to its frame and, with `motion`, plays the demo. Returns the cleanup.
 * Without motion (reduced motion) it only fits: the opening design shows, still.
 */
export function startEditorDemo({ viewport, stage, cursor, ring }: Parts, motion: boolean): () => void {
  // The camera: centre (stage px) and zoom (log of the close-up factor), with their velocities
  const cam = { x: STAGE_W / 2, y: STAGE_H / 2, z: 0, vx: 0, vy: 0, vz: 0 };
  const goal = { x: STAGE_W / 2, y: STAGE_H / 2, z: 0 };
  let follow = false;
  // The cursor, in stage px
  const pointer = { x: REST.x, y: REST.y };
  let fit = 1;
  let hinted = false;
  let width = 0;
  let height = 0;

  // The step in progress: one tween at a time
  let step: { start: number; ms: number; update: (k: number) => void; done: () => void; fail: (e: Error) => void } | null = null;
  let frame = 0;
  let lastNow = 0;

  // Why it may not play: offscreen, a hidden tab, or it ended (unmounted, or a control it
  // can't find)
  let visible = false;
  let ended = !motion;
  let wake: (() => void) | null = null;
  const active = () => visible && !ended && !document.hidden;

  const place = () => {
    const scale = fit * Math.exp(cam.z);
    // Keep the stage covering the frame: the centre can't come closer to an edge than half the view
    const halfW = width / (2 * scale);
    const halfH = height / (2 * scale);
    const cx = halfW >= STAGE_W / 2 ? STAGE_W / 2 : clamp(cam.x, halfW, STAGE_W - halfW);
    const cy = halfH >= STAGE_H / 2 ? STAGE_H / 2 : clamp(cam.y, halfH, STAGE_H - halfH);
    stage.style.transform = `translate3d(${width / 2 - scale * cx}px, ${height / 2 - scale * cy}px, 0) scale(${scale})`;
    cursor.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
  };

  const tick = (now: number) => {
    const dt = lastNow ? Math.min(MAX_DT, (now - lastNow) / 1000) : 0;
    lastNow = now;

    if (step) {
      if (step.start < 0) step.start = now;
      const k = step.ms > 0 ? Math.min(1, (now - step.start) / step.ms) : 1;
      step.update(k);
      if (k >= 1) {
        const { done } = step;
        step = null;
        done();
      }
    }

    if (follow) {
      goal.x = pointer.x;
      goal.y = pointer.y;
    }
    // Critically damped springs (semi-implicit Euler): no overshoot, eased at both ends
    const pan = PAN_RATE;
    const zoom = ZOOM_RATE;
    cam.vx += (pan * pan * (goal.x - cam.x) - 2 * pan * cam.vx) * dt;
    cam.vy += (pan * pan * (goal.y - cam.y) - 2 * pan * cam.vy) * dt;
    cam.vz += (zoom * zoom * (goal.z - cam.z) - 2 * zoom * cam.vz) * dt;
    cam.x += cam.vx * dt;
    cam.y += cam.vy * dt;
    cam.z += cam.vz * dt;
    place();

    // While the zoom moves, the stage keeps one raster and the compositor scales it (smooth);
    // at rest the hint goes, and it redraws sharp at its new size
    const zooming = Math.abs(goal.z - cam.z) > 0.002 || Math.abs(cam.vz) > 0.002;
    if (zooming !== hinted) {
      hinted = zooming;
      stage.style.willChange = zooming ? 'transform' : '';
    }

    const settled = !step
      && Math.abs(goal.x - cam.x) < 0.3 && Math.abs(goal.y - cam.y) < 0.3 && Math.abs(goal.z - cam.z) < 0.001
      && Math.abs(cam.vx) < 0.3 && Math.abs(cam.vy) < 0.3 && Math.abs(cam.vz) < 0.001;
    frame = settled ? 0 : requestAnimationFrame(tick);
  };
  const run = () => {
    if (frame) return;
    lastNow = 0;
    frame = requestAnimationFrame(tick);
  };

  const tween = (ms: number, update: (k: number) => void) => new Promise<void>((done, fail) => {
    if (ended) return fail(END);
    if (!active()) return fail(INTERRUPT);
    step = { start: -1, ms, update, done, fail };
    run();
  });

  const showCursor = (on: boolean) => { cursor.style.opacity = on ? '1' : '0'; };
  const press = (on: boolean) => {
    const tip = cursor.firstElementChild as HTMLElement | null;
    if (tip) tip.style.transform = on ? 'scale(0.82)' : '';
  };

  const demo: Demo = {
    find: (selector, within = stage) => {
      const el = within.querySelector<HTMLElement>(selector);
      if (!el) throw INTERRUPT;
      return el;
    },
    section: (title) => {
      const heading = Array.from(stage.querySelectorAll<HTMLElement>('[data-popover-boundary] p'))
        .find((p) => p.textContent?.trim() === title);
      const section = heading?.parentElement?.parentElement;
      if (!section) throw INTERRUPT;
      return section;
    },
    button: (within, text) => {
      const el = Array.from(within.querySelectorAll<HTMLElement>('button'))
        .find((b) => b.textContent?.trim() === text);
      if (!el) throw INTERRUPT;
      return el;
    },
    wait: (ms) => tween(ms, () => {}),
    closeUp: () => {
      follow = true;
      goal.z = Math.log(CLOSE);
      run();
    },
    wide: () => {
      follow = false;
      goal.x = STAGE_W / 2;
      goal.y = STAGE_H / 2;
      goal.z = 0;
      run();
    },
    moveToPoint: (x, y) => {
      const fromX = pointer.x;
      const fromY = pointer.y;
      const dx = x - fromX;
      const dy = y - fromY;
      const distance = Math.hypot(dx, dy);
      if (distance < 1) return Promise.resolve();
      // A slight arc, as a hand moves, rather than a ruler-straight line
      const bend = Math.min(28, distance * 0.06);
      const nx = -dy / distance;
      const ny = dx / distance;
      return tween(clamp(200 + distance * 0.26, 240, 520), (k) => {
        const e = easeInOut(k);
        const arc = Math.sin(Math.PI * e) * bend;
        pointer.x = fromX + dx * e + nx * arc;
        pointer.y = fromY + dy * e + ny * arc;
      });
    },
    moveTo: (el, at = 0.5) => {
      const b = boxOf(el, stage);
      return demo.moveToPoint(b.x + b.w * at, b.y + b.h / 2);
    },
    tap: async (act) => {
      press(true);
      await demo.wait(70);
      const inner = ring.firstElementChild as HTMLElement | null;
      ring.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
      if (inner) {
        inner.classList.remove('demo-ring');
        void inner.offsetWidth;
        inner.classList.add('demo-ring');
      }
      act();
      press(false);
      await demo.wait(90);
    },
    click: (el) => demo.tap(() => el.click()),
    drag: async (input, to, ms = 750) => {
      const min = Number(input.min);
      const max = Number(input.max);
      const from = Number(input.value);
      const b = boxOf(input, stage);
      // Where the slider draws its thumb line (Slider.tsx: a 14px door that grows with the value)
      const thumbX = (v: number) => b.x + 7 + (b.w - 14) * ((v - min) / (max - min));
      const y = b.y + b.h / 2;
      await demo.moveToPoint(thumbX(from), y);
      press(true);
      await demo.wait(70);
      // The input's own value setter, so React sees the change as the slider's (its onChange runs)
      const setRangeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      // On the slider's own steps (whole numbers for most, tenths for Flow's Scale)
      const step = Number(input.step) || 1;
      let shown = from;
      await tween(ms, (k) => {
        const v = Number((Math.round((from + (to - from) * easeInOut(k)) / step) * step).toFixed(4));
        pointer.x = thumbX(from + (to - from) * easeInOut(k));
        pointer.y = y;
        if (v === shown || !setRangeValue) return;
        shown = v;
        setRangeValue.call(input, String(v));
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      press(false);
      await demo.wait(80);
    },
    scrollSidebar: (el, offset = 0) => {
      const scroller = stage.querySelector<HTMLElement>('[data-popover-boundary] > .overflow-y-auto');
      if (!scroller) throw INTERRUPT;
      const from = scroller.scrollTop;
      const room = scroller.scrollHeight - scroller.clientHeight;
      const to = el ? clamp(boxOf(el, stage).y - boxOf(scroller, stage).y + from - offset, 0, room) : 0;
      if (Math.abs(to - from) < 2) return Promise.resolve();
      return tween(clamp(Math.abs(to - from) * 0.8, 260, 480), (k) => {
        scroller.scrollTop = from + (to - from) * easeInOut(k);
      });
    },
  };

  // Menus the demo opened and didn't get to close
  const closeMenus = () => {
    stage.querySelectorAll<HTMLElement>('[aria-expanded="true"]').forEach((open) => open.click());
  };

  // Plays the passes in turn; an interrupted pass waits until it may play, then starts again.
  // A pass that keeps failing while nothing stopped it (a control it can't find) ends the demo.
  const play = async () => {
    let pass = 0;
    let failures = 0;
    let first = true;
    for (;;) {
      if (!active()) await new Promise<void>((resolve) => { wake = resolve; });
      if (ended) return;
      try {
        closeMenus();
        showCursor(true);
        if (first) {
          // The design as it opens, for a moment, before the cursor starts
          first = false;
          await demo.moveToPoint(REST.x, REST.y);
          await demo.wait(900);
        }
        const next = LOOKS[pass];
        if (next) await look(demo, next);
        pass = (pass + 1) % LOOKS.length;
        failures = 0;
      } catch (e) {
        if (e === END) return;
        if (e !== INTERRUPT) throw e;
        if (active() && ++failures >= 3) {
          ended = true;
          update();
          return;
        }
      }
    }
  };

  /** Re-checks whether it may play: stops the step in progress, or lets the passes carry on */
  const update = () => {
    if (active()) {
      wake?.();
      wake = null;
      return;
    }
    if (step) {
      const { fail } = step;
      step = null;
      fail(ended ? END : INTERRUPT);
    }
    // Ended: close any menu the demo left open and show the whole editor
    if (ended) {
      closeMenus();
      showCursor(false);
      press(false);
      demo.wide();
    }
  };

  const fitStage = () => {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    fit = width / STAGE_W;
    place();
  };
  const sizes = new ResizeObserver(fitStage);
  sizes.observe(viewport);
  fitStage();
  showCursor(false);

  if (!motion) {
    return () => sizes.disconnect();
  }

  // The script scrolls the sidebar; the wheel scrolls the page
  const sidebarScroller = stage.querySelector<HTMLElement>('[data-popover-boundary] > .overflow-y-auto');
  if (sidebarScroller) sidebarScroller.style.overflowY = 'hidden';

  const seen = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1]?.isIntersecting ?? false;
    update();
  }, { threshold: 0.35 });
  seen.observe(viewport);

  const onVisibility = () => update();
  document.addEventListener('visibilitychange', onVisibility);
  void play();

  return () => {
    ended = true;
    update();
    wake?.();
    cancelAnimationFrame(frame);
    sizes.disconnect();
    seen.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

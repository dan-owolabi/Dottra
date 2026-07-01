# Changelog

All notable changes to GridMotion are recorded here.
Format: `## [Phase X] — Description` followed by what was built, decisions made, and known issues.

---

## How to Use This File

- Add an entry at the start of each new milestone or phase completion
- Be specific enough that you could pick up context after a 2-week break
- Record decisions made, not just features added
- Note anything deferred or intentionally left out

---

## Upcoming

- [x] Phase 0 — Project setup and guardrails
- [x] Phase 1 — Core grid and cell construction
- [x] Phase 2 — Mark rendering v1
- [x] Phase 3 — Mark size system
- [x] Phase 4 — Field engine v1
- [x] Phase 5 — Motion engine v1
- [x] Phase 6 — Zoom, pan, fit
- [x] Phase 7 — Templates
- [x] Phase 8 — Preset system
- [x] Phase 9 — Color and effects
- [x] Phase 10 — Flow fields and attractors
- [x] Phase 11 — Masks from text and logo
- [x] Phase 12 — Performance renderer (PixiJS)
- [x] Phase 13 — Export v1 (static)
- [x] Phase 14 — Export v2 (developer)
- [x] Phase 15 — Animated export
- [x] Phase 16 — Formula mode
- [x] Phase 17 — Sharing
- [x] Phase 18 — Final polish and QA
- [x] Phase 19 — Advanced Mark Geometry
- [x] Phase 25 — Grid Size Expansion and Performance
- [x] Phase 26 — Noise System Expansion (Grain, Wave, Turbulence)

---

## [Phase 26] — Noise System Expansion (Grain, Wave, Turbulence)

**What was built:**
- 3 new field types: `grain-noise`, `wave-noise`, `turbulence-noise` — all in `src/core/field.ts` as pure compute functions
- `NoiseConfig` unified interface with 9 parameters (strength, scale, seed + mode-specific: density/spread for grain; frequency/direction/phase for wave; intensity/complexity/swirl for turbulence)
- `NOISE_DEFAULTS` exported constant; `noiseConfig` added to `FieldSlice` alongside existing `flowNoiseConfig`
- `fxhash` deterministic integer hash helper for per-cell grain values (no PRNG state threading)
- Turbulence: multi-octave absolute simplex with domain distortion (swirl); complexity capped at 4 for grids > 10k cells
- Wave: sine projection onto direction vector; `effectiveFreq = frequency × (0.2 + scale × 0.8)`
- `fieldComputeSlow: boolean` in FieldSlice; set by CanvasPanel when `fieldComputeMsRef > 50ms`; shown as amber warning in FieldControls
- FieldControls expanded: 4 Noise mode pills (Flow, Grain, Wave, Turbulence); per-mode param blocks with sliders
- Field subscribe key extended with `JSON.stringify(state.noiseConfig)`
- `savePreset`/`loadPreset`/`loadTemplate` all round-trip `noiseConfig`
- 3 new templates: `grain-texture` (40×40, dot, field-mapped size), `wave-stripes` (30×30, dash, sweep animation), `turbulence-flow` (40×40, dash, wave animation)
- 14 new vitest tests for all 3 noise modes (range, determinism, parameter sensitivity, complexity cap)
- 112/112 tests pass; zero new TS errors in modified files

**Key decisions:**
- `flowNoiseConfig` left entirely unchanged — backwards-compatible
- Grain uses integer hash (not simplex) for O(1) per-cell compute with no PRNG state
- Wave doesn't use simplex at all — pure sine projection, O(n) with no allocations
- Turbulence reuses simplex-noise package (already a dependency); creates 1–2 noise instances outside the cell loop
- `NoiseConfig` is shared by all 3 new modes (one object, conditional params) rather than 3 separate interfaces

---

## [Phase 25] — Grid Size Expansion and Performance

**What was built:**
- Grid size hard cap raised from 200×200 to 500×500 (250,000 cells)
- 4-tier warning system in GridControls: approaching (8k) → Performance renderer (10k) → very large (250×250, 62.5k) → extreme (400×400, 160k)
- Viewport culling in `renderStandard`: skip draw calls for off-screen cells via row/col bounds from viewport transform; `cullBounds` param propagated from CanvasPanel rAF
- `for...of` in rAF merge group loop replaced with indexed for loop (CLAUDE.md compliance)
- `computeField` call wrapped with `performance.now()` timing; result stored in `fieldComputeMsRef`
- Merge group rendering: capped at 50 groups per frame; screen-space bbox check skips groups outside viewport
- PixiJS: static-frame early exit — when paused and `activeCells`/`elapsed`/`markKey`/`bgColor` unchanged, skip full sprite update and just re-render the stage (near-zero CPU for static large grids)
- PixiJS: `ParticleContainer` for mark sprites (GPU-batched), with fallback to `Container` if unavailable; connection graphics layer stays on stage; `sortableChildren` used for z-ordering
- Performance debug overlay: Shift+P toggles DOM overlay showing FPS, cell count, renderer mode, field compute ms, visible cell count, group count; updates at 1 Hz; never appears in exports

**Key decisions:**
- `getCellAt` (hit detection) and `getCellsInRect` (drag selection) were already O(1) and O(result) respectively — no spatial grid needed
- `computeLassoSelection` already had bounding-box pre-filter — no changes needed
- Flow noise already cached per-config-change — field recompute was never per-frame
- Viewport culling implemented as a bounds check inside the flat cell loop (O(total) iterations, O(visible) draw calls) — simpler than restructuring to nested loop, achieves the same speedup
- PixiJS static-frame optimization uses object-identity comparison for `activeCells` (same reference = no change in Zustand v5) rather than version counters

**Test results:** 99/99 vitest tests pass; zero new tsc errors in changed files

---

## [Phase 19] — Advanced Mark Geometry

**What was built:**
- `MarkType` expanded from 5 → 12 types in 4 families: Point (dot, ellipse, pixel), Line (dash, long-dash, bar, tapered-bar), Polygon (triangle, diamond, hexagon), Composite (corner-pair, cross)
- `MarkGeometry` interface replaces old `size: number` param in `drawMark` — `base_scale` + 7 per-type multipliers (width, height, length, thickness, aspect_ratio, head_size, tail_size)
- `GeometrySlice` in Zustand: `geometryByType: Record<MarkType, MarkGeometryConfig>` with per-type defaults; `setGeometryForType(type, patch)` action
- Geometry persisted in presets and share URLs
- All renderers updated to `_scratchGeom` zero-allocation pattern: CanvasRenderer, PixiRenderer, ExportRenderer, AnimatedExportRenderer, SvgExporter, ReactExporter
- `GeometryControls.tsx`: width/height for ellipse+pixel; head/tail for tapered-bar
- `MarksControls.tsx`: 4-family grouped selector; DashMappingControls reads from geometry; cap/length/thickness shown conditionally per mark type
- 15 unit tests in `src/core/marks.test.ts` — all passing
- `tsc -p tsconfig.app.json --noEmit`: zero new Phase 19 errors

**Decisions made:**
- `MarkGeometryConfig` (no base_scale) stored in Zustand; `MarkGeometry` (with base_scale) built per-cell at render time — clean separation of stored config vs runtime geometry
- `DashOptions.length/thickness` deprecated (marked in comments); only `cap` used inside `drawMark` now
- Backward compat: dot/dash/triangle/diamond defaults match Phase 18 output pixel-for-pixel
- `noUncheckedIndexedAccess` violations in ExportPanel/PresetLibrary fixed with `!` non-null assertion (GeometryByType is a complete Record over all MarkTypes — always defined)

---

## Milestone Targets

| Milestone | Phases | Status |
|---|---|---|
| M1: Cell construction + marks + pulse | 0–2 | Not started |
| M2: Fields + templates + zoom/pan | 3–7 | Not started |
| M3: Presets + flow fields + masks | 8–11 | Not started |
| M4: Exports static + developer | 12–14 | Not started |
| M5: Animated export + formula mode | 15–16 | Not started |

---

## [Phase 18] — Final Polish and QA (v1.0)

**What was built:**
- Tiered grid size warnings in `GridControls.tsx`: approaching (≥8000 cells, amber), performance renderer active (≥10k, amber), very large (≥40k, orange)
- Effects warnings in `ColorControls.tsx`: glow >15px, blur >8px, combined glow+blur warning
- Export warnings in `ExportPanel.tsx`: animated resolution >3000px, GIF duration >10s
- Preset thumbnails: `thumbnail?: string` on `Preset` type; `captureThumbnail()` in PresetLibrary uses `renderToCanvas` at 200×200 JPEG 0.7; displayed as 40×40 card thumbnail with initials placeholder fallback
- Viewport fit on template load: `viewportResetCount` in GridSlice, incremented by `loadTemplate`, CanvasPanel subscribes and defers `handleFit()` 50ms
- `tsc --noEmit`: clean
- Bundle verified: main bundle 365kB raw / 111kB gzipped; PixiJS in separate 823kB dynamic chunk; ffmpeg/gif.js absent from main bundle

**Decisions made:**
- `renderToCanvas` reused directly for thumbnail capture — no separate canvas setup needed
- `viewportResetCount` integer avoids storing the template identity and keeps subscribe logic simple
- 50ms timeout on `handleFit()` ensures `regenerate()` completes before fit calculation

---

## [Phase 17] — Sharing

**What was built:**
- `lz-string` installed for URL-safe compression
- `src/core/share.ts`: `SharePayload` (versioned, `v: 1`), `encodeSharePayload`, `decodeSharePayload`, `buildShareUrl`, `SHARE_URL_MAX_CHARS = 2000` — pure utility, no store imports
- `src/components/controls/SharePanel.tsx`: Copy Link (disabled + warning when URL >2000 chars), Copy JSON; 1.5s "Copied!" feedback; computed with `useMemo`
- `src/main.tsx`: startup `?share=` decode before React renders; `useStore.setState({...})` applies full state restore; URL cleaned with `history.replaceState`
- `ControlsPanel.tsx`: Share section added after Mask section

**Decisions made:**
- State application moved to `main.tsx` (not `share.ts`) to avoid circular store imports and keep `share.ts` as a pure utility module
- `activeCells` serialized as sorted string array (compact) and rebuilt as `Record<string, boolean>` on decode
- Full state snapshot includes: grid, marks, field (including flow noise + attractors), motion, color, activeCells

---

## [Phase 16] — Formula Mode

**What was built:**
- `src/core/formula.ts`: sandboxed formula evaluator using `new Function(...)` with a safe math context; `FormulaConfig` interface
- Formula field type in `FieldControls.tsx`
- Formula motion type in `MotionControls.tsx`

---

## [Phase 15] — Animated Export (MP4 / GIF / WebM)

**What was built:**
- `src/renderers/export/AnimatedExporter.ts`: `encode(frames, config, onProgress)` — dispatches to WebM (MediaRecorder), MP4 (ffmpeg.wasm via dynamic import), or GIF (gif.js via dynamic import)
- `encoder-*.js` chunk: tiny wrapper, lazy imports ffmpeg and gif.js only when needed
- `ExportPanel.tsx`: animated section with format selector (MP4/GIF/WebM), fps, duration, scale; progress bar; animated export entirely user-initiated
- gif.js worker at `/public/gif.worker.js`

**Decisions made:**
- ffmpeg.wasm loaded from unpkg CDN via `toBlobURL` — never bundled
- WebM path uses `MediaRecorder` (no extra dependency)
- All three paths share the same `frames: HTMLCanvasElement[]` interface

---

## [Phase 14] — Export v2 (Developer: React + CSS)

**What was built:**
- React component export (`exportToReact`): generates `.tsx` file with inline styles and hardcoded cell positions/animations
- CSS loader export (`exportToCss`): generates `.html` file with CSS-only animation, no JavaScript
- Format selector in `ExportPanel.tsx` extended with React/CSS options

---

## [Phase 13] — Export v1 (Static: SVG + PNG)

**What was built:**
- `src/renderers/export/ExportRenderer.ts`: `ExportConfig` interface + `renderToCanvas(cfg, widthPx, heightPx, scale)`. Offscreen canvas only. `ctx.scale(scale, scale)` applied before drawing so all coordinates stay in 1× space. Reuses `drawMark`, `resolveSize`, `resolveMapping`, `resolveColor` from core. Grid fit-to-canvas centered: `baseCellSize = Math.min(widthPx/cols, heightPx/rows)`. PNG downloaded via `canvas.toBlob()` — never `toDataURL`.
- `src/renderers/export/SvgExporter.ts`: `exportToSvg(cfg, widthPx, heightPx)`. Pure string builder — no DOM, no SVG library. All marks use `transform="translate(cx,cy) rotate(deg)"` with shape coords at origin (never baked). Mark mapping: `dot→<circle>`, `pixel→<rect>`, `dash→<line>`, `triangle→<polygon>`, `diamond→<polygon>`.
- `src/components/export/ExportPanel.tsx`: replaced stub. Format selector (SVG/PNG), width/height inputs, aspect ratio lock (default on; ratio = `cols/rows`), background mode (Solid/Transparent), PNG-only scale pills (1×/2×/3×/4×), export button with loading state, output preview (`"Output: W × Hpx"`).

**Decisions made:**
- Field values computed fresh at export time via `computeField` — export is user-initiated, not per-frame; no need to share fieldValuesRef from CanvasPanel
- `generateGrid(rows, cols, 1)` for export — `nx`/`ny` are independent of cellSize; `col`/`row` used for export-space positioning
- `ctx.scale(scale, scale)` pattern handles all coordinate/gap/size scaling with one call — no per-coordinate multiplication
- `hexagon` in the spec has no current `MarkType` entry — not implemented; the switch is exhaustive over the 5 existing types
- Aspect ratio lock always uses `cols/rows` from store (not locked to current input values) per spec

**Verification:**
- `tsc --noEmit`: 0 errors
- `npm test`: 80/80 passing

---

## [Phase 12] — Performance Renderer (PixiJS / WebGL)

**What was built:**
- `pixi.js` installed (v8)
- `src/renderers/performance/PixiRenderer.ts`: new class; `PIXI` stored after `await import('pixi.js')` at runtime (never at module level); sprite pool (`PIXI.Sprite[]`, `anchor.set(0.5, 0.5)`); texture cache keyed by mark config string (offscreen canvas → `drawMark` in white → `PIXI.Texture.from()`); `autoStart: false` (render driven by our rAF loop); stage transform as viewport (`stage.scale` + `stage.position`); per-sprite: x/y, scale (via `resolveSize`), rotation, tint (hex integer), alpha, visible
- `src/components/canvas/CanvasPanel.tsx`: added `pixiHostRef` div (absolute, pointer-events-none) + `pixiRendererRef`; switching `useEffect` subscribes to `rendererMode`, calls `PixiRenderer.init/destroy` on change; rAF loop conditionally calls `pixiRenderer.updateFrame(...)` or `renderStandard`; standard canvas gets `invisible` class in Performance mode
- `src/components/canvas/RendererIndicator.tsx`: now a clickable `<button>` that toggles `rendererMode`; amber styling for Performance mode; `(auto)` sub-label when `cellCount > PERFORMANCE_THRESHOLD`
- `src/renderers/standard/CanvasRenderer.ts`: fixed `ColorMappingMode` import (moved from `core/color` to `store/slices/color`)

**Decisions made:**
- `this.PIXI = await import('pixi.js')` stored at class level — allows synchronous sprite creation post-init with no re-imports
- `visibility: hidden` (not `display: none`) on standard canvas — preserves layout/pointer-event architecture while hiding visually
- PixiJS split into its own lazy chunk by Vite (`import()` inside `init()`) — confirmed absent from main bundle at build time
- Texture drawn in white, tinted per-sprite — single shared texture per mark config, O(n) tint assignment only when texture changes

**Verification:**
- `tsc --noEmit`: 0 errors
- `npm test`: 80/80 passing
- Vite build: pixi.js chunk dynamically imported, absent from `index-*.js` main chunk (843KB split chunk loaded on-demand)

---

## [Phase 10] — Flow Fields, Attractors, and Cell Gap

**What was built:**
- `simplex-noise` installed (ESM, v4)
- `src/core/field.ts`: added `'flow-noise'` to `FieldType`; new `FlowNoiseConfig` interface (scale, octaves, persistence, lacunarity, seed); new `Attractor` interface (id, x, y, strength, radius); extended `FieldConfig` with optional `flowNoise?` and `attractors?`; seeded PRNG (`seededRandom`) for deterministic fBm; attractor post-pass applied after base field, before modifiers
- `src/store/slices/field.ts`: added `flowNoiseConfig`, `attractors`, `movingAttractorId` state; `FLOW_NOISE_DEFAULTS` constant; full setter suite
- `src/store/slices/grid.ts`: added `rowGap`, `colGap` state + setters
- `src/store/index.ts`: wired all new setters; `addAttractor` generates stable IDs; `loadTemplate`/`loadPreset`/`savePreset` include flow noise + attractor + gap data with backward-compat fallbacks
- `src/renderers/standard/CanvasRenderer.ts`: gap reduces drawable area per cell (`cellSize - gap - inset*2`); flow-noise field overrides per-cell rotation (`fieldVal * 360`)
- `src/components/canvas/CanvasPanel.tsx`: attractor overlay drawn after `renderStandard` (amber = attract, red = repel); `movingAttractorId` click handler repositions attractor; flow noise config included in field subscribe key
- `src/components/controls/FieldControls.tsx`: "Noise" group with Flow button; conditional Flow Noise Params panel (scale/octaves/persistence/lacunarity/seed); Attractors section (add/move/remove, strength/radius sliders)
- `src/components/controls/GridControls.tsx`: Cell Gap control with Row/Col/Both mode pills + single slider
- `src/store/slices/template.ts`: added `noise-flow-dashes` Type A template (30×30 dashes, flow-noise field, wave animation)

**Decisions made:**
- `flowNoise?` and `attractors?` are optional in `FieldConfig` — all existing templates/presets backward-compatible
- Flow-noise rotation: renderer checks `fieldType === 'flow-noise'` and uses `fieldVal * 360` — no separate angle output channel needed
- Attractor overlay: re-applies viewport transform after `renderStandard`, draws dashed circles, resets to identity — no allocation per frame except unavoidable canvas API calls
- Cell Gap mode: local `gapMode: 'row' | 'col' | 'both'` in GridControls, single slider applies to the selected axis/axes

---

## [Phase 2] — Mark Rendering v1

**What was built:**
- `src/core/marks.ts`: `MarkType` ('dot'|'pixel'|'dash'|'triangle'|'diamond'), `DashOptions` interface, pure `drawMark()` function — all 5 mark types, centred at (x,y), ctx.save/restore wraps every call
- `src/store/slices/marks.ts`: updated to use types from core/marks, `MarkOptions` renamed to `DashOptions`, `dashLength` → `length`, added `cap` field
- `src/renderers/standard/CanvasRenderer.ts`: accepts 4 new tail params (markType, rotation, opacity, markOptions), active cells now rendered via `drawMark()` instead of fillRect
- `src/components/canvas/CanvasPanel.tsx`: rAF loop destructures mark params from store, passes to renderStandard
- `src/components/controls/MarksControls.tsx`: type selector (5 pill buttons), rotation slider, opacity slider, conditional dash sub-controls (length, thickness, cap)
- `src/components/controls/ControlsPanel.tsx`: Marks section wired to `<MarksControls />`

**Decisions made:**
- `MarkType` and `DashOptions` defined in `src/core/marks.ts` — single source of truth, imported by store slice and renderer
- Mark size fixed at `Math.max(2, cellSize * 0.72)` for Phase 2 — Phase 3 adds size controls
- `ctx.save()` / `ctx.restore()` always inside `drawMark` — transforms/globalAlpha never leak
- Inactive cells: faint stroke only (no mark). Pending cells: indigo highlight (no mark). Active cells: drawMark.
- No allocations inside `drawMark` or rAF loop — all math inline

**Deferred:**
- Mark size controls (fixed at 72% of cellSize for now) — Phase 3
- Color per-mark — Phase 9

---

## [Phase 1] — Core Grid and Cell Construction

**What was built:**
- `src/core/grid.ts`: `Cell` type, `cellId()`, `generateGrid()`, `getCellAt()`, `getCellsInRect()`
- `src/store/slices/grid.ts`: `activeCells` sparse map + 8 actions (setActive, setInactive, toggleCell, activateCells, deactivateCells, activateAll, clearAll, invertAll)
- `src/renderers/standard/CanvasRenderer.ts`: pure `renderStandard()` function — inactive/active/pending/selection-rect rendering, no allocations in hot path
- `src/components/canvas/CanvasPanel.tsx`: rAF loop, ResizeObserver, pointer events (click-to-toggle, drag selection, Shift=add, Alt=subtract)
- `src/components/controls/GridControls.tsx`: rows/cols inputs, cell count, performance warning, Activate All / Clear All / Invert buttons

**Decisions made:**
- Cell array lives in `useRef` inside CanvasPanel — never React state, never Zustand
- `activeCells` is a sparse `Record<string, boolean>` — only active cells stored, default empty = all inactive
- `activateAll` / `invertAll` compute cell IDs from `rows`/`cols` inside the store — no `cellsRef` needed outside CanvasPanel
- Zustand v5 basic `subscribe` used with manual prev-key comparison (no `subscribeWithSelector` middleware needed)
- rAF loop reads `useStore.getState()` synchronously — zero React re-renders from animation path

**Deferred:**
- Activate/Deactivate *selected* (subset) buttons — deferred to when selection persists; current drag activates on release
- Zoom/pan — Phase 6

---

## [Phase 0] — Project Setup and Guardrails

**What was built:**
- Vite + React 19 + TypeScript strict (noUncheckedIndexedAccess)
- Tailwind v4 via @tailwindcss/vite
- Zustand store with 8 typed slices
- 2-panel layout: CanvasPanel (flex-65) + ControlsPanel (flex-35)
- RendererIndicator badge, ExportPanel placeholder
- PERFORMANCE_THRESHOLD = 10_000 in src/core/grid.ts
- All directory stubs from CLAUDE.md created

**Decisions made:**
- Tailwind v4 `@import "tailwindcss"` syntax
- React 19 (current Vite default, fully compatible)

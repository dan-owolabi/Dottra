# GridMotion — Task Tracker

---

## Phase 22: Frame System and Lasso Tool

### Context
Phase 22 adds two major editing features:
- **Frame system**: a single axis-aligned export boundary. Defines what gets rendered on export. Renders as a dashed overlay on canvas; outside area dims to indicate clip zone. Interactive (move by border drag, resize by 8 handles). Frame state round-trips through presets.
- **Lasso tool**: freeform cell selection by drawing a closed path. Uses point-in-polygon (ray casting) hit detection. Actions: Activate / Erase / Toggle / Apply Color. Supports Shift (add) and Alt (subtract) modifiers. Marching ants stroke while selection is active.

Per-cell color overrides are also added (`cellColors: Record<string, string>`) — required for the Lasso "Apply Color" action.

### Architecture Decisions

**Frame state (`FrameConfig`):**
```ts
interface FrameConfig {
  width:      number;  // frame width in cell units
  height:     number;  // frame height in cell units
  position_x: number;  // left edge in cell units
  position_y: number;  // top edge in cell units
  visible:    boolean; // show/hide on canvas
}
```
Default = full grid bounds. Stored as floating-point (snap rounds to integers when enabled).

**Frame interaction — border-only move:**
Dragging from the frame border (±8px hitbox) moves the frame. The interior is still used for normal cell selection. This preserves the parametric workflow. Handles at 8 positions (4 corners + 4 edge midpoints) resize the frame.

**Frame overlay — drawn after marks in CanvasPanel rAF:**
Four darkened rects surrounding the frame (screen space), then a dashed border and 8 handle squares — drawn in identity (screen-space) after `renderStandard` / Pixi render, like the existing attractor overlay.

**Lasso path — collected in grid space:**
Each pointer-move in lasso mode records `toGrid(pos)` coordinates. This ensures the path tracks the grid correctly if the user later pans/zooms. Drawing converts back to screen space (`gridX * vpScale + vpOffsetX`) each rAF frame. Hit detection is also in grid space.

**Lasso hit detection — runs on pointer-up, outside rAF:**
`computeLassoSelection` in `src/components/canvas/lasso.ts`:
1. Bounding-box pre-check to skip obvious misses
2. Ray-casting `pointInPolygon` for cells inside the bounding box
Pure function — no React, no DOM, no store imports.

**Per-cell color overrides (`cellColors: Record<string, string>`):**
Stored in `LassoSlice`. Passed to all renderers. Applied before `computeRepeat` so it flows through the repeat/transform pipeline correctly:
```ts
const baseColor = cellColors[cell.id] ?? resolveColor(...);
const instCount = computeRepeat(..., baseColor, ...);
```

**Export — frame-aware coordinate mapping:**
```
sourceTotalW = frame.width * cellSize + max(0, frame.width-1) * colGap
fitScale     = min(widthPx / sourceTotalW, heightPx / sourceTotalH)
cellX        = offsetX + (cell.col - frame.position_x) * strideX
```
Cells outside frame are skipped (`cell.col < frame.position_x || cell.col >= frame.position_x + frame.width`, same for rows). When no frame is set, existing behavior is unchanged.

**Preset — optional new fields (backward-compatible):**
```ts
frame?:      FrameConfig;
cellColors?: Record<string, string>;
```

### Files to Create (4)
| File | Purpose |
|---|---|
| `src/store/slices/frame.ts` | FrameConfig, FrameSlice, FRAME_DEFAULTS |
| `src/store/slices/lasso.ts` | LassoSlice: toolMode, lassoSelectedCells, cellColors |
| `src/components/canvas/lasso.ts` | Pure pointInPolygon + computeLassoSelection |
| `src/components/controls/FrameControls.tsx` | Width/Height/PosX/PosY inputs + Reset + Visible + Snap |

### Files to Modify (10)
| File | Change |
|---|---|
| `src/store/index.ts` | Add FrameSlice + LassoSlice; update savePreset/loadPreset |
| `src/store/slices/preset.ts` | Add optional frame?, cellColors? to Preset |
| `src/renderers/standard/CanvasRenderer.ts` | cellColors + lassoSelectedCells params + highlight |
| `src/renderers/performance/PixiRenderer.ts` | cellColors in PixiFrameState |
| `src/renderers/export/ExportRenderer.ts` | frameConfig + cellColors in ExportConfig; frame-aware cell filtering + offset |
| `src/renderers/export/SvgExporter.ts` | Frame-aware SVG viewBox and cell filtering |
| `src/renderers/export/AnimatedExportRenderer.ts` | Frame-aware rendering |
| `src/components/canvas/CanvasPanel.tsx` | Frame interaction; lasso interaction; overlays; action bar |
| `src/components/export/ExportPanel.tsx` | Pass frameConfig + cellColors to ExportConfig |
| `src/components/controls/ControlsPanel.tsx` | Add Frame section (above Export) |

### Step Checklist

- [ ] Step 1: `src/store/slices/frame.ts` — FrameConfig, FrameSlice, FRAME_DEFAULTS, resetFrameToGrid
- [ ] Step 2: `src/store/slices/lasso.ts` — LassoSlice: toolMode, lassoSelectedCells, cellColors, actions
- [ ] Step 3: `src/components/canvas/lasso.ts` — pointInPolygon (ray casting) + computeLassoSelection (with bounding-box pre-check)
- [ ] Step 4: `src/store/index.ts` — wire FrameSlice + LassoSlice; update savePreset/loadPreset
- [ ] Step 5: `src/store/slices/preset.ts` — add frame?, cellColors? to Preset
- [ ] Step 6: `src/renderers/standard/CanvasRenderer.ts` — cellColors override, lassoSelectedCells highlight, 2 new params
- [ ] Step 7: `src/renderers/performance/PixiRenderer.ts` — cellColors in PixiFrameState, apply override when setting tint
- [ ] Step 8: `src/renderers/export/ExportRenderer.ts` — frameConfig + cellColors in ExportConfig; frame filtering + offset
- [ ] Step 9: `src/renderers/export/SvgExporter.ts` — frame-aware SVG
- [ ] Step 10: `src/renderers/export/AnimatedExportRenderer.ts` — frame-aware animated export
- [ ] Step 11: `src/components/canvas/CanvasPanel.tsx` — frame interaction (move + 8 handles), lasso interaction, overlays, marching ants, action bar, lasso toggle button
- [ ] Step 12: `src/components/export/ExportPanel.tsx` — pass frameConfig + cellColors to ExportConfig
- [ ] Step 13: `src/components/controls/FrameControls.tsx` — new component
- [ ] Step 14: `src/components/controls/ControlsPanel.tsx` — add Frame section
- [ ] Step 15: `npx tsc -p tsconfig.app.json --noEmit` — zero new errors
- [ ] Step 16: `npx vitest run` — all tests pass

### Acceptance Checks
**Frame System**
- [ ] Frame renders as a visible boundary on the canvas
- [ ] Outside area shows subtle darkened overlay
- [ ] Frame moves correctly by dragging its border
- [ ] Frame resizes correctly via all 8 handles
- [ ] Frame handles appear on hover
- [ ] Frame works correctly through zoom and pan
- [ ] Frame snaps to cell boundaries when snap is enabled
- [ ] Reset to grid restores frame to full grid bounds
- [ ] Frame visible toggle works correctly
- [ ] SVG export clips to frame bounds exactly
- [ ] PNG export clips to frame bounds exactly
- [ ] Animated export clips to frame bounds correctly
- [ ] Frame serialised and restored correctly in presets

**Lasso Tool**
- [ ] Lasso mode activates via toolbar button
- [ ] Freeform path draws correctly while dragging
- [ ] Path closes on mouse release
- [ ] Correct cells selected — centres inside path only
- [ ] Marching ants stroke renders on lasso path
- [ ] Activate action sets selected cells to active
- [ ] Erase action sets selected cells to inactive
- [ ] Toggle action flips selected cell states
- [ ] Apply Color action applies color override to selected cells
- [ ] Shift + lasso adds to selection
- [ ] Alt + lasso subtracts from selection
- [ ] Escape exits lasso mode and clears selection
- [ ] Lasso hit detection correct on 500×500 grid without lag
- [ ] Lasso works correctly through zoom and pan

**General**
- [ ] tsc --noEmit passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 21: Repeat and Transform System

### Steps
- [ ] Step 1: src/core/repeat.ts — RepeatConfig, RepeatInstance, computeRepeat (6 modes)
- [ ] Step 2: src/core/transform.ts — TransformConfig, computeTransform + computeNoise in field.ts
- [ ] Step 3: src/store/slices/repeat.ts — RepeatSlice with defaults
- [ ] Step 4: src/store/slices/transform.ts — TransformSlice with defaults
- [ ] Step 5: src/store/index.ts — add RepeatSlice & TransformSlice to StoreState
- [ ] Step 6: src/store/slices/preset.ts — add repeat/transform to Preset interface
- [ ] Step 7: src/store/slices/template.ts — Template interface + Radial Burst + Row Echo templates
- [ ] Step 8: src/renderers/standard/CanvasRenderer.ts — pool + computeRepeat/Transform wiring
- [ ] Step 9: src/renderers/performance/PixiRenderer.ts — same pool + wiring
- [ ] Step 10: src/renderers/export/ExportRenderer.ts — ExportConfig fields + loop
- [ ] Step 11: src/renderers/export/SvgExporter.ts — loop over instances per cell
- [ ] Step 12: src/renderers/export/AnimatedExportRenderer.ts — loop over instances per cell
- [ ] Step 13: src/components/canvas/CanvasPanel.tsx — noiseValuesRef + pass params to renderers
- [ ] Step 14: src/components/controls/RepeatControls.tsx — new component
- [ ] Step 15: src/components/controls/TransformControls.tsx — new component
- [ ] Step 16: src/components/controls/ControlsPanel.tsx — add Repeat + Transform sections
- [ ] Step 17: src/components/export/ExportPanel.tsx — wire repeat/transform
- [ ] Step 18: npx tsc -p tsconfig.app.json --noEmit — zero new errors
- [ ] Step 19: npx vitest run — all tests pass

### Acceptance Checks
- [ ] Repeat mode none: identical output to before (no regression)
- [ ] Row/Column/Radial/Ring/Diagonal modes render correctly
- [ ] repeat_count, repeat_spacing, repeat_offset controls work
- [ ] Scale/Rotation/Opacity/Length/Thickness/Color/Offset transforms work
- [ ] SVG export has multiple elements per cell when repeat ≠ none
- [ ] PNG export matches canvas preview
- [ ] Radial Burst + Row Echo templates look correct
- [ ] Preset round-trip includes repeat + transform config
- [ ] tsc passes clean, no console errors

---

## Phase 9: Color and Effects — COMPLETE ✓

## Phase 10: Flow Fields, Attractors, and Cell Gap — COMPLETE ✓

## Phase 11: Masks from Text and Logo — COMPLETE ✓

## Phase 12: Performance Renderer (PixiJS) — COMPLETE ✓

---

## Phase 13: Export v1 (Static) — PLAN

### What this phase builds
Static export of the current grid state to SVG and PNG. SVG uses native vector
primitives (no canvas involved). PNG renders to an offscreen canvas at target
resolution × scale multiplier. Both share the same mark/size/color resolution
logic from `src/core/`. Export UI lives in the existing ExportPanel stub at the
bottom of the right panel.

---

### Architecture

**No new store slices.** ExportPanel reads all state via `useStore.getState()`
at export time. Field values are computed fresh (export is user-initiated, not
per-frame).

**Files to create:**
- `src/renderers/export/ExportRenderer.ts` — `ExportConfig` interface + `renderToCanvas()`
- `src/renderers/export/SvgExporter.ts` — `exportToSvg()`

**Files to replace:**
- `src/components/export/ExportPanel.tsx` — replace stub with full UI

---

### ExportConfig interface (defined in ExportRenderer.ts)

```ts
interface ExportConfig {
  cells: Cell[];
  activeCells: Record<string, boolean>;
  rows: number;
  cols: number;
  // Mark
  markType: MarkType;
  rotation: number;
  opacity: number;
  markOptions: DashOptions;
  sizeMode: SizeMode;
  sizeConfig: SizeConfig;
  dashLengthMode: DashMode;
  dashLengthConfig: DashMappingConfig;
  dashThicknessMode: DashMode;
  dashThicknessConfig: DashMappingConfig;
  // Field
  fieldValues: Float32Array;
  fieldType: FieldType;
  // Color
  backgroundColor: string;
  colorMode: ColorMappingMode;
  primaryColor: string;
  gradient: GradientStop[];
  paletteStops: string[];
  // Cell gap
  rowGap: number;
  colGap: number;
  // Options
  backgroundMode: 'solid' | 'transparent';
}
```

---

### Coordinate system

Grid is rendered fit-to-canvas centered:
```
baseCellSize = Math.min(widthPx / cols, heightPx / rows)
gridW = cols * baseCellSize
gridH = rows * baseCellSize
offsetX = (widthPx - gridW) / 2
offsetY = (heightPx - gridH) / 2
```

**PNG at scale N**: canvas = `widthPx*N × heightPx*N`, apply `ctx.scale(scale, scale)`
before drawing — all coordinates/sizes/gaps scale automatically.

**SVG**: always uses widthPx × heightPx (vector, inherently scalable).
Cells use `baseCellSize` computed from widthPx/heightPx.

---

### PNG ExportRenderer

`renderToCanvas(cfg: ExportConfig, widthPx: number, heightPx: number, scale: number): HTMLCanvasElement`

1. `canvas.width = widthPx * scale`, `canvas.height = heightPx * scale`
2. `ctx.scale(scale, scale)` — all downstream coords are 1× units
3. If `backgroundMode === 'solid'`: fill full canvas with `cfg.backgroundColor`
4. Compute `baseCellSize`, `offsetX`, `offsetY`
5. Per-cell loop (active only — no inactive stroke in export):
   - Same logic as CanvasRenderer: `resolveSize`, `resolveMapping`, `resolveColor`
   - No animation (static snapshot — `isPlaying` = false)
   - Flow-noise rotation: `fieldVal * 360` when `fieldType === 'flow-noise'`
   - Calls `drawMark(ctx, ...)` — the same pure function as the live renderer
6. Return canvas

PNG download: `canvas.toBlob('image/png')` → object URL → trigger `<a>` download.
Never `toDataURL` (memory spike rule).

---

### SVG Exporter

`exportToSvg(cfg: ExportConfig, widthPx: number, heightPx: number): string`

Builds SVG string — no library. All marks use `transform="translate(cx,cy) rotate(deg)"`
with shape coordinates relative to 0,0. Never bake transforms into coordinates.

Mark → SVG primitive mapping (all 5 current MarkTypes):
- `dot`      → `<circle r="size/2" fill="color" opacity="op" transform="translate(cx,cy)"/>`
- `pixel`    → `<rect x="-h" y="-h" width="size" height="size" fill="color" opacity="op" transform="translate(cx,cy) rotate(rot)"/>`
- `dash`     → `<line x1="-len/2" y1="0" x2="len/2" y2="0" stroke="color" stroke-width="th" stroke-linecap="cap" opacity="op" transform="translate(cx,cy) rotate(rot)"/>`
- `triangle` → `<polygon points="0,-r 0.866r,0.5r -0.866r,0.5r" fill="color" opacity="op" transform="translate(cx,cy) rotate(rot)"/>`
- `diamond`  → `<polygon points="0,-h h,0 0,h -h,0" fill="color" opacity="op" transform="translate(cx,cy) rotate(rot)"/>`

Note: `hexagon` is listed in the spec but not yet in `MarkType` — not implemented here.

SVG download: `new Blob([svgString], { type: 'image/svg+xml' })` → download.

---

### ExportPanel UI

Local state:
- `format: 'svg' | 'png'` — default 'svg'
- `widthPx: number` — default 1500
- `heightPx: number` — computed from grid ratio: `Math.round(1500 * rows / cols)`
- `locked: boolean` — true (aspect ratio locked by default)
- `scale: 1 | 2 | 3 | 4` — default 1 (PNG only)
- `bgMode: 'solid' | 'transparent'` — default 'solid'
- `loading: boolean` — false

Export button handler:
1. `loading = true`
2. `const s = useStore.getState()`
3. `const cells = generateGrid(s.rows, s.cols, 1)` — use cellSize=1, positions are normalized
4. Wait — actually generateGrid produces pixel coordinates. Use a neutral cellSize=1:
   `generateGrid(s.rows, s.cols, 1)` gives nx/ny but x/y in cell units (fine for field)
5. `const fieldValues = computeField(cells, { fieldType, origin, modifiers, flowNoise, attractors })`
6. Build ExportConfig from store state
7. If SVG: `exportToSvg(cfg, widthPx, heightPx)` → blob → download
8. If PNG: `renderToCanvas(cfg, widthPx, heightPx, scale)` → `.toBlob()` → download
9. `loading = false`

Aspect ratio: ratio = `cols / rows`. On width change: `heightPx = Math.round(widthPx / ratio)`.
On height change: `widthPx = Math.round(heightPx * ratio)`.

Preview indicator: `"Output: ${finalW} × ${finalH}px"` where:
- SVG: `finalW = widthPx`, `finalH = heightPx`
- PNG: `finalW = widthPx * scale`, `finalH = heightPx * scale`

---

### Steps

- [ ] **1. Create `src/renderers/export/ExportRenderer.ts`**
      — `ExportConfig` interface, `renderToCanvas()` pure function
- [ ] **2. Create `src/renderers/export/SvgExporter.ts`**
      — `exportToSvg()` pure function, all 5 mark types, no SVG library
- [ ] **3. Replace `src/components/export/ExportPanel.tsx`**
      — full UI: format selector, width/height inputs, lock, bg mode, scale,
        export button with loading state, preview indicator
- [ ] **4. `tsc --noEmit` + `npm test`** — 0 errors, 80/80 tests

---

### Acceptance Checks
- [ ] SVG export downloads a valid .svg file
- [ ] SVG uses correct primitives per mark type
- [ ] SVG transforms are attributes — coordinates not baked in
- [ ] SVG stays crisp at 4000px+ in browser
- [ ] SVG solid background renders correctly
- [ ] SVG transparent background has no background rect
- [ ] PNG export downloads a valid .png file
- [ ] PNG is sharp at 1500px (1×)
- [ ] PNG is sharp at 3000px (2×)
- [ ] PNG is sharp at 6000px (4×)
- [ ] PNG solid background renders correctly
- [ ] PNG transparent background is correctly transparent
- [ ] Scale multiplier correctly scales all coordinates and sizes
- [ ] Cell gap correctly scaled in PNG export
- [ ] Aspect ratio lock correctly recalculates dimensions
- [ ] Export preview shows correct final pixel dimensions
- [ ] Export button shows loading state during render
- [ ] Export section in right panel, not a modal
- [ ] tsc --noEmit passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ untouched

---

## Phase 12: Performance Renderer (PixiJS) — PLAN

### What this phase builds
When `cellCount > PERFORMANCE_THRESHOLD` (10,000), the renderer auto-switches from Canvas 2D to PixiJS (WebGL). The user can also manually toggle via the Renderer Mode indicator. All existing state (grid, marks, field, motion, color, gap) is preserved across switches. The same `drawMark` pure function drives both renderers — PixiJS uses it via offscreen canvas textures.

---

### Architecture decisions

**Dynamic import (CRITICAL)**
- `pixi.js` installed as a regular dep but ONLY imported via `const PIXI = await import('pixi.js')` inside `PixiRenderer.ts` — never at module top-level, never in the main bundle
- `PixiRenderer` class init is async; `CanvasPanel` lazily creates it on first Performance mode activation

**PixiRenderer class** — `src/renderers/performance/PixiRenderer.ts`
- `async init(host: HTMLElement, width: number, height: number)` — awaits `import('pixi.js')`, awaits `app.init(...)`, appends `app.canvas` into host div
- `resize(width: number, height: number)` — calls `app.renderer.resize(...)`
- `updateFrame(cells, activeCells, fieldValues, delayValues, elapsed, state, offsetX, offsetY, svScale, svOffsetX, svOffsetY)` — per-frame sprite update
- `destroy()` — calls `app.destroy(true, { children: true })`, clears all refs

**Viewport**: `app.stage.scale.set(svScale)` + `app.stage.position.set(svOffsetX, svOffsetY)` each frame — sprites live in grid-space coords (no transform math per sprite)

**Texture cache**: `Map<string, Texture>` keyed by `${markType}|${cellSize}|${rotation}|${len}|${thickness}|${cap}` — one offscreen canvas per key, drawn with `drawMark` in white (tinted later), converted to PixiJS Texture. Cache is invalidated when mark-config key changes (checked at start of `updateFrame`).

**Sprite pool**: one `PIXI.Sprite` per cell, created after `app.init`. If cell count grows (grid resize), new sprites are added; if it shrinks, excess sprites are hidden. Pool lives on the stage as children of a `PIXI.Container`.

**Per-frame sprite update (no allocations)**:
- `sprite.visible = activeCells[cell.id] === true`
- `sprite.x = offsetX + col * cellSize`
- `sprite.y = offsetY + row * cellSize`
- `sprite.scale.set(resolvedSize)` — `resolveSize(fieldVal, sizeMode, sizeConfig)` then animation multiplier
- `sprite.rotation = rotation * DEG2RAD` — or `fieldVal * TWO_PI` for flow-noise
- `sprite.alpha = resolvedOpacity * animation factor`
- `sprite.tint = parseInt(resolvedColor.slice(1), 16)` — `resolveColor(...)` for color mapping

**Animation**: same delay/phase/easing formula as Standard renderer — `phase = ((elapsed - delay) / duration) % 1`, `easing = applyEasing(phase, easingType)`, scale/alpha factors per `animationType`

**Cell gap**: sprite positioned at `offsetX + col * cellSize`, mark is drawn at `(cellSize - colGap) / cellSize` scale fraction — same drawable-area logic as Standard renderer

**Renderer switching in CanvasPanel**:
- New `<div ref={pixiHostRef} className="absolute inset-0 pointer-events-none" />` — DOM position: before the standard canvas
- Standard canvas: last in DOM (always on top for pointer events); gets `invisible` Tailwind class in Performance mode (`visibility: hidden` keeps events active)
- `useStore((s) => s.rendererMode)` as React selector — drives canvas visibility class
- `useEffect` subscribes to rendererMode changes:
  - `standard → performance`: create `PixiRenderer`, call `init(pixiHostRef.current, w, h)`, build sprite pool
  - `performance → standard`: call `pixiRenderer.destroy()`, clear ref
- ResizeObserver: also calls `pixiRenderer?.resize(w, h)` when size changes
- rAF loop:
  - Always: update elapsed, update smoothVpRef (deceleration lerp)
  - Standard: call `renderStandard(...)` as before
  - Performance: skip renderStandard; call `pixiRenderer.updateFrame(...)` then `app.renderer.render(app.stage)`

**Renderer indicator** — `RendererIndicator.tsx`:
- Becomes a `<button>` that calls `setRendererMode(current === 'performance' ? 'standard' : 'performance')`
- Shows "⚡ Performance" (amber) or "Standard" (muted)
- Shows `(auto)` sub-label when cellCount > threshold

**Effects in Performance mode**: already handled — `canvasRef.current.style.filter = 'none'` when `rendererMode === 'performance'`. PixiJS canvas not affected by CSS filter. `effectsDisabledForPerf` flag already in store.

---

### Steps

- [ ] **1. `npm install pixi.js`**
- [ ] **2. Create `src/renderers/performance/PixiRenderer.ts`** — async init, texture cache, sprite pool, updateFrame, destroy, resize
- [ ] **3. Update `CanvasPanel.tsx`** — pixiHostRef div, rendererMode selector, switching useEffect, rAF changes, ResizeObserver update
- [ ] **4. Update `RendererIndicator.tsx`** — clickable toggle, amber Performance style, (auto) label
- [ ] **5. `vite build --report`** — confirm `pixi.js` absent from main bundle chunk
- [ ] **6. `tsc --noEmit` + tests** — clean build, 80/80 tests

---

### Acceptance Checks
- [ ] PixiJS absent from main bundle (vite build --report)
- [ ] Auto-switch triggers at cellCount > 10,000
- [ ] Manual toggle via Renderer Mode indicator works
- [ ] Switching preserves all current state (grid, marks, field, motion, color)
- [ ] No visible flash or layout jump on switch
- [ ] 200×200 grid (40k cells) runs at 60fps in Performance mode
- [ ] All 5 mark types render correctly in Performance mode
- [ ] Field-mapped size, rotation, opacity all work
- [ ] Motion animations (pulse, ripple, wave, sweep, glow, spiral) work
- [ ] Cell gap respected in Performance mode
- [ ] Effects disabled in Performance mode with `effectsDisabledForPerf` set
- [ ] Switching back to Standard restores effects
- [ ] Renderer Mode indicator shows correct state at all times
- [ ] PixiJS application destroys cleanly on switch to Standard
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ untouched

---

## Phase 11: Masks from Text and Logo — PLAN

### What this phase builds
Users can stamp a cell activation pattern onto the grid by typing text or uploading an image. The system renders the text/image to an offscreen canvas, samples pixels per cell, and activates the cells that fall within the shape.

### Architecture decisions

- **`src/core/mask.ts`** — two pure-ish functions (use canvas API, no React/DOM):
  - `generateTextMask(text, fontFamily, rows, cols, cellSize, threshold): string[]`
  - `generateImageMask(img: HTMLImageElement, rows, cols, cellSize, threshold, invert): string[]`
  - Both create a `document.createElement('canvas')` sized `cols*cellSize × rows*cellSize`, render to it, read `ImageData`, sample center pixel of each cell
  - Text: black text on white bg, auto-size to fit grid with padding; cell is "in" if luminance < threshold
  - Image: drawn scaled-to-fit; alpha < 128 → skip; cell is "in" if luminance < threshold (or inverted)
  - Return array of `cellId(r, c)` strings

- **Result feeds `activateCells(ids)`** — sets `activeCells` in the grid slice (same as Activate All)
- **Apply modes**: Replace (default), Add, Subtract — three pills above the Apply button
- **No maskedCells involved** — `maskedCells` (the render-layer mask) is a separate system

- **`src/components/controls/MaskControls.tsx`**:
  - Tab selector: **Text** | **Image**
  - Text tab: textarea input, font pills (Sans / Serif / Mono / Display), threshold slider 0..255, Apply button
  - Image tab: file input (`accept="image/*"`), thumbnail preview, threshold slider, Invert toggle, Apply button
  - Apply mode pills: Replace | Add | Subtract
  - Error/loading state handling (file read failure, no text entered)
  - Uses `activateCells`, `activateAll`, `deactivateCells` from store

- **`src/components/controls/ControlsPanel.tsx`** — replace Mask placeholder with `<MaskControls />`
- No new store slices needed — uses existing grid actions
- No new tests (canvas API not available in vitest/jsdom without mocking)

### Steps

- [ ] **1. Implement `src/core/mask.ts`** — `generateTextMask` and `generateImageMask`
- [ ] **2. Create `src/components/controls/MaskControls.tsx`** — Text tab, Image tab, Apply mode, error states
- [ ] **3. Update `src/components/controls/ControlsPanel.tsx`** — wire in `<MaskControls />`
- [ ] **4. `tsc --noEmit` + tests**

### Acceptance Checks
- [ ] Type text, click Apply (Replace) → active cells form the text silhouette
- [ ] Add mode → text cells added to existing active set
- [ ] Subtract mode → text cells removed from existing active set
- [ ] Threshold slider changes which cells are included (visible effect on sparse/dense text)
- [ ] Font changes visibly alter the shape
- [ ] Upload a PNG logo → cells within the logo shape activate
- [ ] Upload a JPEG logo → works (luminance-based, no alpha)
- [ ] Invert toggle flips which side activates
- [ ] Large image on small grid → still works (image scales to fit)
- [ ] Empty text input → Apply is disabled or no-ops
- [ ] `tsc --noEmit` passes
- [ ] All .md files untouched

### Architecture decisions

- `ColorMappingMode` renamed from `'solid' | 'field-gradient' | 'custom'` → `'solid' | 'field-gradient' | 'palette-steps'`
- `paletteStops: string[]` added to color slice (hex array, max 8)
- Effects (`glowEnabled`, `glowStrength`, `blurAmount`) live in the color slice
- `effectsDisabledForPerf: boolean` tracks when performance mode forces effects off
- **CSS filter only** for glow/blur — applied to the canvas element via `useEffect` + subscribe, never set inside rAF
- `resolveColor` is a pure function in `src/core/color.ts` — called per active cell in the render loop
- `drawMark` gains a `color: string` parameter (replaces hardcoded `MARK_COLOR`)
- `renderStandard` gains color config params; uses `backgroundColor` for the background fill
- `CanvasPanel` subscribes to glow/blur/rendererMode to update `canvasRef.current.style.filter`
- Preset `PresetColorConfig` gains optional `paletteStops`, `glowEnabled`, `glowStrength`, `blurAmount` (optional = backward compat)
- Color picker UI: styled native `<input type="color">` + hex text input (no external library)
- Palette stop reorder: up/down buttons (no drag, keep it simple)

### Tasks

- [ ] **1. Extend `src/store/slices/color.ts`** — add `paletteStops`, `glowEnabled`, `glowStrength`, `blurAmount`, `effectsDisabledForPerf`; add new setters; update `colorDefaults`
- [ ] **2. Update `src/store/slices/preset.ts`** — add optional fields to `PresetColorConfig` (`paletteStops?`, `glowEnabled?`, `glowStrength?`, `blurAmount?`)
- [ ] **3. Create `src/core/color.ts`** — `lerpColor(a, b, t)` (RGB lerp), `resolveColor(mode, fieldValue, primaryColor, gradient, paletteStops)` pure functions
- [ ] **4. Update `src/core/marks.ts`** — add `color: string` parameter to `drawMark`, remove hardcoded `MARK_COLOR`
- [ ] **5. Update `src/renderers/standard/CanvasRenderer.ts`** — accept `backgroundColor`, `colorMode`, `primaryColor`, `gradient`, `paletteStops`; call `resolveColor` per active cell; pass color to `drawMark`; use `backgroundColor` for background fill
- [ ] **6. Update `src/store/index.ts`** — add new color setters; update `savePreset` and `loadPreset` to include `paletteStops`, `glowEnabled`, `glowStrength`, `blurAmount`
- [ ] **7. Update `src/components/canvas/CanvasPanel.tsx`** — pass color config to `renderStandard`; add `useEffect` subscribe to update `canvas.style.filter` from glow/blur/rendererMode
- [ ] **8. Create `src/components/controls/ColorControls.tsx`** — mode selector (Solid / Gradient / Palette); primary + background color pickers; gradient start/end; palette stop list (add/remove/reorder); Effects section (glow toggle + strength, blur slider); perf mode warning
- [ ] **9. Update `src/components/controls/ControlsPanel.tsx`** — replace Color placeholder with `<ColorControls />`
- [ ] **10. Run `tsc --noEmit` and verify 80/80 tests**

### Acceptance Checks
- [ ] Solid color mode: all marks render in primary color, background fills correctly
- [ ] Field-gradient mode: smooth RGB color interpolation across the grid
- [ ] Field-gradient responds live to field value changes
- [ ] Palette-steps mode: discrete color bands visible
- [ ] Add/remove/reorder palette stops works
- [ ] Glow visible; strength slider controls intensity
- [ ] Blur visible; amount slider controls softness
- [ ] Glow + blur applied via CSS filter (confirmed in DevTools)
- [ ] Performance mode disables effects with warning message in UI
- [ ] Switching back to Standard mode restores effect values
- [ ] Color controls show/hide correctly per mode
- [ ] tsc --noEmit passes clean
- [ ] 80/80 tests pass
- [ ] No console errors
- [ ] All .md files in root and tasks/ untouched

---

## Completed — Phase 1: Core Grid and Cell Construction ✓

### Architecture decisions made in planning

- **Cell array** lives in `useRef` inside `CanvasPanel` — never React state, never Zustand
- **Active cell state** (sparse map: only active cells stored) lives in Zustand `grid` slice — serialisable for presets
- **rAF loop** runs continuously in `CanvasPanel` via `useEffect`; reads `useStore.getState()` synchronously — no React re-renders from rAF
- **Selection state** (drag rect, pending selection set, drag mode) lives in refs inside `CanvasPanel` — ephemeral, never needs to be persisted
- **Renderer** is a pure function in `src/renderers/standard/CanvasRenderer.ts` — takes (ctx, cells, activeCells, cellSize, gridOffset, selectionRect) and draws — no side effects
- `activateAll` / `invertAll` actions accept `allCellIds: string[]` from the caller (component passes `cellsRef.current.map(c => c.id)`) since the cell array doesn't live in Zustand
- Hit detection: `col = floor((px - offsetX) / cellSize)`, `row = floor((py - offsetY) / cellSize)` — integer math only, no float comparisons

---

### Step 1 — Implement `src/core/grid.ts`
- [ ] Define `Cell` type: `{ id, row, col, x, y, nx, ny }`
  - `id = 'r${row}c${col}'`
  - `x, y` = pixel center of cell relative to grid top-left origin
  - `nx, ny` = normalised 0..1 positions (`col/(cols-1)`, `row/(rows-1)`)
- [ ] `generateGrid(rows, cols, cellSize): Cell[]` — produces flat array, row-major order
- [ ] `getCellAt(px, py, offsetX, offsetY, cellSize, rows, cols): string | null` — hit detection, returns cell id or null
- [ ] Keep `PERFORMANCE_THRESHOLD = 10_000` (already there, do not touch)

### Step 2 — Update `src/store/slices/grid.ts`
- [ ] Add `activeCells: Record<string, boolean>` — sparse map, default `{}`
- [ ] Add actions to `GridSlice`:
  - `setActive(id)` — marks one cell active
  - `setInactive(id)` — marks one cell inactive
  - `toggleCell(id)` — flips one cell
  - `activateCells(ids[])` — batch activate
  - `deactivateCells(ids[])` — batch deactivate
  - `activateAll(allIds[])` — sets all provided ids active
  - `clearAll()` — resets activeCells to `{}`
  - `invertAll(allIds[])` — flips every cell in allIds
- [ ] Wire all new actions into `src/store/index.ts`

### Step 3 — Canvas 2D renderer: `src/renderers/standard/CanvasRenderer.ts`
- [ ] Export type `SelectionRect = { x1, y1, x2, y2 } | null`
- [ ] Export pure function:
  ```ts
  renderStandard(
    ctx: CanvasRenderingContext2D,
    cells: Cell[],
    activeCells: Record<string, boolean>,
    cellSize: number,
    offsetX: number,
    offsetY: number,
    selectionRect: SelectionRect
  ): void
  ```
- [ ] Clear canvas with `clearRect` (never `canvas.width = ...`)
- [ ] Inactive cells: dim stroke only (e.g. `rgba(255,255,255,0.12)`)
- [ ] Active cells: brighter fill + stroke (e.g. `rgba(255,255,255,0.9)` fill)
- [ ] Cells inside selection rect: highlighted outline (e.g. `rgba(99,102,241,0.8)`)
- [ ] Selection rect itself: dashed stroke overlay
- [ ] No object allocation inside the loop — index loop over cells array

### Step 4 — Update `CanvasPanel.tsx`
- [ ] `canvasRef = useRef<HTMLCanvasElement>(null)`
- [ ] `cellsRef = useRef<Cell[]>([])`
- [ ] `rafRef = useRef<number>(0)`
- [ ] `isDraggingRef`, `dragStartRef`, `dragEndRef`, `pendingSelectionRef`, `dragModeRef` — all refs
- [ ] `useEffect` on `[rows, cols, cellSize]`: regenerate cells, clear activeCells, compute offsetX/Y, resize canvas to fill container
- [ ] `useEffect` (mount only): start rAF loop
  - Loop reads `useStore.getState()` for activeCells, cellSize, rows, cols
  - Calls `renderStandard(...)`
  - Never calls React setState
- [ ] Pointer event handlers:
  - `onPointerDown` — record start, detect Shift/Alt modifier, set drag mode
  - `onPointerMove` — update dragEnd, update pendingSelection set
  - `onPointerUp` — if no drag: toggle single cell; if drag: apply pendingSelection to Zustand
- [ ] Canvas fills parent via `w-full h-full` + `useEffect` resize observer or explicit sizing

### Step 5 — `src/components/controls/GridControls.tsx` (new)
- [ ] Rows number input (min 2, max 200) — calls `setRows`
- [ ] Cols number input (min 2, max 200) — calls `setCols`
- [ ] Performance warning: shown when `rows * cols > PERFORMANCE_THRESHOLD`
  - Text: "Large grid — performance renderer will activate above 10,000 cells"
- [ ] Action buttons: Activate All, Clear All, Invert All
  - These call store actions, passing `cellsRef.current.map(c => c.id)` — need a shared ref

### Step 6 — Wire GridControls into ControlsPanel
- [ ] Replace Grid placeholder section with `<GridControls />`
- [ ] Pass `cellsRef` down to GridControls (or expose via a custom hook)

### Step 7 — `tsc --noEmit` + acceptance checks
- [ ] Zero TypeScript errors
- [ ] No console errors in browser
- [ ] All acceptance checks manually verified (see below)

---

### Acceptance Checks
- [ ] Grid renders correctly in the canvas panel
- [ ] Clicking a cell toggles it active/inactive visually
- [ ] Drag selection rectangle appears during drag
- [ ] Activate All, Clear All, Invert All all work
- [ ] Shift+drag adds to selection
- [ ] Alt+drag subtracts from selection
- [ ] Grid size controls regenerate the grid correctly
- [ ] Warning appears when cellCount > PERFORMANCE_THRESHOLD
- [ ] No freehand brush tools exist
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Milestone Status

- [ ] **Milestone 1**: Cell construction + marks + pulse animation (Phases 0–5)
- [ ] **Milestone 2**: Fields + templates + zoom/pan (Phases 6–7)
- [ ] **Milestone 3**: Presets + flow fields + masks (Phases 8–11)
- [ ] **Milestone 4**: Exports static + developer (Phases 12–14)
- [ ] **Milestone 5**: Animated export + formula mode (Phases 15–17)

---

## Backlog

_Tasks identified but not yet scheduled._

---

## Completed Sessions

- Phase 0 — Project Setup and Guardrails ✓
- Phase 1 — Core Grid and Cell Construction ✓
- Phase 2 — Mark Rendering v1 ✓
- Phase 3 — Mark Size System ✓
- Phase 4 — Field Engine v1 ✓
- Phase 5 — Motion Engine v1 ✓

---

## Current Session — Phase 6 Update: Full Input Coverage

### What changed from initial implementation

The first Phase 6 pass wired the viewport transform and basic zoom/pan correctly, but the wheel handler was wrong (zoomed on ALL wheel events instead of discriminating `ctrlKey`). The updated spec adds three more requirements:

1. **Wheel disambiguation** — `ctrlKey === true` → zoom; `ctrlKey === false` → pan
2. **Trackpad two-finger scroll** → pan (1:1 with deltaX/deltaY)
3. **Middle mouse button drag** → pan
4. **Pinch sensitivity** — `deltaMode`-aware so trackpad pinch and ctrl+scroll both feel natural

### Architecture decisions

- **Wheel handler rewrite** — one `onWheel` handler handles everything:
  ```ts
  if (e.ctrlKey) {
    // zoom — pinch OR ctrl+scroll
    let factor: number;
    if (e.deltaMode === 0) {
      // Trackpad pinch (pixel deltas, small) — smooth exponential
      factor = Math.exp(-e.deltaY * 0.003);
    } else {
      // Mouse ctrl+scroll (line/page deltas, large) — fixed step
      factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    }
    applyZoom(vp.scale * factor, mouseX, mouseY);
  } else {
    // Pan — two-finger scroll OR plain mouse scroll
    vp.offsetX -= e.deltaX;
    vp.offsetY -= e.deltaY;
  }
  ```
- **Middle mouse button** — handled in existing `onPointerDown` via `e.button === 1`. Sets `isPanningRef.current = true` same as spacebar pan. `onPointerMove` and `onPointerUp` already handle panning correctly via the ref.
- **`isPanning` React state** — add `const [isPanning, setIsPanning] = useState(false)` for the grabbing cursor. Set to `true` when pan starts (space+drag OR middle button), `false` when pan ends. Keeps cursor responsive without rAF involvement.
- **`e.preventDefault()`** — already called for all wheel events (passive:false listener). This correctly stops browser pinch-zoom and page scroll.
- **No changes to renderer or store** — all changes are in `CanvasPanel.tsx` only.

### Files to modify

| File | Change |
|------|--------|
| `src/components/canvas/CanvasPanel.tsx` | Rewrite wheel handler (ctrlKey discrimination, deltaMode sensitivity), add middle button pan in onPointerDown, add `isPanning` state for cursor |

---

### Step 1 — Rewrite wheel handler in CanvasPanel.tsx

Replace the existing `onWheel` useEffect handler with:
```ts
const onWheel = (e: WheelEvent) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;
  const vp = viewportRef.current;

  if (e.ctrlKey) {
    // Zoom: trackpad pinch (ctrlKey=true, deltaMode=0) or mouse ctrl+wheel
    const factor = e.deltaMode === 0
      ? Math.exp(-e.deltaY * 0.003)   // trackpad pinch — smooth
      : e.deltaY < 0 ? 1.1 : 1 / 1.1; // mouse ctrl+scroll — fixed step
    applyZoom(vp.scale * factor, mouseX, mouseY);
  } else {
    // Pan: trackpad two-finger scroll or plain mouse scroll
    vp.offsetX -= e.deltaX;
    vp.offsetY -= e.deltaY;
  }
};
```

- [ ] `ctrlKey` check is the ONLY zoom/pan discriminator
- [ ] `deltaMode === 0` → exponential smooth factor; else → fixed step
- [ ] No-ctrlKey path pans using both `deltaX` AND `deltaY` (for horizontal two-finger scroll)
- [ ] `preventDefault()` already in place (passive:false listener)

---

### Step 2 — Add middle mouse button pan

In `onPointerDown`, add before spacebar check:
```ts
if (e.button === 1) {
  // Middle mouse button — start pan
  canvasRef.current?.setPointerCapture(e.pointerId);
  isPanningRef.current = true;
  setIsPanning(true);
  panStartScreenRef.current = pos;
  panStartVpRef.current = { offsetX: viewportRef.current.offsetX, offsetY: viewportRef.current.offsetY };
  return;
}
```

- [ ] `e.button === 1` checked before spacebar and before origin-set mode
- [ ] Uses same `isPanningRef` → existing `onPointerMove` and `onPointerUp` handle pan movement automatically

---

### Step 3 — Add `isPanning` state for cursor

- [ ] Add `const [isPanning, setIsPanning] = useState(false)`
- [ ] Set `setIsPanning(true)` when pan starts (spacebar+drag AND middle button)
- [ ] Set `setIsPanning(false)` when pan ends (onPointerUp, onPointerCancel)
- [ ] Cursor logic:
  ```ts
  let cursorClass = 'cursor-crosshair';
  if (isSettingOrigin)      cursorClass = 'cursor-cell ring-1 ring-inset ring-amber-500/40';
  else if (isPanning)       cursorClass = 'cursor-grabbing';
  else if (spaceHeld)       cursorClass = 'cursor-grab';
  ```

---

### Step 4 — TypeScript check

- [ ] `npx tsc --noEmit` — zero errors
- [ ] `npm test` — all 80 tests still pass

---

### Acceptance Checks — Phase 6 (full)

- [ ] Zoom slider zooms correctly centred on canvas centre
- [ ] Mouse ctrl+wheel zoom centres on cursor position
- [ ] Trackpad pinch-to-zoom works smoothly and feels natural
- [ ] Pinch zoom does NOT trigger browser page zoom
- [ ] Spacebar + drag pans smoothly; cursor = grab → grabbing
- [ ] Middle mouse button drag pans correctly; cursor = grabbing
- [ ] Trackpad two-finger scroll pans 1:1 with finger movement (horizontal + vertical)
- [ ] Two-finger scroll does NOT scroll the page
- [ ] Plain mouse wheel (no ctrl) pans vertically
- [ ] Pan and zoom do not interfere with each other
- [ ] Click-to-toggle works correctly after zoom and pan
- [ ] Drag selection works correctly after zoom and pan
- [ ] Custom field origin click works correctly after zoom and pan
- [ ] Reset View returns to 1× at offsetX/Y = 0
- [ ] Fit to Canvas shows the full grid with ~40px padding
- [ ] `tsc --noEmit` clean, `npm test` 80/80

---

## Previous Phase 6 Plan (Completed)

### What this phase builds

A viewport transform system. All canvas draw calls go through `ctx.setTransform(scale, 0, 0, scale, vpOffsetX, vpOffsetY)` each frame. Users can zoom with the scroll wheel (cursor-centred), pan with spacebar+drag, zoom with a slider, reset to 1×, and fit the grid into view. All existing interactions (click-toggle, drag-select, field origin click) map correctly through the transform.

### Architecture decisions

- **Viewport state** — `viewportRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 })` in CanvasPanel. Never React state, never Zustand. rAF reads it synchronously every frame.
- **Display scale** — `const [displayScale, setDisplayScale] = useState(1)` in CanvasPanel. Only updated on user action (slider, wheel, reset, fit). Not from rAF. Used solely to display the zoom % in the overlay and bind the slider.
- **`offsetXRef` / `offsetYRef` unchanged** — these remain the "grid centering offsets". The viewport transform maps grid space → screen space on top.
- **Renderer** — `renderStandard` receives `vpScale, vpOffsetX, vpOffsetY`. Identity clear → setTransform for grid → identity reset before selection rect.
- **Coord mapping** — `toGrid(sx, sy)` inline helper in CanvasPanel. Applied before all hit tests.
- **ViewportControls** — overlay at bottom-left of canvas with slider, `−`/`+`, Fit, Reset.

---

## Current Session — Phase 6: Zoom, Pan, Fit

### What this phase builds

A viewport transform system. All canvas draw calls go through `ctx.setTransform(scale, 0, 0, scale, vpOffsetX, vpOffsetY)` each frame. Users can zoom with the scroll wheel (cursor-centred), pan with spacebar+drag, zoom with a slider, reset to 1×, and fit the grid into view. All existing interactions (click-toggle, drag-select, field origin click) map correctly through the transform.

### Architecture decisions

- **Viewport state** — `viewportRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 })` in CanvasPanel. Never React state, never Zustand. rAF reads it synchronously every frame.
- **Display scale** — `const [displayScale, setDisplayScale] = useState(1)` in CanvasPanel. Only updated on user action (slider, wheel, reset, fit). Not from rAF. Used solely to display the zoom % in the overlay and bind the slider.
- **`offsetXRef` / `offsetYRef` unchanged** — these remain the "grid centering offsets" (computed from `canvas.width`, `cols`, `cellSize`). They are drawn in grid space. The viewport transform then maps grid space → screen space. No need to fold them into the viewport.
- **Renderer change** — `renderStandard` receives 3 new tail params: `vpScale, vpOffsetX, vpOffsetY`. Render sequence:
  1. `ctx.setTransform(1,0,0,1,0,0)` — identity
  2. Fill background and clear (full canvas, screen space)
  3. `ctx.setTransform(vpScale,0,0,vpScale,vpOffsetX,vpOffsetY)` — grid space
  4. Draw all cells
  5. `ctx.setTransform(1,0,0,1,0,0)` — identity again
  6. Draw selection rectangle (screen space — uses raw mouse coords)
- **Coord mapping helper** — `toGrid(sx, sy)` inline in CanvasPanel: `{ x: (sx - vp.offsetX) / vp.scale, y: (sy - vp.offsetY) / vp.scale }`. Applied before every call to `getCellAt`, `getCellsInRect`, and the field-origin click computation. `offsetXRef/Y` are passed through unchanged.
- **Zoom: slider** — range 0.1–10, step 0.01, default 1. Zoom centred on canvas centre. Formula:
  ```
  cx = canvas.width / 2
  cy = canvas.height / 2
  vp.offsetX = cx - (cx - vp.offsetX) * (newScale / vp.scale)
  vp.offsetY = cy - (cy - vp.offsetY) * (newScale / vp.scale)
  vp.scale   = newScale
  ```
- **Zoom: mouse wheel** — `onWheel` on the canvas element. Zoom centred on cursor. Formula:
  ```
  newScale   = clamp(vp.scale * factor, 0.1, 10)  // factor ~1.1 or 0.9
  vp.offsetX = mouseX - (mouseX - vp.offsetX) * (newScale / vp.scale)
  vp.offsetY = mouseY - (mouseY - vp.offsetY) * (newScale / vp.scale)
  vp.scale   = newScale
  ```
  Call `e.preventDefault()` to suppress page scroll.
- **Pan: spacebar + drag** — `isSpaceHeldRef = useRef(false)`. Global `keydown/keyup` listeners on `document`. When spacebar held: `onPointerDown` starts a pan (record mouse position + current vpOffset), `onPointerMove` updates `vp.offsetX/Y`, `onPointerUp` ends pan. Normal drag-select is blocked while spacebar held.
- **Pan cursor** — canvas reads `isSpaceHeldRef.current` via a `useStore`-free React state `[isPanning, setIsPanning]` that is only updated on spacebar down/up. Canvas class switches between `cursor-grab`, `cursor-grabbing`, and `cursor-crosshair`.
- **Reset View** — `vp.scale = 1; vp.offsetX = 0; vp.offsetY = 0; setDisplayScale(1)`.
- **Fit to Canvas** — reads `rows, cols, cellSize` from store; reads `canvas.width/height` from canvasRef; reads current `offsetXRef/Y`. Formula:
  ```ts
  const padding = 40;
  const gridW = cols * cellSize;
  const gridH = rows * cellSize;
  const fitScale = clamp(Math.min((canvas.width - padding*2) / gridW, (canvas.height - padding*2) / gridH), 0.1, 10);
  vp.scale   = fitScale;
  vp.offsetX = canvas.width/2  - (offsetXRef.current + gridW/2) * fitScale;
  vp.offsetY = canvas.height/2 - (offsetYRef.current + gridH/2) * fitScale;
  setDisplayScale(fitScale);
  ```
- **ViewportControls** — new component rendered as an absolute-positioned overlay inside CanvasPanel (bottom-left). Receives: `displayScale, onZoomChange, onReset, onFit` as props. Contains: zoom slider + scale label + Fit + Reset buttons.
- **No new files in `src/core/`** — viewport is a canvas/interaction concern, not a computation engine concern.

### Files to create / modify

| File | Change |
|------|--------|
| `src/components/canvas/ViewportControls.tsx` | NEW — zoom slider, scale label, Fit, Reset |
| `src/components/canvas/CanvasPanel.tsx` | viewport ref, display state, pan/zoom handlers, wheel event, spacebar listeners, coord mapping, fit/reset functions, pass vp to renderer |
| `src/renderers/standard/CanvasRenderer.ts` | Add `vpScale, vpOffsetX, vpOffsetY` params; identity clear; setTransform for grid; identity reset before selection rect |

---

### Step 1 — Update `src/renderers/standard/CanvasRenderer.ts`

Add 3 new tail params:
```ts
vpScale: number,
vpOffsetX: number,
vpOffsetY: number,
```

New render sequence:
```ts
// 1. Identity — clear full canvas
ctx.setTransform(1, 0, 0, 1, 0, 0);
ctx.fillStyle = COLOR_BG;
ctx.fillRect(0, 0, canvas.width, canvas.height);

// 2. Viewport transform — grid drawing
ctx.setTransform(vpScale, 0, 0, vpScale, vpOffsetX, vpOffsetY);

// ... all cell drawing (inactive, pending, active) — unchanged ...

// 3. Identity — screen-space overlays
ctx.setTransform(1, 0, 0, 1, 0, 0);

// ... selection rectangle — uses raw screen coords, unchanged ...
```

- [ ] Background fill and clearRect move before setTransform (step 1)
- [ ] Cell drawing loop unchanged — still uses `offsetX + cell.col * cellSize` etc.
- [ ] Selection rect drawing unchanged — uses raw screen mouse coords
- [ ] No allocation changes

---

### Step 2 — Update `src/components/canvas/CanvasPanel.tsx`

**New refs and state:**
```ts
const viewportRef = useRef({ scale: 1, offsetX: 0, offsetY: 0 });
const isSpaceHeldRef = useRef(false);
const panStartScreenRef = useRef({ x: 0, y: 0 });
const panStartVpRef = useRef({ offsetX: 0, offsetY: 0 });
const [displayScale, setDisplayScale] = useState(1);
const [spaceHeld, setSpaceHeld] = useState(false); // cursor only
```

**Coord mapping helper** (inline function, defined inside component):
```ts
function toGrid(sx: number, sy: number) {
  const vp = viewportRef.current;
  return { x: (sx - vp.offsetX) / vp.scale, y: (sy - vp.offsetY) / vp.scale };
}
```

**Zoom helpers** (inline):
```ts
function applyZoom(newScale: number, pivotX: number, pivotY: number) {
  const vp = viewportRef.current;
  const clamped = Math.max(0.1, Math.min(10, newScale));
  vp.offsetX = pivotX - (pivotX - vp.offsetX) * (clamped / vp.scale);
  vp.offsetY = pivotY - (pivotY - vp.offsetY) * (clamped / vp.scale);
  vp.scale = clamped;
  setDisplayScale(clamped);
}
```

**rAF loop change** — pass viewport to renderStandard:
```ts
const { scale, offsetX: vpOX, offsetY: vpOY } = viewportRef.current;
renderStandard(...existingParams, scale, vpOX, vpOY);
```

**Pointer handler changes:**
- `toGrid(pos.x, pos.y)` before all hit tests
- In `onPointerDown`: check `isSpaceHeldRef.current` first — if true, start pan (record screen pos + vp offsets), return early (skip cell toggle setup)
- In `onPointerMove`: if panning (spacebar + drag active), update vp.offsetX/Y from delta; else normal drag-select
- `updatePending`: map start and end to grid space before calling getCellsInRect
- Field origin click: already uses `(pos.x - offsetX) / (cols * cellSize)` — needs to use grid-space pos instead: `(toGrid(pos.x, pos.y).x - offsetXRef.current) / (cols * cellSize)` etc.

**Wheel event:**
```ts
function onWheel(e: React.WheelEvent<HTMLCanvasElement>) {
  e.preventDefault();
  const pos = getCanvasPos(e as unknown as React.PointerEvent<HTMLCanvasElement>);
  // Actually use e.clientX/Y minus rect
  const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
  applyZoom(viewportRef.current.scale * factor, pos.x, pos.y);
}
```

**Spacebar global listeners** (in useEffect):
```ts
useEffect(() => {
  const down = (e: KeyboardEvent) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      isSpaceHeldRef.current = true;
      setSpaceHeld(true);
    }
  };
  const up = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      isSpaceHeldRef.current = false;
      setSpaceHeld(false);
    }
  };
  document.addEventListener('keydown', down);
  document.addEventListener('keyup', up);
  return () => { document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); };
}, []);
```

**Reset and Fit functions** (passed as props to ViewportControls):
```ts
function handleReset() {
  const vp = viewportRef.current;
  vp.scale = 1; vp.offsetX = 0; vp.offsetY = 0;
  setDisplayScale(1);
}
function handleFit() {
  const canvas = canvasRef.current;
  if (!canvas) return;
  const { rows, cols, cellSize } = useStore.getState();
  const padding = 40;
  const gridW = cols * cellSize;
  const gridH = rows * cellSize;
  const fitScale = Math.max(0.1, Math.min(10, Math.min(
    (canvas.width  - padding * 2) / gridW,
    (canvas.height - padding * 2) / gridH,
  )));
  const vp = viewportRef.current;
  vp.scale   = fitScale;
  vp.offsetX = canvas.width  / 2 - (offsetXRef.current + gridW / 2) * fitScale;
  vp.offsetY = canvas.height / 2 - (offsetYRef.current + gridH / 2) * fitScale;
  setDisplayScale(fitScale);
}
```

**Canvas element:**
- Add `onWheel={onWheel}` (needs `passive: false` — use `{ passive: false }` workaround via useEffect or `style={{ touchAction: 'none' }}` is already set)
- Cursor class: `spaceHeld ? (isDraggingRef.current ? 'cursor-grabbing' : 'cursor-grab') : (isSettingOrigin ? 'cursor-cell ...' : 'cursor-crosshair')`

**Note on onWheel passive:** React synthetic `onWheel` is passive by default in some environments. To call `e.preventDefault()` reliably, attach the wheel listener manually in a useEffect with `{ passive: false }`.

- [ ] `viewportRef` initialised to `{ scale: 1, offsetX: 0, offsetY: 0 }`
- [ ] `displayScale` state initialised to 1
- [ ] `spaceHeld` state initialised to false
- [ ] All existing pointer coords wrapped through `toGrid` before hit tests
- [ ] Wheel listener attached via useEffect with `{ passive: false }`
- [ ] Space listeners attached via useEffect on document
- [ ] Pan does not interfere with drag-select when spacebar not held
- [ ] `handleReset` and `handleFit` read store state directly (not inside rAF)

---

### Step 3 — Create `src/components/canvas/ViewportControls.tsx`

Props:
```ts
interface Props {
  displayScale: number;
  onZoomChange: (scale: number) => void; // slider changes zoom centred on canvas centre
  onReset: () => void;
  onFit: () => void;
}
```

Layout (absolute overlay, bottom-left of canvas):
```
┌─────────────────────────────────────┐
│  [−]  [slider 0.1–10]  [+]  100%   │
│               [Fit]  [Reset View]   │
└─────────────────────────────────────┘
```

- Scale label: `${Math.round(displayScale * 100)}%`
- Slider: `min=0.1 max=10 step=0.01` — calls `onZoomChange`
- `[−]`: `onZoomChange(displayScale / 1.25)`
- `[+]`: `onZoomChange(displayScale * 1.25)`
- `[Fit]`: calls `onFit`
- `[Reset View]`: calls `onReset`
- Positioned: `absolute bottom-3 left-3` with `pointer-events-auto` (rest of canvas is passthrough)
- Style: `bg-black/60 border border-white/10 rounded px-3 py-2 flex items-center gap-2`

---

### Step 4 — Wire ViewportControls in CanvasPanel

In CanvasPanel JSX:
```tsx
<ViewportControls
  displayScale={displayScale}
  onZoomChange={(s) => applyZoom(s, canvas.width/2, canvas.height/2)}
  onReset={handleReset}
  onFit={handleFit}
/>
```

Place it after `<RendererIndicator />` and before `<canvas .../>` (all inside the container div).

---

### Step 5 — TypeScript check

- [ ] `npx tsc --noEmit` — zero errors
- [ ] `npm test` — all 80 tests still pass (no core changes)

---

### Acceptance Checks — Phase 6

- [ ] Zoom slider zooms the grid in and out
- [ ] Zoom is centred correctly (grid doesn't jump when zooming via slider)
- [ ] Mouse wheel zoom works and centres on cursor position
- [ ] Spacebar + drag pans the canvas smoothly
- [ ] Pan cursor changes to grab/grabbing while spacebar is held
- [ ] Normal click-to-toggle still works after zooming and panning
- [ ] Drag selection still works correctly after zooming and panning
- [ ] Custom field origin click still works after zooming and panning
- [ ] Reset View returns to scale 1× at offsetX/Y = 0
- [ ] Fit to Canvas makes the full grid visible with ~40px padding
- [ ] All .md files in root and tasks/ are untouched
- [ ] `tsc --noEmit` clean
- [ ] `npm test` — all 80 pass

---

## Current Session — Phase 5: Motion Engine v1

### What this phase builds

A field-driven animation system. Every active cell oscillates independently, with its phase offset determined by its precomputed field value. Six animation types control *what* property is animated and *how* the waveform is shaped. Jitter adds per-cell randomness. The rAF loop already runs; this phase adds the time/math layer on top.

### Architecture decisions

- **`src/core/motion.ts`** (new pure module): types + `applyEasing` + `computeDelays`. No React, no DOM, no store. The slice re-exports types.
- **`AnimationType`** additions: add `'glow'` and `'spiral'` to existing `'pulse' | 'wave' | 'ripple' | 'sweep' | 'none'`. Slice already has the other four.
- **`jitter: number`** (0..1) added to motion slice: scales random per-cell phase offsets stored in `jitterValuesRef` inside CanvasPanel.
- **`delayValuesRef = useRef<Float32Array>`** in CanvasPanel: per-cell combined delay (`field[i] * delayStep + jitterValues[i] * jitter`). Recomputed whenever field values, delayStep, or jitter slider changes. Read every frame, never written inside rAF.
- **`randomValuesRef = useRef<Float32Array>`** in CanvasPanel: frozen random values (0..1) per cell, regenerated only on grid change (new cell count). These are the raw "seed" values scaled by `jitter` each time delay is recomputed.
- **`elapsedRef = useRef(0)`, `lastTimeRef = useRef(0)`**: animation clock using `performance.now()` delta accumulation. Pausing freezes `elapsedRef`; resuming picks up from current value.
- **Zero allocation in rAF**: all per-cell math (`sin`, `mod`, `applyEasing`) done inline as scalar ops. No new objects or arrays inside the loop. `delayValuesRef` is read-only inside rAF.
- **Renderer change**: add `isPlaying`, `elapsed`, `duration`, `animationType`, `amplitude`, `easing`, `delayValues` params to `renderStandard`. When `isPlaying === false`, render all active cells at full size/opacity (current behavior). When playing, modulate `resolvedSize` by `scaleMult` and `drawMark` opacity by `opacityMult` computed inline.
- **Canvas-side animation math** (no DOM transitions, no CSS): the scale/opacity multipliers are applied during `drawMark` calls. CLAUDE.md "transform/opacity only" rule applies to CSS DOM animation — canvas draw is already compliant.
- **`none` type**: isPlaying is a no-op visually — cells draw normally. Allows play/pause to be wired without visible change until a type is chosen.

### Animation types — waveform mapping

`phase` = `(((elapsed / duration) - delay[i]) % 1 + 1) % 1` → always 0..1 within one cycle.
`t` = `applyEasing(phase, easing)` → eased 0..1.

| Type    | scaleMult                               | opacityMult |
|---------|-----------------------------------------|-------------|
| none    | 1                                       | 1           |
| pulse   | `1 + amplitude * sin(t * 2π) * 0.5`    | 1           |
| wave    | `1 + amplitude * (t * 2 - 1) * 0.5`    | 1 (triangle)|
| ripple  | `1 + amplitude * sin(t * 4π) * e^(-2t)`| 1           |
| sweep   | `t < 0.5 ? 1 + amplitude * 0.5 : 1 - amplitude * 0.5` | 1 |
| glow    | 1                                       | `0.2 + 0.8 * sin(t * π)` |
| spiral  | `1 + amplitude * sin(t * 2π) * 0.5`    | 1 (same as pulse; the spiral *pattern* comes from using a spiral field) |

*(Clamp scaleMult to min 0.05 so mark never disappears entirely.)*

### Files to create / modify

| File | Change |
|------|--------|
| `src/core/motion.ts` | Implement types + `applyEasing` + `computeDelays` |
| `src/core/motion.test.ts` | NEW — Vitest unit tests |
| `src/store/slices/motion.ts` | Add `'glow'` `'spiral'` to AnimationType, add `jitter`, re-export types from core |
| `src/store/index.ts` | Wire `setJitter` |
| `src/renderers/standard/CanvasRenderer.ts` | Add animation params + inline waveform math |
| `src/components/canvas/CanvasPanel.tsx` | Add randomValuesRef, delayValuesRef, clock refs, subscribe for delay recompute, rAF clock update, pass anim params |
| `src/components/controls/MotionControls.tsx` | NEW |
| `src/components/controls/ControlsPanel.tsx` | Replace "Phase 5" placeholder with `<MotionControls />` |

---

### Step 1 — Implement `src/core/motion.ts`

Types (move AnimationType and EasingType here; slice re-exports):
```ts
export type AnimationType = 'none' | 'pulse' | 'wave' | 'ripple' | 'sweep' | 'glow' | 'spiral';
export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
```

Functions:
```ts
/** Map a 0..1 progress value through an easing curve. Pure, no allocation. */
export function applyEasing(t: number, easing: EasingType): number;

/**
 * Compute per-cell delay values from field + jitter.
 * delay[i] = fieldValues[i] * delayStep + randomValues[i] * jitter
 * Returns a NEW Float32Array (called only on config change, not in rAF).
 */
export function computeDelays(
  fieldValues: Float32Array,
  randomValues: Float32Array,
  delayStep: number,
  jitter: number,
): Float32Array;
```

- [ ] `applyEasing`: linear (identity), ease-in (`t²`), ease-out (`1-(1-t)²`), ease-in-out (cubic S-curve)
- [ ] `computeDelays`: indexed loop, no `.forEach`, returns new `Float32Array(n)`
- [ ] No imports from React/store/DOM

---

### Step 2 — Write `src/core/motion.test.ts`

- [ ] `applyEasing('linear', 0.5)` → 0.5
- [ ] `applyEasing('ease-in', 0)` → 0; `applyEasing('ease-in', 1)` → 1
- [ ] `applyEasing('ease-out', 0)` → 0; `applyEasing('ease-out', 1)` → 1
- [ ] `applyEasing('ease-in-out', 0.5)` → 0.5 (symmetric)
- [ ] `applyEasing` — all types: output in [0,1] for all inputs in [0,1]
- [ ] `computeDelays` with delayStep=0, jitter=0 → all zeros
- [ ] `computeDelays` with delayStep=1, jitter=0 → mirrors fieldValues
- [ ] `computeDelays` with delayStep=0, jitter=1 → mirrors randomValues
- [ ] `computeDelays` output length = min(fieldValues.length, randomValues.length)
- [ ] Mixed: spot-check one value = fieldValues[i] * delayStep + randomValues[i] * jitter
- [ ] Target: ~20 tests total

---

### Step 3 — Update `src/store/slices/motion.ts`

- [ ] Move AnimationType and EasingType source-of-truth to `../../core/motion`; slice re-exports them
- [ ] Add `'glow'` and `'spiral'` to AnimationType (already in core)
- [ ] Add `jitter: number` to `MotionSlice` (default 0)
- [ ] Add `setJitter: (jitter: number) => void` to `MotionSlice`
- [ ] Update `motionDefaults`: add `jitter: 0`

---

### Step 4 — Wire `setJitter` in `src/store/index.ts`

- [ ] `setJitter: (jitter) => set({ jitter })`

---

### Step 5 — Update `src/renderers/standard/CanvasRenderer.ts`

Add animation params at end of `renderStandard` signature:
```ts
// Animation
isPlaying: boolean,
elapsed: number,
duration: number,
animationType: AnimationType,
amplitude: number,
easing: EasingType,
delayValues: Float32Array,
```

In the active-cell branch (when `isPlaying === true && animationType !== 'none'`):
```ts
const delay = i < delayValues.length ? delayValues[i] : 0;
const phase = (((elapsed / duration) - delay) % 1 + 1) % 1;
const t = applyEasing(phase, easing);
// compute scaleMult and opacityMult inline using switch(animationType)
// clamp scaleMult to 0.05..2.0
const animSize = Math.max(1, resolvedSize * scaleMult);
// pass opacityMult into drawMark's opacity arg
drawMark(ctx, markType, cx + s/2, cy + s/2, animSize, rotation, opacity * opacityMult, _scratchDash);
```

When `isPlaying === false` or `animationType === 'none'`: existing draw call unchanged.

- [ ] Import `AnimationType`, `EasingType`, `applyEasing` from `../../core/motion`
- [ ] No new allocations inside the loop

---

### Step 6 — Update `src/components/canvas/CanvasPanel.tsx`

New refs:
```ts
const randomValuesRef  = useRef<Float32Array>(new Float32Array(0));
const delayValuesRef   = useRef<Float32Array>(new Float32Array(0));
const elapsedRef       = useRef(0);
const lastTimeRef      = useRef(0);
```

Changes:
- [ ] In grid regenerate: rebuild `randomValuesRef` with `Math.random()` per cell (no allocation rule: this is init, not rAF)
- [ ] After building randomValues, call `recomputeDelays()` (new helper, mirrors `recomputeField()`)
- [ ] `recomputeDelays()`: reads store for `delayStep`, `jitter`; calls `computeDelays(fieldValuesRef.current, randomValuesRef.current, delayStep, jitter)`; writes to `delayValuesRef.current`
- [ ] Add subscribe for delay recompute: watch `${delayStep}|${jitter}` string key — call `recomputeDelays()`
- [ ] Also call `recomputeDelays()` at end of existing field-config subscribe (field change → field values change → delays change)
- [ ] In rAF loop:
  ```ts
  const { isPlaying, animationType, duration, amplitude, easing } = useStore.getState();
  const now = performance.now() / 1000;
  if (isPlaying) elapsedRef.current += now - lastTimeRef.current;
  lastTimeRef.current = now;
  ```
- [ ] Pass the 7 new animation params to `renderStandard`

---

### Step 7 — Create `src/components/controls/MotionControls.tsx`

Reuse `ControlLabel`, `PillButton` pattern from FieldControls.

UI structure:
```
ANIMATION TYPE
[ None ] [ Pulse ] [ Ripple ] [ Sweep ] [ Wave ] [ Glow ] [ Spiral ]

[▶ Play]  (or [⏸ Pause] when playing)

DURATION         1.0 s
[—————————————]   (0.1..5.0, step 0.1)

DELAY STEP       0.05
[—————————————]   (0..0.5, step 0.01)

EASING
[ Linear ] [ Ease In ] [ Ease Out ] [ Ease In/Out ]

AMPLITUDE        1.0
[—————————————]   (0..1, step 0.01)

JITTER           0.0
[—————————————]   (0..1, step 0.01)
```

- [ ] Play/Pause button: full-width, calls `setIsPlaying(!isPlaying)`. Label: "Play" when stopped, "Pause" when playing. Active style on Pause.
- [ ] All sliders show current value as `tabular-nums` text
- [ ] Fine-grained `useStore` selectors per field

---

### Step 8 — Wire into `src/components/controls/ControlsPanel.tsx`

- [ ] `import { MotionControls } from './MotionControls'`
- [ ] Replace `<div className="text-xs text-white/20 italic">Phase 5</div>` with `<MotionControls />`

---

### Step 9 — TypeScript + tests

- [ ] `npx tsc --noEmit` — zero errors
- [ ] `npm test` — all tests pass (62 existing + new motion tests)

---

### Acceptance Checks — Phase 5

- [ ] `none` type: play/pause has no visual effect
- [ ] `pulse` type: active cells visibly oscillate in size
- [ ] `wave` type: wave-like sweep across grid (directional field looks best)
- [ ] `ripple` type: ripple pattern from radial field origin
- [ ] `sweep` type: cells flip on/off in a sweep pattern
- [ ] `glow` type: opacity pulses, size stays fixed
- [ ] `spiral` type: same waveform as pulse (spiral pattern driven by field choice)
- [ ] Field origin changes → delay pattern visually shifts
- [ ] Delay step slider changes → ripple speed visibly changes
- [ ] Amplitude slider affects intensity
- [ ] Jitter slider adds visible randomness to timing
- [ ] Play/Pause actually stops/resumes animation
- [ ] Pause then resume: animation continues from paused position (no jump)
- [ ] All 4 easing types produce visually distinct curves
- [ ] No frame-rate drop at 20×20 grid (standard renderer)
- [ ] `tsc --noEmit` clean, `npm test` all pass

---

## Current Session — Phase 4: Field Engine v1

### Architecture decisions

- **`computeField` is pure**: `computeField(cells: Cell[], config: FieldConfig): Float32Array` — no React, no DOM, no store. Called only on config/grid change, never inside rAF.
- **Output: `Float32Array`** indexed by cell position (same order as `cells[]`). Passed as a param to `renderStandard`. rAF reads from a `fieldValuesRef`.
- **Types in `field.ts`**: `FieldType`, `FieldOrigin`, `FieldModifiers`, `FieldConfig` all defined in `src/core/field.ts`. The existing slice re-exports them (same pattern as marks/size).
- **`FieldType` additions**: Add `'radial-tangent'` (perpendicular angle) to existing 8 types.
- **`FieldModifiers` additions**: Add `clampEnabled: boolean` so clamp can be toggled on/off independently of clampMin/Max values.
- **Normalisation strategy**: Distance fields (manhattan, euclidean, chebyshev) are two-pass: compute raw → find min/max → normalise. Directional fields use `nx`/`ny` directly (already 0..1). Radial angle/tangent use `atan2` normalised to 0..1 via formula — no min/max pass needed.
- **Field value storage**: `fieldValuesRef = useRef<Float32Array>(new Float32Array(0))` in `CanvasPanel`. Recomputed in two subscribe callbacks:
  1. Grid subscribe (already exists): after `regenerate()`, also recomputes field values
  2. New field subscribe: watches for field config changes, recomputes from current `cellsRef.current`
- **Subscribe key**: primitive string join — e.g. `${fieldType}|${origin.x}|${origin.y}|${invert}|${clampEnabled}|${clampMin}|${clampMax}|${quantize}`. Avoids JSON.stringify.
- **Renderer change**: Remove `stubField`. Add `fieldValues: Float32Array` param to `renderStandard`. `fieldVal = i < fieldValues.length ? fieldValues[i] : 0`.
- **`setOriginMode` in store**: `setOriginMode: boolean` in field slice. When true, next canvas click sets origin instead of toggling cells. One-shot: resets to false after origin is set.
- **Canvas cursor**: `CanvasPanel` reads `setOriginMode` from store with a selector (fine-grained, causes re-render only on mode change). When true, canvas uses `cursor-crosshair` with additional visual cue via a portal or overlay div.
- **Modifier application order**: raw field → invert → clamp+renormalise → quantize.
- **Edge case**: if all raw field values are equal (e.g. 1×1 grid, or constant field), set all to 0.5 rather than dividing by 0.
- **`FieldConfig` type**: `{ fieldType: FieldType; origin: FieldOrigin; modifiers: FieldModifiers }` — direct union of existing slice state.

### Files to create / modify

| File | Change |
|------|--------|
| `src/core/field.ts` | Implement all types + `computeField` |
| `src/core/field.test.ts` | NEW — Vitest unit tests |
| `src/store/slices/field.ts` | Move types to `field.ts`, add `'radial-tangent'`, `clampEnabled`, `setOriginMode` + action |
| `src/store/index.ts` | Wire `setSetOriginMode` action |
| `src/renderers/standard/CanvasRenderer.ts` | Replace `stubField` with `fieldValues: Float32Array` param |
| `src/components/canvas/CanvasPanel.tsx` | Add `fieldValuesRef`, two subscribes, origin-click mode, pass `fieldValues` to renderer |
| `src/components/controls/FieldControls.tsx` | NEW — type selector, origin presets + custom, modifiers |
| `src/components/controls/ControlsPanel.tsx` | Replace "Phase 4" placeholder with `<FieldControls />` |

---

### Step 1 — Implement `src/core/field.ts`

Types (move here from slice, slice re-exports):
```ts
export type FieldType =
  | 'distance-euclidean' | 'distance-manhattan' | 'distance-chebyshev'
  | 'directional-row' | 'directional-col' | 'directional-diagonal'
  | 'radial-distance' | 'radial-angle' | 'radial-tangent';  // 'radial-tangent' is NEW

export interface FieldOrigin { x: number; y: number; }  // normalised 0..1

export interface FieldModifiers {
  invert: boolean;
  clampEnabled: boolean;   // NEW — default false
  clampMin: number;        // default 0
  clampMax: number;        // default 1
  quantize: number;        // 0 = off; > 0 = number of steps
}

export interface FieldConfig {
  fieldType: FieldType;
  origin: FieldOrigin;
  modifiers: FieldModifiers;
}
```

`computeField(cells: Cell[], config: FieldConfig): Float32Array`:
- Output: `Float32Array` of length `cells.length`, values strictly in [0, 1]
- All loops: indexed `for (let i = 0; i < cells.length; i++)` — no `.forEach`

**Base field computation:**
- `distance-euclidean`: `raw[i] = sqrt((nx-ox)²+(ny-oy)²)` → two-pass normalise
- `distance-manhattan`: `raw[i] = |nx-ox| + |ny-oy|` → two-pass normalise
- `distance-chebyshev`: `raw[i] = max(|nx-ox|, |ny-oy|)` → two-pass normalise
- `directional-row`: `out[i] = cell.ny` (no normalise pass needed)
- `directional-col`: `out[i] = cell.nx`
- `directional-diagonal`: `out[i] = (cell.nx + cell.ny) / 2`
- `radial-distance`: same as `distance-euclidean` (two-pass normalise)
- `radial-angle`: `out[i] = (atan2(ny-oy, nx-ox) + π) / (2π)` — already 0..1
- `radial-tangent`: `out[i] = (atan2(ny-oy, nx-ox) + π/2 + 2π) % (2π) / (2π)` — already 0..1

**Two-pass normalise helper** (inline, no alloc):
```
min = Infinity, max = -Infinity → scan → if (max - min < 1e-10) set all to 0.5 → else normalise
```

**Modifier application** (applied in order):
1. `invert`: `v = 1 - v`
2. `clampEnabled`: `v = clamp(v, clampMin, clampMax)`, then `v = (v - clampMin) / (clampMax - clampMin)` (guard against min===max → 0.5)
3. `quantize > 0`: `v = Math.floor(v * quantize) / quantize`

- [ ] Function is pure — no side effects, no imports from React/store
- [ ] No object allocation inside the loops

---

### Step 2 — Write `src/core/field.test.ts`

Helper: `makeGrid(rows, cols)` — creates a Cell array with nx/ny.

- [ ] All 9 field types: every output value is in `[0, 1]`
- [ ] `distance-euclidean` at center origin: center cells have value ≈ 0, corners ≈ 1
- [ ] `distance-manhattan` differs from euclidean (different distribution)
- [ ] `distance-chebyshev` differs from both (verify spot values)
- [ ] `directional-row`: top row = 0, bottom row = 1 (for 1-col grid)
- [ ] `directional-col`: left col = 0, right col = 1 (for 1-row grid)
- [ ] `directional-diagonal`: top-left = 0, bottom-right = 1
- [ ] `radial-angle`: returns values in [0, 1]; wraps continuously around origin
- [ ] `radial-tangent`: values in [0, 1]; perpendicular pattern to radial-angle
- [ ] Invert: `computeField(_, { ..., modifiers: { invert: true } })[i] ≈ 1 - noInvert[i]`
- [ ] Clamp: all outputs within [clampMin, clampMax] before renorm; after renorm in [0, 1]
- [ ] Quantize steps=4: output values are 0, 0.25, 0.5, 0.75 only
- [ ] 1×1 grid: returns [0.5] (edge case, no division by zero)

---

### Step 3 — Update `src/store/slices/field.ts`

- [ ] Import and re-export all types from `../../core/field` (same pattern as marks.ts)
- [ ] Add `'radial-tangent'` to `FieldType` re-export (already in `field.ts`)
- [ ] Add `clampEnabled: boolean` to `FieldModifiers` (default `false`)
- [ ] Add `setOriginMode: boolean` + `setSetOriginMode(active: boolean): void` to `FieldSlice`
- [ ] Update `fieldDefaults`:
  - `modifiers.clampEnabled: false`
  - `setOriginMode: false`

---

### Step 4 — Wire new action in `src/store/index.ts`

- [ ] `setSetOriginMode: (setOriginMode) => set({ setOriginMode })`

---

### Step 5 — Update `src/renderers/standard/CanvasRenderer.ts`

- [ ] Remove `stubField` function
- [ ] Add `fieldValues: Float32Array` as a new param (before the size params)
- [ ] In active-cell loop: `const fieldVal = i < fieldValues.length ? fieldValues[i] : 0`
- [ ] All other logic unchanged

---

### Step 6 — Update `src/components/canvas/CanvasPanel.tsx`

- [ ] Add `fieldValuesRef = useRef<Float32Array>(new Float32Array(0))`
- [ ] Define `recomputeField()` helper (reads from store, uses `cellsRef.current`, writes to `fieldValuesRef.current`)
- [ ] Update grid subscribe: after `regenerate()`, call `recomputeField()`
- [ ] Add field subscribe: watches `fieldType|origin.x|origin.y|modifiers.*` — calls `recomputeField()` on change
- [ ] Update rAF `loop`: pass `fieldValuesRef.current` to `renderStandard`
- [ ] Handle `setOriginMode` in `onPointerDown`:
  - If `useStore.getState().setOriginMode === true`:
    - Compute `nx = (pos.x - offsetXRef.current) / (cols * cellSize)`, clamp to [0,1]
    - Compute `ny = (pos.y - offsetYRef.current) / (rows * cellSize)`, clamp to [0,1]
    - Call `store.setOrigin({ x: nx, y: ny })` and `store.setSetOriginMode(false)`
    - Return early (do not proceed with cell toggle)
- [ ] Read `setOriginMode` with a React selector for cursor styling:
  ```tsx
  const isSettingOrigin = useStore((s) => s.setOriginMode);
  // canvas className: `cursor-crosshair ${isSettingOrigin ? 'ring-2 ring-indigo-500' : ''}`
  ```

---

### Step 7 — Create `src/components/controls/FieldControls.tsx`

UI structure:

**Field type selector** (grouped):
```
[ Euclidean ] [ Manhattan ] [ Chebyshev ]   ← Distance group
[ Row ]       [ Column ]   [ Diagonal ]     ← Directional group
[ Distance ]  [ Angle ]    [ Tangent ]      ← Radial group
```
Group labels in `text-[10px] uppercase text-white/25` above each row.

**Origin section**:
- Preset buttons: 5 compact buttons — Center | TL | TR | BL | BR
  Each calls `setOrigin({ x, y })`
- "Set Custom" button: calls `setSetOriginMode(true)`. While active: highlighted amber border, label changes to "Click canvas…"

**Modifiers section**:
- Invert: toggle pill button
- Clamp: toggle pill button — when on, shows two sliders:
  - Min: 0..1 step 0.01
  - Max: 0..1 step 0.01
- Quantize: number input (min=0, max=32, step=1; value=0 means off; label shows "Off" when 0, else "N bands")

- [ ] Fine-grained store selectors — no unnecessary re-renders
- [ ] Consistent label/pill style

---

### Step 8 — Update `src/components/controls/ControlsPanel.tsx`

- [ ] Import `FieldControls`
- [ ] Replace `<div className="text-xs …">Phase 4</div>` with `<FieldControls />`

---

### Step 9 — TypeScript + tests

- [ ] `npx tsc --noEmit` — zero errors
- [ ] `npm test` — all tests pass (31 existing + new field tests)

---

### Acceptance Checks — Phase 4

- [ ] Changing field type visibly changes size distribution on canvas
- [ ] Manhattan, Euclidean, Chebyshev look visually distinct
- [ ] Row, column, diagonal sweeps propagate in the correct direction
- [ ] Radial distance field radiates from origin
- [ ] Angle field produces a rotational gradient
- [ ] Tangent field produces a perpendicular-to-radial gradient
- [ ] Center origin produces symmetric radial pattern
- [ ] Custom origin: clicking "Set Custom" then clicking canvas sets origin correctly
- [ ] Invert modifier flips field visually
- [ ] Clamp modifier constrains range correctly
- [ ] Quantize produces visible stepped bands
- [ ] All field values strictly 0..1 (unit tests verify)
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 7: Templates

### Architecture decisions

- `TEMPLATES` array lives in `src/store/slices/template.ts` alongside type definitions — no separate data file
- `loadTemplate(id)` in `store/index.ts` performs a single atomic `set({...})` covering every domain slice (grid, marks, field, motion, color, mask) — one call, zero intermediate renders
- Template selector is a **fullscreen overlay** triggered by a "Templates" button at the top of `ControlsPanel`
- `activateMask: 'none' | 'all'` on each template — no cellId list; all Type A templates use `allActive(rows, cols)` at load time
- `sizeMode: 'field'` used for all size-varying templates (not 'coverage' — coverage stub always returns 1.0)
- `isPlaying` not touched by `loadTemplate` — user's play/pause state is preserved

---

### Step 1 — Rewrite `src/store/slices/template.ts`

- [ ] Define `TemplateMarksConfig` type: `{ type: MarkType, rotation: number, opacity: number, dashOptions: DashOptions }`
- [ ] Define `TemplateSizeConfig` type: `{ sizeMode: SizeMode, sizeConfig: SizeConfig }`
- [ ] Define `TemplateMotionConfig` type: `{ animationType, duration, delayStep, easing, amplitude, jitter }`
- [ ] Define `TemplateColorConfig` type: `{ primaryColor, backgroundColor, mappingMode, gradient }`
- [ ] Define `Template` type: `{ id, name, category: 'A'|'B', grid: {rows,cols}, marks, size, field: FieldConfig, motion, color, activateMask: 'none'|'all' }`
- [ ] Define `TemplateSlice`: `{ activeTemplate: string | null, loadTemplate: (id: string) => void }`
- [ ] Define `templateDefaults`: `{ activeTemplate: null }`
- [ ] Implement all 8 templates in `TEMPLATES` array (see below)
- [ ] Export: `Template`, `TemplateSlice`, `templateDefaults`, `TEMPLATES`

**Type B templates (blank grids):**

| ID | Name | Grid | Mark | SizeMode | Field | Animation |
|----|------|------|------|----------|-------|-----------|
| `dot-grid` | Dot Grid | 40×40 | dot, rot:0, op:1 | fixed 0.72 | euclidean center | pulse 1.5s |
| `pixel-grid` | Pixel Grid | 40×40 | pixel, rot:0, op:1 | fixed 0.95 | directional-row | sweep 2s |
| `dash-grid` | Dash Grid | 30×30 | dash, rot:0, op:1 | field linear 0.2–0.9 | directional-col | wave 1.5s |
| `triangle-grid` | Triangle Grid | 30×30 | triangle, rot:0, op:1 | fixed 0.72 | radial-distance center | ripple 2s |
| `diamond-grid` | Diamond Grid | 30×30 | diamond, rot:0, op:1 | field ease 0.15–0.9 | euclidean center | pulse 1.5s |

**Type A templates (pre-generated patterns):**

| ID | Name | Grid | Mark | SizeMode | Field | Animation | Notes |
|----|------|------|------|----------|-------|-----------|-------|
| `flow-field-dashes` | Flow Field Dashes | 40×40 | dash, rot:45, op:0.9 | field ease 0.25–0.9 | radial-angle center | wave 2.5s delayStep:0.1 jitter:0.1 | all active |
| `radial-dash-rings` | Radial Dash Rings | 50×50 | dash, rot:0, op:0.9 | field linear 0.1–1.0 | euclidean center quantize:5 | ripple 2.5s delayStep:0.03 | all active |
| `noise-halftone` | Noise Halftone Grid | 60×60 | dot, rot:0, op:1 | field power γ1.5 0.05–0.95 | euclidean center invert:true | pulse 2s amplitude:0.9 delayStep:0.04 jitter:0.1 | all active |

---

### Step 2 — Update `src/store/index.ts`

- [ ] Import `TEMPLATES` from `./slices/template`
- [ ] Add `loadTemplate: (id) => { ... }` action — single `set({...})` call with:
  - Grid: `rows, cols, rendererMode: computeRendererMode(t.grid.rows, t.grid.cols), activeCells: t.activateMask === 'all' ? allActive(t.grid.rows, t.grid.cols) : {}`
  - Marks: `markType, rotation, opacity, markOptions, sizeMode, sizeConfig`
  - Dash mapping: reset to `dashLengthMode:'fixed'`, `dashThicknessMode:'fixed'`, and respective default configs
  - Field: `fieldType, origin, modifiers, setOriginMode: false`
  - Motion: `animationType, duration, delayStep, easing, amplitude, jitter` (NOT isPlaying)
  - Color: `primaryColor, backgroundColor, mappingMode, gradient`
  - Mask: `maskedCells: {}`
  - Template: `activeTemplate: t.id`
- [ ] Remove the old stub `setActiveTemplate` and `TemplateSlice` import for `setActiveTemplate` (it's replaced by `loadTemplate`)

Wait — `setActiveTemplate` is still needed as a separate action since `TemplateSlice` exposes it. Actually `loadTemplate` replaces it. Clean up in TemplateSlice.

---

### Step 3 — Create `src/components/controls/TemplateSelector.tsx`

- [ ] Props: `open: boolean, onClose: () => void`
- [ ] When `!open`, render `null`
- [ ] Fullscreen overlay: `fixed inset-0 z-50 bg-black/80 flex items-center justify-center`
- [ ] Inner panel: `bg-[#111111] border border-white/[0.06] rounded-lg w-[520px] max-h-[80vh] overflow-y-auto p-6`
- [ ] Header: "Templates" title + close button (×)
- [ ] Section "Start from scratch" — filter `TEMPLATES.filter(t => t.category === 'B')`
- [ ] Section "Start from pattern" — filter `TEMPLATES.filter(t => t.category === 'A')`
- [ ] Each card: `cursor-pointer hover:bg-white/[0.04] border border-white/[0.06] rounded p-3`
  - Template name (`text-sm text-white/80`)
  - Category badge: "Blank" (Type B) or "Pattern" (Type A) (`text-[10px] uppercase text-white/30`)
- [ ] Click handler: `useStore.getState().loadTemplate(t.id)` then `onClose()`
- [ ] Cards in a 2-column grid layout

---

### Step 4 — Update `src/components/controls/ControlsPanel.tsx`

- [ ] Add `templateOpen` useState (boolean, default false)
- [ ] Import `TemplateSelector`
- [ ] Add "Templates" button above the Grid section:
  - `text-[11px] uppercase tracking-widest text-white/40 hover:text-white/70`
  - Full-width, flex row, "Templates →" label
- [ ] Render `<TemplateSelector open={templateOpen} onClose={() => setTemplateOpen(false)} />`

---

### Acceptance Checks

- [ ] All 5 Type B templates load and configure the editor correctly (grid, marks, field, motion visible)
- [ ] All 3 Type A templates load and produce immediately visible impressive patterns
- [ ] Flow Field Dashes: 40×40, all dashes at 45°, radial-angle field, wave sweeps by angle
- [ ] Radial Dash Rings: 50×50, all cells, 5 discrete rings visible from quantize, ripple radiates
- [ ] Noise Halftone Grid: 60×60, all dots, large at center / small at edge, pulse
- [ ] Template loading is instant with no visible flash or jump
- [ ] Mask state (maskedCells) resets to {} on template load
- [ ] activeCells resets to {} for Type B, allActive for Type A
- [ ] All store slices update atomically (single set() call)
- [ ] Template selector opens and closes correctly
- [ ] Editor is fully usable immediately after loading any template
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 8: Preset System

### Architecture decisions

- `Preset` is fully typed — no `data: Record<string, unknown>` scaffold. Sub-config interfaces for each domain in `preset.ts`.
- `savePreset(name, category)` in `store/index.ts` — reads `get()`, builds Preset inline, single `set()` + localStorage sync
- `loadPreset(id)` — single atomic `set({...})` restoring ALL fields incl. `cellSize` and `isPlaying` (unlike templates which preserve those)
- `removePreset(id)` — filters array + localStorage sync
- localStorage sync done **directly inside actions** (not subscribe or middleware) — simple and predictable
- localStorage initialized at bottom of `store/index.ts` after store creation (not in module-level slice code, so tests stay safe)
- `addPreset` scaffold stub → replaced entirely by typed `savePreset(name, category)`
- Export JSON = pure client-side Blob download in the component — no store action needed
- Delete confirmation: two-step inline in `PresetLibrary` (no modal) — first click sets `pendingDelete` state, second click calls `removePreset`
- Category grouping: manual `Record<string, Preset[]>` accumulation in the component (no lodash)
- `PresetLibrary` is a section in the right panel (not an overlay), below Motion

---

### Step 1 — Rewrite `src/store/slices/preset.ts`

Define sub-config interfaces:

```ts
interface PresetGridConfig   { rows, cols, cellSize }
interface PresetMarksConfig  { markType, rotation, opacity, markOptions, sizeMode, sizeConfig,
                               dashLengthMode, dashLengthConfig, dashThicknessMode, dashThicknessConfig }
interface PresetMotionConfig { animationType, duration, delayStep, easing, amplitude, jitter, isPlaying }
interface PresetColorConfig  { primaryColor, backgroundColor, mappingMode, gradient }
interface PresetMask         { activeCells: string[]; maskedCells?: string[] }
```

Full `Preset` type:
```ts
interface Preset {
  id: string; name: string; category: string; createdAt: number;
  grid: PresetGridConfig;
  marks: PresetMarksConfig;
  field: FieldConfig;
  motion: PresetMotionConfig;
  color: PresetColorConfig;
  mask: PresetMask;
}
```

Updated `PresetSlice`:
```ts
interface PresetSlice {
  presets: Preset[];
  savePreset: (name: string, category: string) => void;
  loadPreset: (id: string) => void;
  removePreset: (id: string) => void;
}
```

- [ ] Define `PresetGridConfig`, `PresetMarksConfig`, `PresetMotionConfig`, `PresetColorConfig`, `PresetMask`
- [ ] Define `Preset` interface using above sub-configs + `FieldConfig` (imported from `../../core/field`)
- [ ] Define updated `PresetSlice` (remove `addPreset`, add `savePreset`)
- [ ] `presetDefaults = { presets: [] }`
- [ ] Export all types

---

### Step 2 — Update `src/store/index.ts`

Replace `addPreset` + stub `loadPreset` with real implementations:

**`savePreset(name, category)`:**
- Read state from `get()`
- Build `Preset` object with `activeCells: Object.keys(s.activeCells).sort()`
- ID: `` `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` ``
- `set({ presets: [...s.presets, preset] })`
- `localStorage.setItem('gridmotion-presets', JSON.stringify(newPresets))` wrapped in try/catch

**`loadPreset(id)`:**
- Find preset from `get().presets`
- Rebuild `activeCells: Record<string, boolean>` from `preset.mask.activeCells` array (indexed loop)
- Single `set({...})` call covering all domains: grid (incl. cellSize), marks, field, motion (incl. isPlaying), color, mask (maskedCells: {})

**`removePreset(id)`:**
- Filter `get().presets`
- `set({ presets: filtered })`
- Sync to localStorage

**localStorage init (at bottom of file, after `useStore` is created):**
```ts
try {
  const raw = localStorage.getItem('gridmotion-presets');
  if (raw) {
    const saved = JSON.parse(raw) as Preset[];
    if (Array.isArray(saved) && saved.length > 0) {
      useStore.setState({ presets: saved });
    }
  }
} catch {}
```

- [ ] Import `type Preset` from `./slices/preset`
- [ ] Implement `savePreset(name, category)` with localStorage sync
- [ ] Implement `loadPreset(id)` as single atomic `set()` call
- [ ] Implement `removePreset(id)` with localStorage sync
- [ ] Remove `addPreset` action
- [ ] Add localStorage init block at bottom of file

---

### Step 3 — Create `src/components/controls/PresetLibrary.tsx`

**Save form:**
- `[+ Save Preset]` button → toggles inline form
- Form: name input (required, placeholder "Preset name"), category input (optional, placeholder "Category"), Save button
- On save: `useStore.getState().savePreset(name, category || 'General')`; collapse form; clear inputs

**Preset list:**
- Group presets by category: `Record<string, Preset[]>` (stable sort by `createdAt` desc within group)
- For each group: category heading + list of cards
- Each card:
  - **Name**: `text-sm text-white/80`
  - **Meta**: `text-[10px] text-white/30` — `{category} · {date}`  where date = `new Date(preset.createdAt).toLocaleDateString()`
  - **Load button**: `→` icon button, calls `useStore.getState().loadPreset(id)`
  - **Export button**: `↓` icon button, calls local `exportPresetJson(preset)` helper
  - **Delete button**: `✕` — two-step: first click sets `pendingDeleteId` state, second click on same ID calls `removePreset`, any other click clears it

**`exportPresetJson(preset)` local helper:**
```ts
function exportPresetJson(preset: Preset) {
  const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gridmotion-${preset.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${preset.createdAt}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
```

**Empty state:** When `presets.length === 0`, show `text-white/20 italic text-xs "No presets saved yet."`

- [ ] Save form with name + category inputs, save on click
- [ ] Preset list grouped by category, sorted desc by createdAt
- [ ] Load, Export, Delete (two-step) per card
- [ ] `exportPresetJson` helper function
- [ ] Empty state message
- [ ] Fine-grained `useStore((s) => s.presets)` selector

---

### Step 4 — Update `src/components/controls/ControlsPanel.tsx`

- [ ] Import `PresetLibrary`
- [ ] Add `<Separator />` + Presets section after the Motion section, before Color placeholder

---

### Step 5 — `tsc --noEmit` + acceptance checks

- [ ] Zero TypeScript errors
- [ ] All 80 tests pass

---

### Acceptance Checks

- [ ] "Save Preset" form appears on click, collapses after save
- [ ] Preset appears in list immediately after save
- [ ] Preset persists after page reload (localStorage)
- [ ] Loading a preset applies all config atomically (grid, marks, field, motion, color, activeCells)
- [ ] `cellSize` is correctly restored on load
- [ ] `isPlaying` state is correctly restored on load
- [ ] Active cells are correctly restored (activeCells record rebuilt from sorted array)
- [ ] Delete with two-step confirmation: first click shows "Confirm?", second click removes
- [ ] Export button downloads a valid JSON file
- [ ] JSON file contains all config fields (round-trip verified manually)
- [ ] Presets grouped by category in the UI
- [ ] Empty state shown when no presets exist
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 10: Flow Fields, Attractors, and Cell Gap

### Architecture decisions

**Flow Noise field type:**
- New `FieldType`: `'flow-noise'` added to union in `src/core/field.ts`
- `FlowNoiseConfig` interface: `{ scale, octaves, persistence, lacunarity, seed }` with sensible defaults
- `FieldConfig` extended with optional `flowNoise?: FlowNoiseConfig` and `attractors?: Attractor[]` — optional so existing templates/presets are unaffected
- `computeField` adds a `'flow-noise'` case using `simplex-noise` v4 (ESM) — fBm over 2D noise, output normalized to [0..1]
- Seeded determinism: simple `seededRandom(seed)` helper (bit-mix) passed to `createNoise2D(randomFn)`
- `createNoise2D` is called inside `computeField` (on config change only, not rAF) — no performance concern
- Modifiers (invert, clamp, quantize) apply to flow-noise output same as any other field

**Flow-noise → dash rotation:**
- When `fieldType === 'flow-noise'`, each cell's rotation is overridden: `fieldValue * 360` degrees
- `renderStandard` receives new param `fieldType: FieldType`; applies rotation override inside active-cell loop
- Global `rotation` slider is bypassed for flow-noise — the field value IS the rotation

**Attractor system:**
- `Attractor` type: `{ id: string, x: number, y: number, strength: number, radius: number }` — x/y normalized 0..1
- `attractors: Attractor[]` in `FieldSlice`, defaults to `[]`
- Applied as a **post-pass** inside `computeField`, after base field is computed but before `applyModifiers`
- Canvas overlay: attractor circles drawn in `CanvasPanel` after `renderStandard`, by re-applying viewport transform
- Interaction: `movingAttractorId: string | null` in `FieldSlice` — when set, next canvas click maps to normalized coords and calls `updateAttractor(id, { x, y })`; pattern mirrors existing `setOriginMode`

**Cell Gap:**
- `rowGap: number` (0..20, default 0) and `colGap: number` (0..20, default 0) added to `GridSlice`
- Renderer receives `rowGap`, `colGap` params; adjusts drawable area per cell — mark drawn in smaller region
- Cell positions and field values are unchanged — gap is purely visual

**New template:**
- `noise-flow-dashes` (Type A): 30×30 grid, dash marks, `flow-noise` field, wave animation

**Preset/template backward compat:**
- `FieldConfig` optional fields → old presets and all existing templates work without changes
- `loadTemplate` and `loadPreset` reset `flowNoiseConfig` and `attractors` to defaults when template/preset lacks them
- `savePreset` serializes `flowNoiseConfig` and `attractors` inside the `field` sub-config

---

### Step 1 — Install simplex-noise

- [ ] Run `npm install simplex-noise` and verify it appears in `package.json` dependencies

---

### Step 2 — Extend `src/core/field.ts`

Add to types:
- `'flow-noise'` to `FieldType` union
- `FlowNoiseConfig` interface: `scale` (0.15), `octaves` (4), `persistence` (0.5), `lacunarity` (2.0), `seed` (0)
- `Attractor` interface: `id`, `x`, `y` (normalized), `strength` (-1..1), `radius` (0..1)
- `FieldConfig`: add `flowNoise?: FlowNoiseConfig` and `attractors?: Attractor[]`

In `computeField`:
1. Add `'flow-noise'` case: `createNoise2D(seededRandom(seed))` + fBm loop + normalise
2. Add attractor post-pass (after switch, before `applyModifiers`): for each attractor × cell, accumulate `strength * (1 - dist/radius)` if dist < radius; clamp [0,1]

Seeded PRNG helper (not exported):
```ts
function seededRandom(seed: number) {
  let s = (seed >>> 0) ^ 0xdeadbeef;
  return () => {
    s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
    s = Math.imul(s ^ (s >>> 16), 0x45d9f3b);
    return (s ^ (s >>> 16)) >>> 0 / 0x100000000;
  };
}
```

- [ ] Add `FlowNoiseConfig`, `Attractor` interfaces; extend `FieldConfig`; add `'flow-noise'` to `FieldType`
- [ ] Implement `seededRandom` and `'flow-noise'` case in `computeField`
- [ ] Implement attractor post-pass after switch block, before `applyModifiers`

---

### Step 3 — Extend `src/store/slices/field.ts`

Add to `FieldSlice`:
- `flowNoiseConfig: FlowNoiseConfig`
- `attractors: Attractor[]`
- `movingAttractorId: string | null`
- Setter types: `setFlowNoiseConfig`, `setAttractors`, `addAttractor`, `updateAttractor`, `removeAttractor`, `setMovingAttractorId`

Add to `fieldDefaults`:
- `flowNoiseConfig: { scale: 0.15, octaves: 4, persistence: 0.5, lacunarity: 2.0, seed: 0 }`
- `attractors: []`
- `movingAttractorId: null`

- [ ] Extend `FieldSlice` interface and `fieldDefaults` with new fields + setter signatures

---

### Step 4 — Extend `src/store/slices/grid.ts`

Add to `GridSlice`:
- `rowGap: number`
- `colGap: number`
- `setRowGap: (gap: number) => void`
- `setColGap: (gap: number) => void`

`gridDefaults` gains `rowGap: 0, colGap: 0`.

- [ ] Add `rowGap`, `colGap` to `GridSlice` and `gridDefaults`

---

### Step 5 — Update `src/store/index.ts`

Wire new setters (field + grid). Update `loadTemplate` and `loadPreset` with `?? fieldDefaults.X` fallbacks for `flowNoiseConfig`, `attractors`, `rowGap`, `colGap`. Update `savePreset` to save `rowGap`, `colGap`, `flowNoise`, `attractors`. Update `PresetGridConfig` in `preset.ts` with `rowGap?: number, colGap?: number`.

- [ ] Wire all new setters
- [ ] Update `loadTemplate` + `loadPreset` with fallbacks
- [ ] Update `savePreset` to persist new fields
- [ ] Add optional gap fields to `PresetGridConfig` in `preset.ts`

---

### Step 6 — Update `src/renderers/standard/CanvasRenderer.ts`

Add params `rowGap: number, colGap: number, fieldType: FieldType` (after `paletteStops`). Adjust drawable area per cell using gap values. Override per-cell rotation when `fieldType === 'flow-noise'`: `const cellRotation = fieldType === 'flow-noise' ? fieldVal * 360 : rotation;`

- [ ] Add `rowGap`, `colGap`, `fieldType` params
- [ ] Adjust drawable cell area using gap
- [ ] Per-cell rotation override for flow-noise

---

### Step 7 — Update `src/components/canvas/CanvasPanel.tsx`

- Pass `rowGap`, `colGap`, `fieldType` to `renderStandard`
- Draw attractor overlay after `renderStandard` (re-apply viewport transform, draw amber dashed circles + center dots, reset to identity)
- Handle `movingAttractorId` in click handler: convert screen → grid normalized coords → `updateAttractor(id, {x,y})`; clear `movingAttractorId`
- Add `flowNoiseConfig` + `attractors` to field-recompute subscribe prevKey
- Canvas cursor: subscribe to `movingAttractorId` changes, set `cursor = 'crosshair'` when active

- [ ] Pass new params to `renderStandard`
- [ ] Attractor overlay drawing pass
- [ ] `movingAttractorId` click handler
- [ ] `flowNoiseConfig`/`attractors` in recompute subscribe key
- [ ] Cursor subscribe

---

### Step 8 — Update `src/components/controls/FieldControls.tsx`

- Add `{ group: 'Noise', types: [{ type: 'flow-noise', label: 'Flow' }] }` to `FIELD_GROUPS`
- Flow noise param controls (visible when `fieldType === 'flow-noise'`): scale, octaves, persistence, lacunarity, seed sliders/inputs
- Attractor section (always visible): `[+ Add]` button, per-attractor row with strength/radius sliders + `[Move]` button (amber when active) + `[✕]` remove button; empty state text

- [ ] Add Flow noise type button to field groups
- [ ] Flow noise param sliders (conditional on fieldType)
- [ ] Attractor add/remove/move/strength/radius controls

---

### Step 9 — Update `src/components/controls/GridControls.tsx`

Add Row Gap + Col Gap sliders (0..20, step 1) below the rows/cols inputs.

- [ ] Add `rowGap` and `colGap` sliders to GridControls

---

### Step 10 — Update `src/store/slices/template.ts`

Add `noise-flow-dashes` (Type A, 30×30, dash marks, flow-noise field, wave animation, all cells active).

- [ ] Add `noise-flow-dashes` template

---

### Step 11 — `tsc --noEmit` + tests

- [ ] Zero TypeScript errors
- [ ] All tests pass

---

### Acceptance Checks

- [ ] Flow noise field type appears in FieldControls under "Noise" group
- [ ] Selecting flow-noise rerenders grid with noise-based field values
- [ ] Dash marks rotate per cell based on flow-noise angle (full 360° spread)
- [ ] Flow noise params (scale, octaves, seed) change the pattern visibly
- [ ] Attractors appear as amber dashed circles on the canvas overlay
- [ ] `[Move]` button → next canvas click repositions that attractor
- [ ] Attractor strength/radius sliders update overlay immediately
- [ ] Row Gap / Col Gap sliders visually separate cells
- [ ] Gap changes do not affect field values or animation timing
- [ ] `noise-flow-dashes` template loads correctly
- [ ] Existing templates still load correctly (backward compat)
- [ ] Old presets load without error (optional field fallbacks work)
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 15: Animated Export (MP4 + GIF) — PLAN

### What this phase builds

Animated export of the current grid animation to MP4 (H.264) and GIF.
Frames are rendered offscreen using the same core functions as the live renderer.
Encoding is a strict dynamic import — never bundled with the main app.
UI lives in ExportPanel, below the static export controls.

---

### Architecture

**No new store slices.** All state is read via `useStore.getState()` at export time.

**Files to create:**
- `src/renderers/export/AnimatedExportRenderer.ts` — `AnimatedExportConfig` + `renderFrames()`
- `src/renderers/export/encoder.ts` — dynamic-import gatekeeper for ffmpeg.wasm + gif.js

**Files to modify:**
- `src/components/export/ExportPanel.tsx` — add animated section + state machine
- `vite.config.ts` — add COOP/COEP headers (required for ffmpeg.wasm SharedArrayBuffer)
- `package.json` — add `@ffmpeg/ffmpeg`, `@ffmpeg/util`, `gif.js`

**Public assets to add:**
- `public/gif.worker.js` — copy of `node_modules/gif.js/dist/gif.worker.js`
  (gif.js spawns a Web Worker from a URL; this file must be publicly served)

---

### AnimatedExportConfig interface (in AnimatedExportRenderer.ts)

Extends ExportConfig with motion fields needed per-frame:

```ts
interface AnimatedExportConfig extends ExportConfig {
  // Export clip settings
  animFormat: 'mp4' | 'gif';
  exportDuration: number;   // total clip length in seconds (from UI)
  fps: 24 | 30 | 60;
  exportScale: 1 | 2;       // scale multiplier (1× = widthPx, 2× = widthPx*2)
  // Motion (from store) — needed to reproduce per-frame animation
  animationType: AnimationType;
  animDuration: number;     // store's `duration` — seconds per animation cycle
  delayValues: Float32Array;
  easing: EasingType;
  amplitude: number;
}
```

ExportConfig already contains: cells, activeCells, rows, cols, cellSize, rowGap, colGap,
markType, rotation, opacity, markOptions, sizeMode/config, dashLengthMode/config,
dashThicknessMode/config, fieldValues, fieldType, backgroundColor, colorMode,
primaryColor, gradient, paletteStops, backgroundMode.

---

### renderFrames() in AnimatedExportRenderer.ts

```ts
export async function renderFrames(
  cfg: AnimatedExportConfig,
  onProgress: (p: number) => void,
  signal: AbortSignal,
): Promise<HTMLCanvasElement[]>
```

Algorithm:
```
totalFrames = Math.ceil(cfg.exportDuration * cfg.fps)
widthPx = cfg.cols ... (same fit logic as ExportRenderer)
frames: HTMLCanvasElement[] = []

for frameIndex = 0 .. totalFrames-1:
  if signal.aborted → throw AbortError

  t = frameIndex / cfg.fps  (seconds into clip)

  for each active cell i:
    delay = delayValues[i]
    rawPhase = (t / animDuration) - delay
    phase = ((rawPhase % 1) + 1) % 1
    animValue = applyEasing(phase, easing)

    // compute scaleMult / opacityMult from animationType (same switch as CanvasRenderer)
    drawSize = resolvedSize * scaleMult
    drawOpacity = opacity * opacityMult
    drawMark(ctx, ..., drawSize, ..., drawOpacity, ...)

  transfer frame to HTMLCanvasElement, push to frames[]

  // Yield every 10 frames to keep UI responsive
  if (frameIndex % 10 === 9):
    await new Promise(r => setTimeout(r, 0))
    onProgress((frameIndex + 1) / totalFrames * 0.6)  // 0–60% = rendering phase

return frames
```

Notes:
- Use `new OffscreenCanvas(w, h)` for rendering. Transfer to HTMLCanvasElement via
  `ctx.drawImage(offscreen, 0, 0)` on a new `document.createElement('canvas')`.
- Reuse the same OffscreenCanvas for every frame — clear with `clearRect` before each frame.
- Module-level `_scratchDash` for zero allocation (same pattern as ExportRenderer).
- The fit + gap + stride geometry is identical to `renderToCanvas()` in ExportRenderer.

---

### encoder.ts — dynamic import gatekeeper

This file MUST be loaded only via `await import('@/renderers/export/encoder')`.
NEVER import it at the top of any file.

```ts
// src/renderers/export/encoder.ts

export async function encode(
  frames: HTMLCanvasElement[],
  cfg: AnimatedExportConfig,
  onProgress: (p: number) => void,
): Promise<Blob> {
  if (cfg.animFormat === 'mp4') {
    return encodeMp4(frames, cfg, onProgress);
  } else {
    return encodeGif(frames, cfg, onProgress);
  }
}

async function encodeMp4(frames, cfg, onProgress): Promise<Blob> {
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const { fetchFile, toBlobURL } = await import('@ffmpeg/util');
  const ffmpeg = new FFmpeg();
  // Load single-thread core from CDN (no COOP/COEP dependency for data)
  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
  });
  ffmpeg.on('progress', ({ progress }) => onProgress(0.6 + progress * 0.4));

  // Write each frame as PNG
  for (let i = 0; i < frames.length; i++) {
    const blob = await new Promise<Blob>(r => frames[i].toBlob(b => r(b!), 'image/png'));
    await ffmpeg.writeFile(`frame${String(i).padStart(4, '0')}.png`, await fetchFile(blob));
  }

  await ffmpeg.exec([
    '-framerate', String(cfg.fps),
    '-i', 'frame%04d.png',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    'output.mp4',
  ]);

  const data = await ffmpeg.readFile('output.mp4');
  return new Blob([data], { type: 'video/mp4' });
}

async function encodeGif(frames, cfg, onProgress): Promise<Blob> {
  const GIF = (await import('gif.js')).default;
  const gif = new GIF({
    workers: 2,
    quality: 10,
    workerScript: '/gif.worker.js',
  });
  gif.on('progress', (p: number) => onProgress(0.6 + p * 0.4));
  for (const frame of frames) {
    gif.addFrame(frame, { delay: Math.round(1000 / cfg.fps) });
  }
  return new Promise<Blob>(resolve => {
    gif.on('finished', (blob: Blob) => resolve(blob));
    gif.render();
  });
}
```

---

### ExportPanel.tsx changes

**New state added (animated section only):**
```ts
type AnimFormat = 'mp4' | 'gif';
type AnimFps = 24 | 30 | 60;
type AnimScale = 1 | 2;
type ExportStatus = 'idle' | 'rendering' | 'encoding' | 'done' | 'cancelled';

const [animFormat, setAnimFormat] = useState<AnimFormat>('mp4');
const [animDuration, setAnimDuration] = useState(3);   // seconds
const [animFps, setAnimFps] = useState<AnimFps>(30);
const [animWidth, setAnimWidth] = useState(1500);
const [animScale, setAnimScale] = useState<AnimScale>(1);
const [exportStatus, setExportStatus] = useState<ExportStatus>('idle');
const [exportProgress, setExportProgress] = useState(0);  // 0..1
const abortControllerRef = useRef<AbortController | null>(null);
```

**Progress bar — transform only (CLAUDE.md rule: never animate width):**
```tsx
<div className="relative h-1 bg-white/10 rounded overflow-hidden">
  <div
    className="absolute inset-y-0 left-0 w-full bg-white/50 rounded origin-left transition-transform"
    style={{ transform: `scaleX(${exportProgress})` }}
  />
</div>
```

**startAnimatedExport() — strict dynamic import:**
```ts
async function startAnimatedExport() {
  const controller = new AbortController();
  abortControllerRef.current = controller;
  setExportStatus('rendering');
  setExportProgress(0);
  try {
    const frames = await renderFrames(cfg, setExportProgress, controller.signal);
    if (controller.signal.aborted) return;
    setExportStatus('encoding');
    const { encode } = await import('../../renderers/export/encoder');
    const blob = await encode(frames, cfg, setExportProgress);
    if (controller.signal.aborted) return;
    const ts = Date.now();
    triggerDownload(blob, `motif-${ts}.${cfg.animFormat}`);
    setExportStatus('done');
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      setExportStatus('cancelled');
    } else {
      console.error('Export failed:', e);
      setExportStatus('idle');
    }
  } finally {
    abortControllerRef.current = null;
    // Reset to idle after a short delay for UX
    setTimeout(() => setExportStatus('idle'), 1500);
  }
}
```

**cancelExport():**
```ts
function cancelExport() {
  abortControllerRef.current?.abort();
  setExportStatus('cancelled');
}
```

**UI layout (animated section, below static section):**
```
[divider]
Animated          ← section label
Format   [MP4] [GIF]
Duration  [3]s
FPS       [24] [30] [60]
Width     [1500]px
Scale     [1×] [2×]
[Start Export] / [Cancel]  ← toggled by status
[progress bar]              ← visible only during rendering/encoding
Output: 1500 × 1125px · 90 frames
```

---

### vite.config.ts changes

Add COOP/COEP headers to both dev server and preview
(required for ffmpeg.wasm SharedArrayBuffer in multi-thread mode):

```ts
server: {
  headers: {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
  }
},
preview: {
  headers: {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
  }
},
```

Note: COOP/COEP can break OAuth popups or third-party embeds; this tool has neither,
so it is safe.

---

### Implementation steps

- [ ] Step 1 — Install packages:
  `npm install @ffmpeg/ffmpeg @ffmpeg/util gif.js`
  (`@ffmpeg/core` is loaded from CDN at runtime — no install needed)
  Check if `@types/gif.js` exists; if not, write a minimal `declare module 'gif.js'` in
  `src/types/gif.js.d.ts`.

- [ ] Step 2 — Copy gif.worker.js to public/:
  `cp node_modules/gif.js/dist/gif.worker.js public/gif.worker.js`
  Must be re-done if gif.js is reinstalled. Note this in plan.

- [ ] Step 3 — Add COOP/COEP headers to vite.config.ts

- [ ] Step 4 — Create `src/renderers/export/AnimatedExportRenderer.ts`:
  - `AnimatedExportConfig` interface
  - `renderFrames(cfg, onProgress, signal)` using OffscreenCanvas
  - Same fit/stride/gap geometry as ExportRenderer
  - Same animation math as CanvasRenderer (per-cell phase → scaleMult/opacityMult)
  - Yield every 10 frames; check abort signal each batch

- [ ] Step 5 — Create `src/renderers/export/encoder.ts`:
  - `encode(frames, cfg, onProgress): Promise<Blob>`
  - MP4 path: dynamic `@ffmpeg/ffmpeg` + `@ffmpeg/util`, CDN core load, H.264
  - GIF path: dynamic `gif.js`, `/gif.worker.js`, looping output

- [ ] Step 6 — Update `src/components/export/ExportPanel.tsx`:
  - Add animated section below existing static section
  - New local state: animFormat, animDuration, animFps, animWidth, animScale,
    exportStatus, exportProgress, abortControllerRef
  - Build AnimatedExportConfig snapshot from useStore.getState() at export time
  - `startAnimatedExport()` with strict dynamic import of encoder
  - `cancelExport()` calls abortController.abort()
  - Progress bar using transform: scaleX() — never width
  - Status-driven UI: idle → Start Export button; rendering/encoding → progress + Cancel

- [ ] Step 7 — `tsc --noEmit` — zero errors

- [ ] Step 8 — `vite build --report` — verify encoder is a separate chunk:
  - `@ffmpeg/ffmpeg` absent from main chunk
  - `gif.js` absent from main chunk
  - `encoder.ts` in its own dynamic chunk

- [ ] Step 9 — Manual smoke test: MP4 export
  - 10×10 grid, pulse animation, 2s, 24fps, 1500px → download → plays in VLC/browser

- [ ] Step 10 — Manual smoke test: GIF export
  - Same config → download → loops correctly in browser

- [ ] Step 11 — Verify editor responsiveness during export
  - Start a long export (5s, 60fps), immediately use sliders → no freeze

---

### Acceptance Checks

- [ ] MP4 export downloads a valid file
- [ ] MP4 plays correctly in a standard video player
- [ ] GIF export downloads a valid file
- [ ] GIF loops correctly in a browser
- [ ] Export at 1500px resolves correctly
- [ ] Export at 2× scale (3000px) completes without crash
- [ ] Progress bar updates during both rendering and encoding
- [ ] Cancel button stops export cleanly and resets to idle
- [ ] Main editor remains fully interactive during export
- [ ] Sliders and controls work while export is running
- [ ] ffmpeg.wasm absent from main bundle (vite build --report)
- [ ] gif.js absent from main bundle (vite build --report)
- [ ] Animated export encoder is a separate bundle chunk
- [ ] Export section lives in the right panel — not a modal
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 14: Export v2 (Developer Exports) — PLAN

### What this phase builds

Two developer-targeted export formats added to the existing Export section:
1. **React component** — a single self-contained `.tsx` file, zero external
   dependencies, drops into any React project and renders/animates immediately.
2. **CSS Loader** — a single self-contained `.html` file with pure CSS animations,
   no JavaScript, works in any modern browser.

The existing format selector (SVG | PNG) is extended to (SVG | PNG | React | CSS).
Controls below the selector change based on format. No new panel or modal.

---

### Architecture

**No new store slices.** Both exporters are pure functions — they take a config
snapshot from `useStore.getState()` at export time and return a string.

**Files to create:**
- `src/renderers/export/ReactExporter.ts` — generates the `.tsx` string
- `src/renderers/export/CssExporter.ts` — generates the `.html` string

**Files to modify:**
- `src/components/export/ExportPanel.tsx` — extend format selector + new controls

---

### ReactExporter.ts

**Function signature:**
```ts
export function generateReactComponent(
  cfg: ExportConfig,
  delayValues: Float32Array,
  exportWidth: number,
  exportHeight: number,
  includeAnimation: boolean,
  animationType: AnimationType,
  animDuration: number,
  easing: EasingType,
  amplitude: number,
): string
```

**Generated file structure:**

The output is a single readable `.tsx` file with:
1. Header comment (generated by GridMotion, timestamp)
2. Single import: `import React, { useRef, useEffect } from 'react';`
3. `const CFG = { ... } as const` — all config values baked in
4. `const CELLS` — array of `[row, col, fieldVal, delay]` tuples, one per active cell
   (inactive cells excluded). Format: `const CELLS: [number, number, number, number][] = [...]`
5. Inlined rendering utilities (no external imports):
   - `applyEasing(t)` — uses CFG.easing, single closure
   - `resolveSize(fieldVal)` — uses CFG sizeMode/sizeConfig
   - `resolveColor(fieldVal)` — uses CFG colorMode/colors
   - `resolveMapping(mode, base, config, fieldVal)` — for dash dims
   - `drawMark(ctx, x, y, size, rotation, opacity, dashLen, dashThick, dashCap, color)` — full mark draw
6. `interface Props { width?: number; height?: number; className?: string; }`
7. `export default function GridMotionCanvas({ width = CFG.defaultWidth, height = CFG.defaultHeight, className }: Props)`
   - `useEffect` with canvas setup + rAF loop (or single frame if !includeAnimation)
   - cleanup: `return () => cancelAnimationFrame(rafId)`
   - `return <canvas ref={canvasRef} width={width} height={height} className={className} />`

**Layout math in the component (same as ExportRenderer):**
```
sourceTotalW = cols * cellSize + max(0, cols-1) * colGap
fitScale     = min(width / sourceTotalW, height / sourceTotalH)
exportCellSize = cellSize * fitScale
exportColGap   = colGap * fitScale
strideX = exportCellSize + exportColGap
...
offsetX = (width - gridW) / 2
```

**Animation math in the component (same as CanvasRenderer):**
```
const elapsed = (now - startTime) / 1000
const delay = cell[3]
const rawPhase = (elapsed / CFG.animDuration) - delay
const phase = ((rawPhase % 1) + 1) % 1
const t = applyEasing(phase)
// scaleMult / opacityMult from animationType switch
drawSize = resolvedSize * scaleMult
drawOpacity = CFG.opacity * opacityMult
```

**Key output properties:**
- Formatted with 2-space indentation
- No minification
- CELLS array values rounded to 4 decimal places (e.g., `[2, 5, 0.3142, 0.0157]`)
- CFG values printed as their literal types (strings quoted, numbers unquoted, booleans unquoted)
- File always ends with a newline

---

### CssExporter.ts

**Function signature:**
```ts
export const CSS_MAX_CELLS = 1600; // 40×40

export function generateCssLoader(
  cfg: ExportConfig,
  delayValues: Float32Array,
  displayWidth?: number,   // default 600
): string
```

**Supported mark types:** `dot` → `border-radius: 50%`, `pixel` → `border-radius: 0`
All others fall back to `dot`. (Caller shows warning; exporter always produces valid output.)

**Supported animation types:**
- `pulse` → `@keyframes gm-pulse { 0%,100% { transform: scale(1) } 50% { transform: scale(Xampl) } }`
- `sweep` → `@keyframes gm-sweep { 0%,49% { transform: scale(Xhi) } 50%,100% { transform: scale(Xlo) } }`
- `glow`  → `@keyframes gm-glow { 0%,100% { opacity: 0.15 } 50% { opacity: 1 } }`
- `wave`, `ripple` → mapped to `pulse` (same keyframes)
- `none` → no animation class on cells

**Generated file structure:**
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GridMotion Loader</title>
  <!-- Generated by GridMotion — [timestamp] -->
  <style>
    /* Reset */
    *, *::before, *::after { box-sizing: border-box; }

    /* Page */
    body { margin: 0; display: flex; align-items: center; justify-content: center;
           min-height: 100vh; background: [backgroundColor]; }

    /* Grid container */
    .gm-grid { position: relative; width: [gridW]px; height: [gridH]px; }

    /* Cells — base style */
    .gm-cell { position: absolute; background: [primaryColor]; border-radius: [0|50%]; }

    /* Keyframe animation */
    @keyframes gm-[animName] { ... }

    /* Animated cells */
    .gm-cell { animation: gm-[animName] [duration]s [easing] infinite; }
  </style>
</head>
<body>
  <div class="gm-grid">
    <div class="gm-cell" style="left:[x]px; top:[y]px; width:[w]px; height:[h]px; animation-delay:[d]s;"></div>
    <!-- ... one div per active cell ... -->
  </div>
</body>
</html>
```

**Coordinate math (same fit+gap approach):**
- `displayWidth` = 600 (default)
- `displayHeight` = `Math.round(displayWidth * rows/cols)`
- `sourceTotalW = cols * cellSize + max(0, cols-1) * colGap`
- `fitScale = min(displayWidth / sourceTotalW, displayHeight / sourceTotalH)`
- `cellPx = cellSize * fitScale` — pixel size of each cell in the display
- `strideX = cellPx + colGap * fitScale`
- `left = offsetX + col * strideX + 1` (inset=1)
- `top = offsetY + row * strideY + 1`
- `w = h = Math.max(1, cellPx - 2)` (1px inset each side)

---

### ExportPanel.tsx changes

**Extended format type:**
```ts
type ExportFormat = 'svg' | 'png' | 'react' | 'css';
```

**Format pills:** [SVG] [PNG] [React] [CSS]

**Conditional sections (replacing the current conditional Scale section):**

- Dimensions + Lock + Background + Scale: only shown for `svg` or `png`
- React controls: shown only when `format === 'react'`
  - Width input (default 800), Height input (default 800)
  - "Include animation" toggle (default: on)
- CSS controls: shown only when `format === 'css'`
  - Warning when `cellCount > CSS_MAX_CELLS`
  - Warning when mark type unsupported (dash/triangle/diamond)
  - (No dimension controls — CSS auto-sizes to 600px display)

**Export button label:**
- svg → "Export SVG"
- png → "Export PNG"
- react → "Export React Component"
- css → "Export CSS Loader"

**`handleExport()` — new cases:**
```ts
case 'react': {
  // build delayValues from store state
  const cells = generateGrid(s.rows, s.cols, 1);
  const fieldValues = computeField(cells, { ... });
  const randomValues = new Float32Array(cells.length).map(() => Math.random());
  const delayValues = computeDelays(fieldValues, randomValues, s.delayStep, s.jitter);
  const tsx = generateReactComponent(cfg, delayValues, reactWidth, reactHeight,
    includeAnimation, s.animationType, s.duration, s.easing, s.amplitude);
  triggerDownload(new Blob([tsx], { type: 'text/plain' }), 'GridMotionCanvas.tsx');
  break;
}
case 'css': {
  const html = generateCssLoader(cfg, delayValues);
  triggerDownload(new Blob([html], { type: 'text/html' }), 'motif-loader.html');
  break;
}
```

---

### Implementation steps

- [ ] Step 1 — Create `src/renderers/export/ReactExporter.ts`:
  - `generateReactComponent()` returning a complete `.tsx` string
  - Inlines: `applyEasing`, `resolveSize`, `resolveColor`, `resolveMapping`, `drawMark`
  - CELLS array: one tuple per active cell `[row, col, fieldVal, delay]`
  - Static or animated rAF loop in useEffect
  - Layout geometry: same fit+gap formula as ExportRenderer

- [ ] Step 2 — Create `src/renderers/export/CssExporter.ts`:
  - `generateCssLoader()` returning a complete `.html` string
  - `CSS_MAX_CELLS = 1600` exported constant
  - Mark type → border-radius mapping
  - Animation type → @keyframes mapping (wave/ripple → pulse fallback)
  - One `<div>` per active cell with exact pixel position + animation-delay

- [ ] Step 3 — Update `src/components/export/ExportPanel.tsx`:
  - Extend `ExportFormat` type to `'svg' | 'png' | 'react' | 'css'`
  - Add [React] [CSS] pills to format selector
  - Add React export state: `reactWidth`, `reactHeight`, `includeAnimation`
  - Add CSS export warning display logic
  - Extend `handleExport()` with React and CSS cases
  - Conditionally show/hide controls per format
  - Import `generateReactComponent` from ReactExporter
  - Import `generateCssLoader`, `CSS_MAX_CELLS` from CssExporter

- [ ] Step 4 — `tsc --noEmit` — zero errors

- [ ] Step 5 — Manual smoke test: React export
  - Use default 20×20 grid, pulse animation, export
  - Verify file downloads as `GridMotionCanvas.tsx`
  - Verify file is readable and well-formatted

- [ ] Step 6 — Manual smoke test: CSS export
  - Same grid, export as CSS Loader
  - Verify file downloads as `motif-loader.html`
  - Open in browser — confirm it renders and animates

---

### Acceptance Checks

**React Component Export**
- [ ] Downloads a valid .tsx file
- [ ] File has no external imports except React hooks
- [ ] Component renders correctly in a fresh Vite + React project
- [ ] Animation runs correctly if motion was active
- [ ] Width and height props work correctly
- [ ] Output is readable and not minified
- [ ] Default export is GridMotionCanvas
- [ ] Cell gap is correctly reproduced in the component

**CSS Loader Export**
- [ ] Downloads a valid .html file
- [ ] File has no JavaScript
- [ ] Renders correctly when opened directly in a browser
- [ ] Animation runs via CSS @keyframes only
- [ ] animation-delay per cell reflects field value * delayStep
- [ ] Warning shown when cellCount > 1600
- [ ] Warning shown when mark type is unsupported
- [ ] Works in Chrome, Firefox, and Safari
- [ ] Output is readable and indented

**General**
- [ ] Format selector correctly shows/hides relevant controls
- [ ] Both exports are user-initiated only
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 16: Formula Mode — PLAN

### What this phase builds

A sandboxed per-cell formula evaluator that lets users drive mark size, opacity,
rotation, and animation delay with arbitrary mathematical expressions. Formula
Mode is a toggle: when off, all existing controls work normally. When on, formula
inputs replace the relevant store-driven values, evaluated per cell per frame for
t-dependent formulas and once per cell for static ones.

---

### Architecture

**New files:**
- `src/core/formula.ts` — pure evaluator: compile, eval, geometry, benchmarking
- `src/store/slices/formula.ts` — formula mode state
- `src/components/controls/FormulaControls.tsx` — formula UI

**Modified files:**
- `src/store/index.ts` — add FormulaSlice, wire setters
- `src/components/controls/ControlsPanel.tsx` — add Formula section
- `src/components/canvas/CanvasPanel.tsx` — geometry refs, formula refs, subscribe, rAF eval
- `src/renderers/standard/CanvasRenderer.ts` — accept 4 optional formula override arrays

No changes to PixiJS renderer — formula mode is disabled in performance mode.

---

### `src/core/formula.ts` — pure module

**Sandbox approach:** `new Function` with explicit parameter list. All dangerous
globals are shadowed by local `var` declarations inside the function body.
`Math` is passed as a safe argument (only Math.* functions exposed).

```ts
// Shadowed globals — declared as undefined inside function body
const BLOCKED = ['window','document','globalThis','self','frames','parent',
  'fetch','XMLHttpRequest','WebSocket','localStorage','sessionStorage',
  'indexedDB','crypto','navigator','location','history',
  'setTimeout','setInterval','clearTimeout','clearInterval',
  'requestAnimationFrame','cancelAnimationFrame','console'];

export type FormulaFn = (
  x: number, y: number, nx: number, ny: number,
  d: number, a: number, t: number, i: number,
  Math: typeof Math,
) => number;

export function compileFormula(formula: string): FormulaFn | null;
// Returns null on syntax error or if formula.length > 500
// Tests compiled fn with dummy values to catch immediate runtime errors
// Formula body: "use strict"; var window=undefined; ... return (formula);

export function evalFormula(fn: FormulaFn, x, y, nx, ny, d, a, t, i): number;
// try/catch → 0 on any error; clamps output to 0..1

export function evalFormulaRotation(fn, x, y, nx, ny, d, a, t, i): number;
// Same but clamps to 0..360

export function isTimeDependentFormula(formula: string): boolean;
// /\bt\b/.test(formula) — true if formula references t variable

export function computeGeometryArrays(
  cells: Cell[], origin: FieldOrigin, rows: number, cols: number
): { dValues: Float32Array; aValues: Float32Array };
// d[i] = normalized euclidean distance from origin (0..1, max = half-diagonal)
// a[i] = atan2(ny - origin.y, nx - origin.x) + Math.PI (0..2π)

export function evaluateFormulaIntoArray(
  fn: FormulaFn,
  cells: Cell[],
  dValues: Float32Array,
  aValues: Float32Array,
  rows: number, cols: number,
  t: number,
  out: Float32Array,
  isRotation: boolean,
): void;
// Fills pre-allocated `out` — zero allocation per call
// nx = cell.col / (cols - 1), ny = cell.row / (rows - 1)

export function benchmarkFormulaMs(
  fn: FormulaFn,
  cells: Cell[],
  dValues: Float32Array,
  aValues: Float32Array,
  rows: number, cols: number,
): number;
// Evaluates all cells once with t=0, returns elapsed ms
```

**Formula presets (10 total):**
```ts
export const SCALE_PRESETS = [
  { name: 'Radial pulse',  formula: 'Math.sin(d * Math.PI * 4 + t) * 0.5 + 0.5' },
  { name: 'Row wave',      formula: 'Math.sin(ny * Math.PI * 6 + t) * 0.5 + 0.5' },
  { name: 'Noise-like',    formula: 'Math.abs(Math.sin(x * 0.5 + t) * Math.cos(y * 0.5))' },
  { name: 'Center burst',  formula: 'Math.pow(1 - d, 2 + Math.sin(t))' },
];
export const OPACITY_PRESETS = [
  { name: 'Sweep',   formula: 'Math.max(0, Math.sin(nx * Math.PI + t))' },
  { name: 'Flicker', formula: 'Math.abs(Math.sin(i * 0.3 + t * 2))' },
];
export const ROTATION_PRESETS = [
  { name: 'Spin field',   formula: 'a * (180 / Math.PI) + t * 30' },
  { name: 'Radial twist', formula: 'd * 360 + t * 20' },
];
export const DELAY_PRESETS = [
  { name: 'Ripple',    formula: 'd * 2' },
  { name: 'Diagonal', formula: '(nx + ny) * 1.5' },
];
```

---

### `src/store/slices/formula.ts`

```ts
export interface FormulaSlice {
  formulaMode: boolean;
  scaleFormula: string;
  opacityFormula: string;
  rotationFormula: string;
  delayFormula: string;
  slowFormulaWarning: string | null;
  setFormulaMode: (v: boolean) => void;
  setScaleFormula: (v: string) => void;
  setOpacityFormula: (v: string) => void;
  setRotationFormula: (v: string) => void;
  setDelayFormula: (v: string) => void;
  setSlowFormulaWarning: (v: string | null) => void;
}
export const formulaDefaults = {
  formulaMode: false,
  scaleFormula: '', opacityFormula: '',
  rotationFormula: '', delayFormula: '',
  slowFormulaWarning: null,
};
```

---

### CanvasPanel formula integration (rAF-safe)

**New refs:**
- `geometryRef` — `{ dValues: Float32Array, aValues: Float32Array }`
- `formulaScaleRef / formulaOpacityRef / formulaRotationRef / formulaDelayRef` — `Float32Array | null`
- `compiledScaleRef / compiledOpacityRef / compiledRotationRef / compiledDelayRef` — `FormulaFn | null`
- `scaleTDepRef / opacityTDepRef / rotationTDepRef / delayTDepRef` — `boolean` (t-dependency flags)

**`recomputeGeometry()`:** called in `regenerate()` and field subscribe (origin change).

**Formula subscribe `useEffect`:** On formula string change:
1. Compile → store in compiledRef (null if empty or invalid)
2. Set tDep flag
3. If compiled + not t-dependent: call `evaluateFormulaIntoArray` immediately
4. If compiled: benchmark → if > 16ms, setSlowFormulaWarning + null compiledRef

**Grid size change:** Re-allocate formula Float32Arrays to new `cells.length`.

**rAF t-dependent block (zero allocation):**
```ts
if (formulaMode) {
  const t = elapsedRef.current;
  const { dValues, aValues } = geometryRef.current;
  if (compiledScaleRef.current && scaleTDepRef.current && formulaScaleRef.current)
    evaluateFormulaIntoArray(compiledScaleRef.current, cells, dValues, aValues, rows, cols, t, formulaScaleRef.current, false);
  // ... opacity, rotation, delay
}
```

---

### renderStandard formula override (in active cell branch)

```ts
const resolvedSize = formulaScaleValues
  ? Math.max(1, (formulaScaleValues[i] ?? 0.5) * cellSize)
  : Math.max(1, resolveSize(...) * cellSize);

const baseOpacity = formulaOpacityValues ? (formulaOpacityValues[i] ?? opacity) : opacity;
const cellRotation = formulaRotationValues ? (formulaRotationValues[i] ?? rotation) : (isFlowNoise ? fieldVal * 360 : rotation);
const delay = formulaDelayValues ? (formulaDelayValues[i] ?? 0) : (i < delayValues.length ? delayValues[i] : 0);
```

---

### Steps

- [ ] Step 1 — Create `src/core/formula.ts` (pure module, no imports from React/store/DOM)
- [ ] Step 2 — Create `src/store/slices/formula.ts`
- [ ] Step 3 — Update `src/store/index.ts` (add FormulaSlice, wire 6 setters)
- [ ] Step 4 — Update `src/renderers/standard/CanvasRenderer.ts` (4 override params)
- [ ] Step 5 — Update `src/components/canvas/CanvasPanel.tsx` (geometry + formula integration)
- [ ] Step 6 — Create `src/components/controls/FormulaControls.tsx`
- [ ] Step 7 — Update `src/components/controls/ControlsPanel.tsx` (add Formula section)
- [ ] Step 8 — `tsc --noEmit` — zero errors
- [ ] Step 9 — Manual smoke test

---

### Acceptance Checks

- [ ] Formula Mode toggle switches between formula and normal controls
- [ ] Scale formula drives mark size correctly per cell
- [ ] Opacity formula drives mark opacity correctly per cell
- [ ] Rotation formula drives mark rotation correctly per cell
- [ ] Delay formula drives animation delay correctly per cell
- [ ] t variable updates in real time with animation time
- [ ] All 10 formula presets evaluate and produce correct visuals
- [ ] Invalid formula shows red border and error message
- [ ] Valid formula shows green border and value preview
- [ ] Formulas cannot access window, document, or globalThis
- [ ] Formula output is always clamped to valid range
- [ ] Slow formula triggers warning and disables gracefully
- [ ] Switching formula mode off restores normal controls
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 17: Sharing — PLAN

### Infrastructure Assessment

No backend exists. GridMotion is a pure client-side Vite SPA with no server, API,
or database. Two sharing mechanisms are available without backend infrastructure:

1. **Copy Preset JSON** — serialize current state to JSON, copy to clipboard.
   Always available. Recipient imports manually (or pastes to developer).
2. **Shareable URL** — compress+base64-encode the state, put in `?share=` query
   param. Works client-side only. App decodes on load and restores state.
   Guard: if encoded string > 2000 chars, disable link sharing and show warning.

---

### Architecture

**New files:**
- `src/core/share.ts` — pure serialization/deserialization (no DOM, no React)
- `src/components/controls/SharePanel.tsx` — share UI (Copy JSON, Copy Link)

**Modified files:**
- `src/components/controls/ControlsPanel.tsx` — add Share section
- `src/main.tsx` — detect `?share=` on startup, decode + apply state

**Dependency:**
- `lz-string` (4KB gzipped, URL-safe compression) — `npm install lz-string`
  TypeScript types: `npm install --save-dev @types/lz-string`

---

### `src/core/share.ts` — pure module

```ts
import LZString from 'lz-string';

// The payload type mirrors savePreset but without id/name/createdAt
export interface SharePayload {
  v: 1;                         // schema version for forward-compat
  grid: { rows, cols, cellSize, rowGap, colGap };
  marks: { markType, rotation, opacity, markOptions, sizeMode, sizeConfig,
           dashLengthMode, dashLengthConfig, dashThicknessMode, dashThicknessConfig };
  field: { fieldType, origin, modifiers, flowNoise, attractors };
  motion: { animationType, duration, delayStep, easing, amplitude, jitter };
  color: { primaryColor, backgroundColor, mappingMode, gradient, paletteStops,
           glowEnabled, glowStrength, blurAmount };
  activeCells: string[];        // sorted cell IDs (same as preset.mask.activeCells)
}

export function encodeSharePayload(state: StoreState): string;
// JSON.stringify → LZString.compressToEncodedURIComponent
// Returns URL-safe compressed string

export function decodeSharePayload(encoded: string): SharePayload | null;
// LZString.decompressFromEncodedURIComponent → JSON.parse → validate v===1
// Returns null on any error

export function buildShareUrl(payload: string): string;
// `${window.location.origin}${window.location.pathname}?share=${payload}`

export const SHARE_URL_MAX_CHARS = 2000;
```

---

### Startup URL detection in `src/main.tsx`

```ts
// After React root renders, before first paint:
const params = new URLSearchParams(window.location.search);
const shareParam = params.get('share');
if (shareParam) {
  const payload = decodeSharePayload(shareParam);
  if (payload) applySharePayload(payload);   // in share.ts, pure helper
  // Clean URL (remove ?share= param so refresh doesn't re-apply)
  window.history.replaceState({}, '', window.location.pathname);
}
```

`applySharePayload(payload)` calls `useStore.setState({...})` — same pattern as
`loadPreset`. Lives in `src/core/share.ts` (imports store).

---

### `src/components/controls/SharePanel.tsx`

**Layout:**
```
┌──────────────────────────────────┐
│  SHARE                            │  ← 11px uppercase header
├──────────────────────────────────┤
│  [  Copy Link  ]  [  Copy JSON  ] │  ← two sm buttons
│  ⚠ Link too large — use JSON      │  ← shown if URL > 2000 chars
│  ✓ Copied!                        │  ← brief success feedback (1.5s)
└──────────────────────────────────┘
```

**Behavior:**
- On render: compute encoded payload + URL length. If > 2000, disable Copy Link,
  show warning.
- Copy Link: `encodeSharePayload(useStore.getState())` → `buildShareUrl` →
  `navigator.clipboard.writeText`. Brief "Copied!" label for 1.5s.
- Copy JSON: `JSON.stringify(encodeSharePayload logic, null, 2)` of the full payload
  → `navigator.clipboard.writeText`. Same brief "Copied!" label.
- Uses `useState` for feedback only — no store changes.

---

### Steps

- [ ] **1. `npm install lz-string` + `npm install --save-dev @types/lz-string`**
- [ ] **2. Create `src/core/share.ts`** — `encodeSharePayload`, `decodeSharePayload`,
        `buildShareUrl`, `applySharePayload`, `SHARE_URL_MAX_CHARS`
- [ ] **3. Create `src/components/controls/SharePanel.tsx`** — Copy Link + Copy JSON,
        size guard warning, Copied! feedback
- [ ] **4. Update `src/components/controls/ControlsPanel.tsx`** — add Share section
        (between Presets and Color sections)
- [ ] **5. Update `src/main.tsx`** — detect `?share=` param, decode + apply state,
        clean URL with `replaceState`
- [ ] **6. `tsc --noEmit`** — zero errors

---

### Acceptance Checks

- [ ] Copy JSON copies valid JSON to clipboard
- [ ] Pasting copied JSON shows a parseable SharePayload (v:1 + all fields)
- [ ] Copy Link copies a URL with `?share=` param to clipboard
- [ ] Opening the copied URL in a new tab/window restores exact state
  - Grid dimensions, active cells, mark type, field type, color, motion all match
- [ ] URL is cleaned (no `?share=` in address bar after load)
- [ ] If active cell count is very large and URL > 2000 chars: Copy Link is disabled
  with warning; Copy JSON still works
- [ ] "Copied!" feedback appears for ~1.5s then reverts
- [ ] `lz-string` absent from PixiJS chunk (it's in main bundle — that's fine,
  it's tiny)
- [ ] `tsc --noEmit` passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 18: Final Polish and QA — PLAN

### What this phase builds

No new features — this phase hardens the existing build.
Tasks: (1) tiered safe-limit warnings, (2) preset thumbnail generation and display,
(3) viewport-fit on template load, (4) export warnings,
(5) manual test suite, (6) bundle check, (7) governance updates.

---

### Infrastructure Assessment

**No new dependencies required.** All changes use existing modules.
- Thumbnail capture: `renderToCanvas` from `src/renderers/export/ExportRenderer.ts`
  at 200×200, JPEG quality 0.7, stored as base64 data URL on `Preset.thumbnail`
- Viewport fit on template load: add `viewportResetCount` number to store;
  `loadTemplate` increments it; CanvasPanel subscribes and calls `handleFit()`.

---

### Task 1 — Tiered Grid Warnings (`GridControls.tsx`)

Replace the single `overThreshold` boolean with three tiers:

```
const APPROACHING_THRESHOLD = Math.round(PERFORMANCE_THRESHOLD * 0.8); // 8000
const VERY_LARGE = 40_000; // 200×200

tier 0: cellCount < 8000       → show cell count in neutral white/30
tier 1: 8000 ≤ cellCount < 10k → amber: "Large grid — switching to Performance renderer soon"
tier 2: 10k ≤ cellCount < 40k  → amber: "Performance renderer active"
tier 3: cellCount ≥ 40k        → red/orange: "Very large grid — performance may degrade"
```

Hard cap at 200 already exists in input handlers — no change needed.

---

### Task 1b — Effects Warnings (`ColorControls.tsx`)

Below the glow strength slider (when `glowEnabled`), add:
```
glowStrength > 15 → amber: "High glow may affect performance"
```

Below the blur slider, add:
```
blurAmount > 8 → amber: "High blur may affect performance"
```

When both active simultaneously (`glowEnabled && blurAmount > 0`), add a combined
warning below the blur section (in addition to individual warnings):
```
"Combined effects may reduce frame rate"
```

---

### Task 1c — Export Warnings (`ExportPanel.tsx`)

Animated export section — add warnings below the Width input:
```
(animWidth * animScale) > 3000 → amber: "Large export may take several minutes"
```

Below the Duration input:
```
animFormat === 'gif' && animDuration > 10 → amber: "Large GIF — consider MP4 for better file size"
```

---

### Task 2 — Preset Thumbnails

**Store change (`src/store/slices/preset.ts`):**
- Add `thumbnail?: string` to `Preset` interface

**Store change (`src/store/index.ts`):**
- `savePreset(name, category, thumbnail?: string)` — accept and store thumbnail

**PresetLibrary.tsx:**
- In `handleSave()`: call a new `captureThumbnail()` helper before `savePreset`
- `captureThumbnail()`: build minimal ExportConfig from `useStore.getState()`,
  call `renderToCanvas(cfg, 200, 200, 1)`, call `.toDataURL('image/jpeg', 0.7)`.
  Wrap in try/catch — on any failure return `undefined`.
- Pass result to `savePreset(name, category, thumbnail)`
- In the preset card: show `<img src={preset.thumbnail}>` as a 40×40 square
  thumbnail on the left side of the card, with a placeholder (initials in a dark
  box) when `thumbnail` is absent.

---

### Task 3 — Viewport Fit on Template Load

**Store change (inline in `src/store/index.ts`):**
- Add `viewportResetCount: number` to GridSlice (default 0)
- `loadTemplate` increments `viewportResetCount` in its `set({})` call

**CanvasPanel.tsx:**
- Subscribe to `viewportResetCount` changes in a new `useEffect`:
  when value increases, call `setTimeout(() => handleFit(), 50)` to let
  `regenerate()` complete first.

---

### Task 4 — Manual Test Suite Checklist

**20×20 small grid:**
- [ ] All 5 mark types render correctly
- [ ] All 6 animation types run at 60fps
- [ ] All 10 field types produce correct distributions
- [ ] Export SVG (1500px) — downloads, crisp in browser
- [ ] Export PNG 1× and 4× — sharp, correct dimensions
- [ ] React component export — valid .tsx
- [ ] CSS loader export — valid .html, animates

**80×80 medium grid:**
- [ ] Standard renderer maintains 60fps during animation
- [ ] All mark types render correctly
- [ ] Flow field dashes look correct
- [ ] Export PNG 2× (3000px) — completes without crash

**200×200 large grid:**
- [ ] Auto-switches to Performance renderer
- [ ] PixiJS renderer maintains 60fps
- [ ] All animation types run
- [ ] Export PNG 1× (1500px) — completes
- [ ] Animated MP4 at 1500px, 30fps, 5s — completes

**Tiny marks (mark size ≤ 2px):**
- [ ] Marks visible, not clipped
- [ ] Performance renderer handles subpixel correctly

**Flow field patterns:**
- [ ] Flow Field Dashes preset produces visible flowing pattern
- [ ] Attractor system produces visible pull/push effect
- [ ] Noise scale and octave controls change the pattern

**High-res static export:**
- [ ] SVG crisp at 4000px
- [ ] PNG sharp at 1500px, 3000px, 6000px
- [ ] Cell gap correctly scaled in all sizes

**Animated export:**
- [ ] MP4 1500px 30fps 5s — completes, valid
- [ ] GIF 800px 24fps 3s — completes, valid
- [ ] Editor stays responsive during encoding

**Preset/template consistency:**
- [ ] Load preset A → B → A: all controls show correct values each time
- [ ] Load template: viewport resets to fit-to-canvas

---

### Task 5 — Bug Fixes

_Document bugs found during Task 4 testing here before fixing._

---

### Task 6 — Bundle Check

```bash
npm run build -- --report
```

- [ ] PixiJS absent from main bundle
- [ ] ffmpeg.wasm absent from main bundle
- [ ] gif.js absent from main bundle
- [ ] Main bundle < 500kb gzipped

---

### Task 7 — Governance Updates

- [ ] `CHANGELOG.md` — add Phase 18 / v1.0 complete entry
- [ ] `tasks/todo.md` — mark all phases complete (Phases 0–18)
- [ ] `tasks/lessons.md` — add any new lessons from Phase 18
- [ ] `ARCHITECTURE.md` — review; update only if architectural decisions changed

---

### Files Modified

| File | Change |
|------|--------|
| `src/components/controls/GridControls.tsx` | Tiered grid size warnings |
| `src/components/controls/ColorControls.tsx` | Glow/blur/combined effects warnings |
| `src/components/export/ExportPanel.tsx` | Export resolution and GIF duration warnings |
| `src/store/slices/preset.ts` | Add `thumbnail?: string` to `Preset` |
| `src/store/index.ts` | Update `savePreset`, add `viewportResetCount` to grid state |
| `src/components/controls/PresetLibrary.tsx` | Thumbnail capture + display |
| `src/components/canvas/CanvasPanel.tsx` | Subscribe to viewportResetCount, call handleFit |

---

### Steps

- [x] **Step 1** — Grid warnings in `GridControls.tsx` (3 tiers)
- [x] **Step 2** — Effects warnings in `ColorControls.tsx`
- [x] **Step 3** — Export warnings in `ExportPanel.tsx`
- [x] **Step 4** — `Preset` type + `savePreset` signature update
- [x] **Step 5** — Thumbnail capture and display in `PresetLibrary.tsx`
- [x] **Step 6** — `viewportResetCount` in store + CanvasPanel fit subscribe
- [x] **Step 7** — `tsc --noEmit` — zero errors
- [ ] **Step 8** — Manual test suite (Task 4 checklist) — _requires browser testing by user_
- [ ] **Step 9** — Fix any bugs found (Task 5) — _pending Step 8_
- [x] **Step 10** — Bundle check — PASS (111kB gzip main bundle; PixiJS/ffmpeg/gif.js all separate)
- [x] **Step 11** — Governance files (CHANGELOG.md, lessons.md, etc.)

---

### Acceptance Checks

**Safe Limits**
- [x] Grid size warnings appear at 8k (approaching), 10k (active), 40k (very large)
- [x] Effects glow warning appears above 15px
- [x] Effects blur warning appears above 8px
- [x] Combined effects warning appears when both glow and blur active
- [x] Animated export resolution warning appears above 3000px
- [x] GIF duration warning appears above 10s

**Preset Thumbnails**
- [x] Thumbnail generates on save and displays in library card
- [x] Placeholder shows when no thumbnail
- [x] Old presets (no thumbnail field) display placeholder gracefully

**Consistency**
- [ ] Loading preset A → B → A: all controls correct each time — _manual test pending_
- [ ] Loading a template resets viewport to fit-to-canvas — _manual test pending_
- [ ] Animation continues correctly after template load — _manual test pending_

**Bundle**
- [x] PixiJS absent from main bundle
- [x] ffmpeg.wasm absent from main bundle
- [x] gif.js absent from main bundle
- [x] Main bundle < 500kb gzipped (111kB)

**Governance**
- [x] CHANGELOG.md updated with v1.0 entry
- [x] All phase markers in tasks/todo.md updated to complete
- [x] tasks/lessons.md updated with Phase 18 lessons
- [x] All .md files present and untouched (not moved, not deleted)

---

## Phase 19: Advanced Mark Geometry — PLAN

### What this phase builds

Expands the mark system from 5 types to 12, introduces the `MarkGeometry`
interface as a richer replacement for `size: number`, adds a new `GeometrySlice`
to the store, and updates all four renderers + both export pipelines to use
the new signature. Mark types are organised into four named families in the UI.

---

### Infrastructure Assessment

**No new npm dependencies needed.** All new mark types are pure canvas draws.

---

### Architectural Decisions

**1. `MarkGeometry` is a fully-resolved per-call struct (zero lookups inside drawMark)**
  All field-driven mapping (dashLengthMode, dashThicknessMode) is resolved by the
  renderer *before* calling drawMark. drawMark receives only ready-to-draw numbers.

**2. `base_scale` = resolved px from sizeMode/sizeConfig — same as old `size` parameter**
  final_width  = geometry.width  * base_scale
  final_height = geometry.height * base_scale
  final_length = geometry.length * base_scale
  `thickness` stays in px (not multiplied by base_scale) — same as old DashOptions.thickness.

**3. `DashOptions` retained for `cap` only**
  options.length and options.thickness are ignored; those live in geometry now.
  The struct is kept to avoid renaming all call sites unnecessarily.

**4. `_scratchGeom` module-level scratch per renderer (zero allocation per cell)**
  Just like the current `_scratchDash` pattern.

**5. `GeometrySlice` stores per-mark-type geometry defaults**
  `geometryByType: Record<MarkType, MarkGeometryConfig>` — one config per type.
  Switching mark type reads that type's config for the controls.
  Config is serialised into presets and the share payload.

**6. `MarkGeometryConfig` (store) vs `MarkGeometry` (render)**
  Store holds the unresolved config values (no base_scale); renderer builds a
  fully-resolved MarkGeometry per cell before calling drawMark.

**7. Marks larger than one cell clip to canvas, not to cell**
  long-dash, bar, tapered-bar can overflow. No canvas clipping applied.
  Hit detection and animation delay still use only the base cell.

**8. SVG exporter: no drawMark — separate switch statement updated**
  SvgExporter.ts has its own shape->SVG element mapping. New mark types get
  their SVG equivalents added there.

**9. ReactExporter: local drawMark function — updated for new mark types**
  ReactExporter.ts has a private local drawMark that does not use the core one.
  Extended with new mark type cases (no signature change to that local fn).

---

### Mark Type Families

  Point Marks:     dot | ellipse | pixel
  Line Marks:      dash | long-dash | bar | tapered-bar
  Polygon Marks:   triangle | diamond | hexagon
  Composite Marks: corner-pair | cross

---

### MarkGeometry Interface (src/core/marks.ts)

```ts
export interface MarkGeometry {
  base_scale:   number   // replaces old `size` param — resolved px from sizeMode/sizeConfig
  width:        number   // width multiplier  (final_width  = width  * base_scale)
  height:       number   // height multiplier (final_height = height * base_scale)
  length:       number   // length multiplier (final_length = length * base_scale)
  thickness:    number   // stroke width in px (not multiplied by base_scale)
  aspect_ratio: number   // height/width for ellipse; 1.0 = circle
  head_size:    number   // head thickness multiplier for tapered-bar (x base_scale)
  tail_size:    number   // tail thickness multiplier for tapered-bar (x base_scale; 0 = point)
}
```

---

### MarkGeometryConfig (src/store/slices/geometry.ts)

Mirrors MarkGeometry but without base_scale (that is runtime-resolved per cell).
One config object per mark type, keyed by MarkType.

Per-type defaults:

| Type         | width | height | length | thickness | aspect_ratio | head_size | tail_size |
|---|---|---|---|---|---|---|---|
| dot          | 1.0   | 1.0    | 0.6    | 2         | 1.0          | 1.0       | 0.0       |
| ellipse      | 1.0   | 0.6    | 0.6    | 2         | 0.6          | 1.0       | 0.0       |
| pixel        | 1.0   | 1.0    | 0.6    | 2         | 1.0          | 1.0       | 0.0       |
| dash         | 1.0   | 1.0    | 0.6    | 2         | 1.0          | 1.0       | 0.0       |
| long-dash    | 1.0   | 1.0    | 1.5    | 2         | 1.0          | 1.0       | 0.0       |
| bar          | 1.0   | 1.0    | 0.8    | 8         | 1.0          | 1.0       | 0.0       |
| tapered-bar  | 1.0   | 1.0    | 0.8    | 8         | 1.0          | 1.0       | 0.2       |
| triangle     | 1.0   | 1.0    | 0.6    | 2         | 1.0          | 1.0       | 0.0       |
| diamond      | 1.0   | 1.0    | 0.6    | 2         | 1.0          | 1.0       | 0.0       |
| hexagon      | 1.0   | 1.0    | 0.6    | 2         | 1.0          | 1.0       | 0.0       |
| corner-pair  | 1.0   | 1.0    | 0.5    | 2         | 1.0          | 1.0       | 0.0       |
| cross        | 1.0   | 1.0    | 0.8    | 2         | 1.0          | 1.0       | 0.0       |

---

### New drawMark Signature

Old: drawMark(ctx, type, x, y, size: number, rotation, opacity, options: DashOptions, color)
New: drawMark(ctx, type, x, y, geometry: MarkGeometry, rotation, opacity, options: DashOptions, color)

`options` retains DashOptions type (only `cap` is used by drawMark going forward).

---

### New Mark Draw Implementations (in drawMark switch)

ellipse:
  rx = (geometry.width * geometry.base_scale) / 2
  ry = (geometry.height * geometry.base_scale) / 2
  ctx.ellipse(0, 0, rx, ry, 0, 0, TWO_PI)

long-dash (same code path as dash, length multiplier can exceed 1.0):
  len = geometry.length * geometry.base_scale
  moveTo(-len/2, 0) lineTo(len/2, 0)

bar (filled rect, no stroke):
  w = geometry.length * geometry.base_scale
  h = geometry.thickness
  fillRect(-w/2, -h/2, w, h)

tapered-bar (filled trapezoid):
  len = geometry.length * geometry.base_scale
  hw  = (geometry.head_size * geometry.base_scale) / 2   // half-width at head
  tw  = (geometry.tail_size * geometry.base_scale) / 2   // half-width at tail
  moveTo(-len/2, -hw) lineTo(len/2, -tw) lineTo(len/2, tw) lineTo(-len/2, hw) close fill

hexagon (regular hexagon, pointy-top):
  r = geometry.base_scale / 2
  6 vertices at 60-degree intervals starting at angle 0

corner-pair (two perpendicular lines meeting at (0,0)):
  leg = geometry.length * geometry.base_scale
  Line 1: (0, 0) to (leg, 0)
  Line 2: (0, 0) to (0, -leg)
  (visual corner orientation set by rotation)

cross (two perpendicular lines, centred at origin):
  arm = (geometry.length * geometry.base_scale) / 2
  Line 1: (-arm, 0) to (arm, 0)
  Line 2: (0, -arm) to (0, arm)
  strokeWidth = geometry.thickness

---

### Backward Compatibility Guarantee

  dot:   radius = base_scale / 2                     (same as old size / 2)
  pixel: w = h = width * base_scale = 1.0 * size     (same as old size)
  dash:  len = length * base_scale = 0.6 * size       (same as old size * options.length with length=0.6)

Guaranteed by per-type defaults in the table above.

---

### Renderer Scratch Pattern

Replace _scratchDash in each renderer with:
  const _scratchGeom: MarkGeometry = {
    base_scale: 1, width: 1, height: 1, length: 0.6,
    thickness: 2, aspect_ratio: 1, head_size: 1, tail_size: 0,
  };
Fill before each drawMark call. Zero allocation per cell.

---

### Callsite Impact Map

| File | Change |
|---|---|
| src/core/marks.ts | MarkType union, MarkGeometry interface, drawMark signature + new mark impls |
| src/store/slices/geometry.ts | NEW: GeometrySlice, MarkGeometryConfig, defaults |
| src/store/slices/marks.ts | Note DashOptions.length/thickness deprecated in comments |
| src/store/index.ts | Wire geometry slice; update savePreset/loadPreset/loadTemplate |
| src/core/share.ts | Add geometryByType to SharePayload |
| src/renderers/standard/CanvasRenderer.ts | _scratchGeom, new renderStandard params, drawMark call |
| src/renderers/performance/PixiRenderer.ts | markKey includes geometry, PixiFrameState, getTexture |
| src/renderers/export/ExportRenderer.ts | geometry in ExportConfig, updated drawMark call |
| src/renderers/export/AnimatedExportRenderer.ts | Updated drawMark call |
| src/renderers/export/SvgExporter.ts | New mark types in SVG switch |
| src/renderers/export/ReactExporter.ts | New mark types in local drawMark switch |
| src/components/canvas/CanvasPanel.tsx | Read geometry from store, pass to renderStandard |
| src/components/controls/MarksControls.tsx | Family selector, render GeometryControls |
| src/components/controls/GeometryControls.tsx | NEW: per-family dimension controls |
| src/core/marks.test.ts | NEW: unit tests for all mark types and geometry correctness |

---

### Steps

- [ ] **Step 1** -- MarkType union + MarkGeometry interface + updated drawMark in src/core/marks.ts
- [ ] **Step 2** -- Create src/store/slices/geometry.ts
- [ ] **Step 3** -- Wire geometry into src/store/index.ts (savePreset, loadPreset, loadTemplate)
- [ ] **Step 4** -- Add geometryByType to src/core/share.ts SharePayload
- [ ] **Step 5** -- Update CanvasRenderer.ts (_scratchGeom, renderStandard params, drawMark call)
- [ ] **Step 6** -- Update PixiRenderer.ts (markKey, PixiFrameState, getTexture)
- [ ] **Step 7** -- Update ExportRenderer.ts + AnimatedExportRenderer.ts
- [ ] **Step 8** -- Update SvgExporter.ts (new mark types to SVG primitives)
- [ ] **Step 9** -- Update ReactExporter.ts (new mark types in local function)
- [ ] **Step 10** -- Update CanvasPanel.tsx (read geometry from store, pass through)
- [ ] **Step 11** -- Create src/components/controls/GeometryControls.tsx
- [ ] **Step 12** -- Update MarksControls.tsx (family selector, integrate GeometryControls)
- [ ] **Step 13** -- Write unit tests in src/core/marks.test.ts
- [ ] **Step 14** -- tsc --noEmit -- zero errors
- [ ] **Step 15** -- Manual test all mark types, backward compat, export

---

### Acceptance Checks

- [ ] All existing mark types still render correctly (dot, pixel, dash, triangle, diamond)
- [ ] ellipse renders with independent width x height; aspect_ratio control visible
- [ ] long-dash extends beyond a single cell correctly
- [ ] bar renders as a thick filled rectangle
- [ ] tapered-bar narrows correctly from head to tail
- [ ] corner-pair renders two lines meeting at a corner
- [ ] cross renders two intersecting lines centred at origin
- [ ] hexagon renders as regular 6-sided polygon
- [ ] base_scale correctly scales width/height/length final dimensions
- [ ] thickness remains in px (not scaled by base_scale)
- [ ] Mark family selector shows Point / Line / Polygon / Composite
- [ ] Geometry controls show/hide correctly per mark type
- [ ] Switching mark type loads that type's stored geometry defaults
- [ ] Geometry serialised correctly in presets (save/reload)
- [ ] Geometry serialised correctly in share URL (encode/decode)
- [ ] long-dash, bar, tapered-bar visually overflow cell boundary
- [ ] Hit detection still uses base cell only
- [ ] Export PNG: all new mark types render correctly
- [ ] Export SVG: all new mark types have correct SVG primitives
- [ ] Export animated MP4/WebM: new marks animate correctly
- [ ] PixiJS texture cache invalidates when geometry changes
- [ ] Unit tests all pass
- [ ] tsc --noEmit passes clean
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 23: Cell Networking System

### Context
Phase 23 adds a cell networking system to GridMotion. Active cells can be connected with edges; connections are drawn as lines (or arrowed lines) between cell centers. This enables path systems, flow diagrams, and network visualisations as described in CONTEXT.md M9.

When no connections exist, behaviour is identical to before — zero regression.

---

### Architecture Decisions

**Connection storage — canonical edge strings:**
Connections stored as `string[]` where each string is a canonical edge: smaller ID first, colon-separated (e.g. `'r0c0:r0c1'`). Each undirected edge stored once. JSON-serializable, compact, dedup-trivial.

**Pre-built pair list for rAF — zero allocation:**
`connectionPairsRef` in CanvasPanel holds `Array<[Cell, Cell]>` rebuilt (outside rAF) whenever `connections` changes via Zustand subscribe. rAF loop iterates the array — no find, no new allocations.

**Connection style:**
```ts
interface ConnectionStyle {
  color:     string;               // default '#ffffff'
  opacity:   number;               // 0..1, default 0.3
  thickness: number;               // px, default 1
  lineStyle: 'solid' | 'dashed';  // default 'solid'
  arrow:     boolean;              // arrowhead at destination, default false
}
```

**Arrow mark — new MarkType:**
`'arrow'` added to the line family in `marks.ts`. Rendered as a line + filled triangular arrowhead using `g.head_size`. Controlled by existing geometry system — no new geometry fields required.

**Connect mode — pointer events in CanvasPanel:**
- `connectMode: 'off' | 'connect' | 'disconnect'` in NetworkSlice
- `pendingConnectCell: string | null` for rubber-band tracking
- `'connect'`: first pointer-down on active cell sets pendingConnectCell; second on different active cell calls addConnection; ESC or same-cell click cancels
- `'disconnect'`: pointer-down on active cell calls removeAllConnectionsForCell
- Rubber-band dotted line drawn in rAF overlay pass when pendingConnectCell is set

**Auto-connect:**
`autoConnect(activeIds: string[])` store action. Parses `r${row}c${col}` IDs, checks horizontal/vertical adjacency, adds canonical edges for all adjacent active pairs.

**Connection-aware mark rotation (optional toggle):**
When `connectionAwareRotation: boolean` is enabled and a cell has exactly one connection, mark rotation is overridden to point toward the connected cell. Cells with 0 or 2+ connections use the global rotation setting.

**Standard renderer — drawConnectionLines:**
Pure function added to `CanvasRenderer.ts`, called before the marks loop inside the viewport transform (connections appear behind marks). No allocation per call.

**Pixi renderer — PIXI.Graphics for connections:**
`this.connectionGfx` (PIXI.Graphics) added to PixiRenderer. Created in `init()`, added to stage below sprites. On each `updateFrame`, clear then redraw all edges.

**Export — connection lines in all export paths:**
ExportConfig gains `connections?: string[]`, `connectionStyle?: ConnectionStyle`, `cellsById?: Record<string, Cell>`. All export renderers draw connection lines before marks.

**SVG export:**
Connection lines as `<line>` elements inside `<g id="connections">` before the marks group.

**Preset round-trip:**
`network?: { connections: string[]; style: ConnectionStyle }` optional in Preset. Missing = empty network (backward compat).

**2 new templates:**
1. **Grid Flow** (12x12, all active): dash mark, directional-right field, auto-connect all neighbors, arrow+solid connections, sweep motion
2. **Node Network** (10x10, sparse active): dot mark, distance-euclidean field, radial connections, dashed connections, glow motion

---

### Files to Create (2)
| File | Purpose |
|---|---|
| `src/store/slices/network.ts` | NetworkSlice: connections, style, connectMode, pendingCell, all actions |
| `src/components/controls/NetworkControls.tsx` | UI: mode buttons, style controls, auto-connect, clear-all |

### Files to Modify (12)
| File | Change |
|---|---|
| `src/core/marks.ts` | Add `'arrow'` to MarkType union + MARK_FAMILIES line family + drawMark case |
| `src/store/slices/geometry.ts` | Add `'arrow'` entry to geometryDefaults |
| `src/store/index.ts` | Add NetworkSlice; update savePreset / loadPreset / loadTemplate |
| `src/store/slices/preset.ts` | Add optional `network?` to Preset interface |
| `src/store/slices/template.ts` | Add optional `network?` to Template interface; add 2 new templates |
| `src/renderers/standard/CanvasRenderer.ts` | drawConnectionLines + connections/style params + call before mark loop |
| `src/renderers/performance/PixiRenderer.ts` | connectionGfx field; PixiFrameState additions; draw in updateFrame; destroy in destroy() |
| `src/renderers/export/ExportRenderer.ts` | connections, connectionStyle, cellsById in ExportConfig; draw before marks |
| `src/renderers/export/SvgExporter.ts` | line elements for connections |
| `src/renderers/export/AnimatedExportRenderer.ts` | draw connection lines each frame |
| `src/components/canvas/CanvasPanel.tsx` | connectionPairsRef + subscribe rebuild; connect mode pointer logic; rubber-band overlay; wire new params |
| `src/components/controls/ControlsPanel.tsx` | Add Network section between Frame & Lasso and Export |

---

### Steps

- [ ] **Step 1** — `src/store/slices/network.ts`: ConnectionStyle, NetworkSlice, networkDefaults, canonicalEdge + parseId helpers, all actions
- [ ] **Step 2** — `src/core/marks.ts`: add `'arrow'` to MarkType + MARK_FAMILIES['line'] + drawMark case (line + filled arrowhead)
- [ ] **Step 3** — `src/store/slices/geometry.ts`: add `'arrow'` entry to geometryDefaults
- [ ] **Step 4** — `src/store/index.ts`: integrate NetworkSlice; update savePreset / loadPreset / loadTemplate
- [ ] **Step 5** — `src/store/slices/preset.ts`: add `network?` to Preset interface
- [ ] **Step 6** — `src/store/slices/template.ts`: add `network?` field to Template; add "Grid Flow" and "Node Network" templates
- [ ] **Step 7** — `src/renderers/standard/CanvasRenderer.ts`: drawConnectionLines pure function + params added to renderStandard + call before mark loop
- [ ] **Step 8** — `src/renderers/performance/PixiRenderer.ts`: connectionGfx field created in init(); PixiFrameState additions; clear+draw in updateFrame; destroy in destroy()
- [ ] **Step 9** — `src/renderers/export/ExportRenderer.ts`: ExportConfig additions + draw connection lines before marks
- [ ] **Step 10** — `src/renderers/export/SvgExporter.ts`: line elements for connection edges
- [ ] **Step 11** — `src/renderers/export/AnimatedExportRenderer.ts`: draw connection lines each frame
- [ ] **Step 12** — `src/components/canvas/CanvasPanel.tsx`: connectionPairsRef + Zustand subscribe to rebuild; connect mode pointer handling; rubber-band line overlay; wire all new params to renderers
- [ ] **Step 13** — `src/components/controls/NetworkControls.tsx`: Connect/Disconnect mode buttons; style controls (color, opacity, thickness, line style, arrow toggle); auto-connect button; clear-all button; connection count display; connection-aware rotation toggle
- [ ] **Step 14** — `src/components/controls/ControlsPanel.tsx`: add Network section
- [ ] **Step 15** — `npx tsc -p tsconfig.app.json --noEmit` — zero new errors
- [ ] **Step 16** — `npx vitest run` — all tests pass

---

### Acceptance Checks

- [ ] No connections -> rendering identical to Phase 22 (zero regression)
- [ ] Add connection between two cells -> line appears between cell centers
- [ ] Connection line respects style: color, opacity, thickness, solid/dashed
- [ ] Arrow style: arrowhead rendered at destination end
- [ ] Auto-connect: all adjacent horizontal/vertical active-cell pairs get connected
- [ ] Connect mode: pending cell highlighted; rubber-band line tracks cursor; second click completes edge
- [ ] Disconnect mode: click on cell removes all its connections
- [ ] ESC in connect mode cancels pending connection
- [ ] Arrow MarkType: renders as line + arrowhead, head_size controls arrowhead size
- [ ] Connection-aware rotation: cells with single connection auto-orient mark toward neighbor
- [ ] Connections drawn behind marks (marks overlay connections)
- [ ] PixiJS renderer: connections visible when in performance mode
- [ ] PNG export: connection lines present
- [ ] SVG export: line elements in output for each connection
- [ ] Animated export (MP4/WebM): connection lines stable across all frames
- [ ] Preset save/load round-trips connections and style correctly
- [ ] Old presets (no network field) load without error, default to empty network
- [ ] "Grid Flow" template loads correctly
- [ ] "Node Network" template loads correctly
- [ ] Network Controls section visible in right panel
- [ ] Connection count displayed in UI
- [ ] tsc: zero new errors
- [ ] vitest: all tests pass
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched


---

# Phase 24: Text Input

## Overview

Two independent text modes, coexisting with all existing systems:

- **Text Mode A (Grid Mask)** -- rasterise text to an offscreen canvas, sample cell centres, activate matching cells as a grid mask. One-time operation. Result is just cells -- text loses its identity.
- **Text Mode B (Canvas Overlay)** -- render text directly on the canvas after marks in the rAF loop. Stays as live text. Included in all exports.

---

## Architecture

### src/core/text.ts -- pure rasterisation function

Signature:
  rasteriseText(text, font, weight, fontSize, gridCols, gridRows, cellSize, rowGap, colGap, alignment, fillMode): string[]

Implementation:
1. strideX = cellSize + colGap, strideY = cellSize + rowGap
2. Offscreen canvas: width = cols*strideX - colGap, height = rows*strideY - rowGap
3. ctx.font = weight + fontSize + font, textBaseline = middle
4. Compute x based on alignment (0 | canvasW/2 | canvasW), draw at (x, canvasH/2)
5. getImageData -- single read, no per-cell calls
6. For each cell (row, col): sample alpha at centre pixel
7. filled: alpha > 128 -> active
8. outline: collect filled set, keep only cells with >= 1 unfilled 4-neighbour
9. Return string[] of active CellIds

Font loading caveat: caller must await document.fonts.load(...) for non-system fonts. rasteriseText is synchronous.

---

### src/store/slices/text.ts -- TextSlice

Interfaces:
  TextMaskConfig { text, font, weight, fontSize, alignment, fillMode }
  TextOverlayConfig { content, font, weight, fontSize, color, opacity, alignment, positionX, positionY, visible }
  TextSlice { textMode, maskConfig, overlayConfig, setTextMode, setMaskConfig, setOverlayConfig }

Defaults:
  textMode: mask
  maskConfig: { text: empty, font: sans-serif, weight: 700, fontSize: 80, alignment: center, fillMode: filled }
  overlayConfig: { content: empty, font: DM Mono, weight: 400, fontSize: 24, color: #ffffff, opacity: 0.6, alignment: left, positionX: 0.05, positionY: 0.92, visible: true }

convertToGrid lives in store/index.ts (needs grid state + setActiveCells):
  async action -- await document.fonts.load if non-system font, call rasteriseText, build activeCells record, call set({ activeCells })

---

### Overlay rendering positions

All renderers use world-space coordinates:
  tx = offsetX + positionX * gridW
  ty = offsetY + positionY * gridH
  fontSize = ov.fontSize (world px, scales with viewport zoom in live canvas)

Export (ExportRenderer, AnimatedExportRenderer): reset ctx to identity before drawing text, multiply coords by fitScale*scale.

SVG: output a text element with font-family, font-weight, font-size, fill, opacity.
  alignment mapping: left->start, center->middle, right->end (text-anchor)
  Use dominant-baseline=hanging.

PixiJS: PIXI.Text at world coordinates (stage already has viewport transform); zIndex 1000; update style only when key (content+font+weight+size+color+opacity+alignment) changes.

---

### Text overlay drag (CanvasPanel.tsx)

- overlayConfigRef: ref synced to store via subscribe
- gridWRef / gridHRef: computed from rows/cols/cellSize/gaps, updated on grid change
- Screen pos of overlay: screenX = sv.offsetX + (offsetX + positionX*gridW)*sv.scale
- Hover: if cursor within 24px of screen pos AND textMode===overlay, cursor=grab
- Drag: on pointerdown near text, set isDraggingOverlayRef=true, consume event
- Move: positionX = clamp((worldX - offsetX) / gridW, 0, 1), call setOverlayConfig
- Up: clear isDraggingOverlayRef

---

### Rasterisation preview (TextControls.tsx)

Small canvas (ref previewRef) -- redraws on maskConfig change:
1. Call rasteriseText with current settings (try/catch for unloaded fonts)
2. Draw 4px cells on dark background, active cells filled white
3. Font loading: call document.fonts.load(...) then trigger re-draw
Preview does not modify store -- read-only

---

### Google Fonts

index.html: load Inter (100,300,400,600,700,900), Space Grotesk (300,400,600,700), DM Mono (300,400) via Google Fonts link tag.
Font options in selector: [sans-serif, serif, monospace, Inter, Space Grotesk, DM Mono]

---

### Built-in text templates

Template 1 -- id: text-bold-m, name: Bold M, category: A
  Grid 20x20, dot mark, radial-distance field, pulse animation
  activateMask: none (user clicks Convert to Grid)
  text.maskConfig: { text: M, font: Space Grotesk, weight: 900, fontSize: 160, alignment: center, fillMode: filled }

Template 2 -- id: text-motif-overlay, name: Motif Overlay, category: A
  Grid 30x30, dot mark, fixed size, pulse animation, black bg
  activateMask: all
  text.overlayConfig: { content: Motif, font: DM Mono, weight: 400, fontSize: 20, color: #ffffff, opacity: 0.6, alignment: left, positionX: 0.04, positionY: 0.9, visible: true }

---

## Files to Create (3)

| File | Purpose |
|------|---------|
| src/core/text.ts | rasteriseText pure function |
| src/store/slices/text.ts | TextMaskConfig + TextOverlayConfig + TextSlice |
| src/components/controls/TextControls.tsx | Grid Mask + Canvas Overlay UI panels |

## Files to Modify (11)

| File | Change |
|------|--------|
| index.html | Google Fonts link (Inter, Space Grotesk, DM Mono) |
| src/store/index.ts | Wire TextSlice; convertToGrid action; savePreset/loadPreset/loadTemplate |
| src/store/slices/preset.ts | Add optional text? to Preset |
| src/store/slices/template.ts | Add optional text? to Template; add 2 built-in text templates |
| src/components/controls/ControlsPanel.tsx | Add Text section between Mask and Export |
| src/components/canvas/CanvasPanel.tsx | overlayConfigRef; gridWRef/gridHRef; overlay render after blob; drag interaction |
| src/renderers/export/ExportRenderer.ts | textOverlayConfig in ExportConfig; render after marks |
| src/renderers/export/SvgExporter.ts | SVG text element |
| src/renderers/export/AnimatedExportRenderer.ts | Overlay each frame |
| src/components/export/ExportPanel.tsx | Pass textOverlayConfig to both cfg objects |
| src/renderers/performance/PixiRenderer.ts | textOverlayConfig in PixiFrameState; PIXI.Text overlay |

---

## Step Checklist

- [ ] Step 1 -- src/core/text.ts: rasteriseText (filled + outline, getImageData, alignment)
- [ ] Step 2 -- src/store/slices/text.ts: TextMaskConfig + TextOverlayConfig + TextSlice + textDefaults
- [ ] Step 3 -- src/store/index.ts: wire TextSlice; convertToGrid action; savePreset/loadPreset/loadTemplate text round-trip
- [ ] Step 4 -- src/store/slices/preset.ts: add text? to Preset interface
- [ ] Step 5 -- src/store/slices/template.ts: add text? to Template; add Bold M and Motif Overlay templates
- [ ] Step 6 -- index.html: Google Fonts link
- [ ] Step 7 -- src/components/controls/TextControls.tsx: mode tabs; Grid Mask controls (text, font, weight, size, fill mode, alignment, preview canvas, Convert button); Canvas Overlay controls (text, font, weight, size, color, opacity, alignment, position X/Y, visible)
- [ ] Step 8 -- src/components/controls/ControlsPanel.tsx: import TextControls; add Text section
- [ ] Step 9 -- src/components/canvas/CanvasPanel.tsx: overlayConfigRef; gridWRef/gridHRef; render overlay after blob; drag interaction in pointer handlers
- [ ] Step 10 -- src/renderers/export/ExportRenderer.ts: textOverlayConfig in ExportConfig; render text after marks
- [ ] Step 11 -- src/renderers/export/SvgExporter.ts: SVG text element with correct attributes
- [ ] Step 12 -- src/renderers/export/AnimatedExportRenderer.ts: text overlay each frame
- [ ] Step 13 -- src/components/export/ExportPanel.tsx: pass textOverlayConfig in both cfg objects
- [ ] Step 14 -- src/renderers/performance/PixiRenderer.ts: textOverlayConfig in PixiFrameState; PIXI.Text overlay; destroy cleanup
- [ ] Step 15 -- npx tsc -p tsconfig.app.json --noEmit + npx vitest run

---

## Acceptance Checks

Text Mode A (Grid Mask)
- [ ] Text input converts to active cells correctly
- [ ] Font family change produces visibly different cell patterns
- [ ] Font weight 900 fills more cells than weight 100
- [ ] Font size slider changes how many cells are activated
- [ ] Filled mode activates interior cells
- [ ] Outline mode activates only edge cells
- [ ] Alignment affects horizontal position of activated cells
- [ ] Rasterisation preview updates in real time
- [ ] Convert to Grid replaces current mask correctly
- [ ] Converted cells can be further edited with selection tools

Text Mode B (Canvas Overlay)
- [ ] Text renders on canvas after marks
- [ ] Font, weight, size, color, opacity all work correctly
- [ ] Text can be repositioned by dragging
- [ ] Position X/Y inputs work correctly
- [ ] Visible toggle shows/hides overlay
- [ ] Text overlay included in PNG export
- [ ] Text overlay included as SVG text element in SVG export
- [ ] Text overlay included in MP4/GIF animated export

Store and Presets
- [ ] Mode A settings serialise and restore in presets
- [ ] Mode B overlay serialises and restores in presets
- [ ] Bold M template loads with text settings pre-filled
- [ ] Motif Overlay template loads with overlay visible on canvas
- [ ] Old presets (no text field) load without error

General
- [ ] tsc --noEmit passes clean (no new errors in modified files)
- [ ] All 99 vitest tests pass
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

# Phase 25: Grid Size Expansion and Performance

## Pre-Implementation Analysis

### What is already correct (no changes needed)

- **`getCellAt`** — O(1) via `Math.floor((px - offsetX) / strideX)`. No spatial grid needed.
- **`getCellsInRect`** — O(result_size) via row/col range scan. Already a spatial range query.
- **`computeLassoSelection`** — Has bounding-box pre-filter; only runs ray-cast on cells in bbox.
- **rAF state snapshot** — `useStore.getState()` called once at top of rAF loop.
- **Flow noise caching** — `computeField` is called only on field config change (subscribeWithSelector), not per frame.
- **Typed array pre-allocation** — `fieldValuesRef`, `delayValuesRef`, `noiseValuesRef` are Float32Array, allocated outside rAF.
- **PixiJS sprite loops** — Already indexed for loops in `updateFrame`.

### Issues that must be fixed

1. **Grid cap = 200**: `GridControls.tsx` clamps rows/cols to 200. Input `max` also 200. Must raise to 500.
2. **Warning thresholds**: VERY_LARGE = 40k (200×200). Must add 250×250 and 400×400 thresholds.
3. **`for (const group of mergeGroupsRef.current)`** in `CanvasPanel.tsx` rAF — `for...of` creates an iterator object. Violates "no allocation in rAF" rule. Fix to indexed for loop.
4. **No viewport culling in `renderStandard`** — iterates all 250k cells even if 95% are off-screen when zoomed in. This is the single biggest perf win.
5. **PixiJS: no dirty tracking** — When animation is paused, `updateFrame` still updates all N sprites every frame. With dirty tracking, paused static views cost near zero.
6. **PixiJS: `PIXI.Container` for sprites** — Should use `PIXI.ParticleContainer` for GPU-batched mark rendering.
7. **No field computation timing** — Need to time `computeField` and warn in UI if > 16ms.
8. **No performance debug overlay** — Spec requires Shift+P overlay showing FPS, cell count, renderer, field time, visible cells, groups.
9. **Merge group rendering**: no viewport cull, no max-group cap.

---

## Implementation Steps

### Step 1 — Grid cap and warning thresholds  [`src/components/controls/GridControls.tsx`]
- Change `handleRows`/`handleCols` clamp from `Math.min(200, ...)` to `Math.min(500, ...)`
- Change `max={200}` attrs on both inputs to `max={500}`
- Replace `VERY_LARGE = 40_000` with three named thresholds:
  - `WARN_PERF = 10_000` (existing threshold — "Performance renderer active")
  - `WARN_VERY_LARGE = 62_500` (250×250) — "Very large grid — Performance renderer required"
  - `WARN_EXTREME = 160_000` (400×400) — "Extremely large grid — export may be slow"
- Update the warning message JSX to use the new 4-tier system (approaching → perf → very large → extreme)

### Step 2 — rAF `for...of` fix  [`src/components/canvas/CanvasPanel.tsx`]
- Replace `for (const group of mergeGroupsRef.current)` with indexed for loop:
  ```ts
  for (let gi = 0; gi < mergeGroupsRef.current.length; gi++) {
    const group = mergeGroupsRef.current[gi]!;
    ...
  }
  ```
- Audit full rAF loop for any other `for...of` — fix any found.

### Step 3 — Viewport culling in standard renderer  [`src/renderers/standard/CanvasRenderer.ts`, `src/components/canvas/CanvasPanel.tsx`]

**CanvasRenderer.ts changes:**
- Add optional param `cullBounds?: { minRow: number; maxRow: number; minCol: number; maxCol: number }` to `renderStandard` (after existing params)
- When `cullBounds` is provided, replace the flat `for (let i = 0; i < cells.length; i++)` loop with nested row/col range loop:
  ```ts
  const rStart = cullBounds?.minRow ?? 0;
  const rEnd   = cullBounds?.maxRow ?? rows - 1;
  const cStart = cullBounds?.minCol ?? 0;
  const cEnd   = cullBounds?.maxCol ?? cols - 1;
  for (let r = rStart; r <= rEnd; r++) {
    for (let c = cStart; c <= cEnd; c++) {
      const i = r * cols + c;
      const cell = cells[i];
      ...
    }
  }
  ```
- Add `rows: number` and `cols: number` to `renderStandard` parameters (needed for the nested loop to compute `i = r * cols + c`)

**CanvasPanel.tsx changes:**
- Before calling `renderStandard`, compute cull bounds from viewport:
  ```ts
  const strideX = cellSize + colGap;
  const strideY = cellSize + rowGap;
  const vpMinX = (-sv.offsetX) / sv.scale;
  const vpMaxX = (canvas.width - sv.offsetX) / sv.scale;
  const vpMinY = (-sv.offsetY) / sv.scale;
  const vpMaxY = (canvas.height - sv.offsetY) / sv.scale;
  const cullBounds = {
    minRow: Math.max(0, Math.floor((vpMinY - offsetYRef.current) / strideY)),
    maxRow: Math.min(rows - 1, Math.ceil((vpMaxY - offsetYRef.current) / strideY)),
    minCol: Math.max(0, Math.floor((vpMinX - offsetXRef.current) / strideX)),
    maxCol: Math.min(cols - 1, Math.ceil((vpMaxX - offsetXRef.current) / strideX)),
  };
  ```
- Pass `cullBounds`, `rows`, `cols` to `renderStandard`

**Caveat**: Connection lines (`drawConnectionLines`) are still drawn for all pairs. Add a viewport check there too: skip pairs where both endpoints are off-screen.

### Step 4 — Field computation timing  [`src/components/canvas/CanvasPanel.tsx`]
- Add `fieldComputeTimeRef = useRef(0)` — stores last computeField duration in ms
- Wrap `computeField` call with `performance.now()`:
  ```ts
  const t0 = performance.now();
  fieldValuesRef.current = computeField(...);
  fieldComputeTimeRef.current = performance.now() - t0;
  ```
- Add a small warning to GridControls: subscribe to field config changes and check time. OR expose `fieldComputeTimeRef` via a React state that's only updated when time > 16ms (to avoid re-rendering every field recompute).
- Simplest approach: add `fieldComputeMs` to a small `perfStats` ref in CanvasPanel; include it in the perf overlay (Step 8). For the GridControls warning, use a separate Zustand flag `fieldComputeSlow: boolean` set via `setFieldComputeSlow` — toggled from CanvasPanel after recompute. Update GridControls to show warning if `fieldComputeSlow`.

### Step 5 — Merge group viewport cull + 50-group cap  [`src/components/canvas/CanvasPanel.tsx`]
- In the merge rendering block (after renderStandard), before the group loop:
  - Cap at max 50 groups: `const groupsToDraw = mergeGroupsRef.current.slice(0, 50)`
  - For each group, compute a bounding box from group cell positions
  - Skip the group if its bbox does not intersect the viewport screen rect
  - Use the cull rect already computed in Step 3

### Step 6 — PixiJS: skip update when paused and static  [`src/renderers/performance/PixiRenderer.ts`]
- Add `private lastStateKey = ''` — hash of fields that would change sprite visuals
- Add `private wasPlaying = false`
- At start of `updateFrame`: build a state key from `(isPlaying, elapsed rounded to frame, activeCells change count, fieldValues checksum)`
- If not playing and stateKey === lastStateKey: call `this.app.renderer.render(this.app.stage)` and return early (skip all sprite updates)
- Use a simple `Uint32Array` to store a "generation counter" for activeCells — increment on every toggleCell from store rather than hashing the whole Record

Actually simpler: track `lastElapsed` and `lastActiveVersion`. If `!state.isPlaying && state.activeCells === lastActiveCells && lastElapsed === elapsed`: early return. Since `activeCells` is the same object reference when unchanged in Zustand (Zustand replaces on every set), pass `activeVersion: number` (an integer incremented by the store every time activeCells changes) alongside the frame state.

Better yet: add `activeVersion: number` to `PixiFrameState` — incremented in Zustand store whenever activeCells mutates. Then in `updateFrame`: if `!isPlaying && activeVersion === lastActiveVersion && fieldValuesVersion === lastFieldVersion`: early return.

Add `activeCellsVersion: number` and `fieldValuesVersion: number` counters to the Zustand grid and field slices.

### Step 7 — PixiJS: ParticleContainer for marks  [`src/renderers/performance/PixiRenderer.ts`]
- Add `private particleContainer: any = null` alongside existing sprite pool
- In `init()`: create `this.particleContainer = new this.PIXI.ParticleContainer(300000, { uvs: true, tint: true, alpha: true, rotation: true, scale: true })` and add to stage
- In `ensureSprites()`: create sprites as `new this.PIXI.Sprite(texture)` and add to `particleContainer` instead of `app.stage`
- connectionGfx and blobSprite remain on `app.stage` (they can't go in ParticleContainer)
- Adjust `app.stage.sortableChildren` if needed for z-ordering
- Keep zIndex on blobSprite to ensure it renders above ParticleContainer

**Note**: PixiJS v8 ParticleContainer requires all sprites to use the same base texture. Since we use one texture (or rebuild on mark type change), this should work fine.

### Step 8 — Performance debug overlay  [`src/components/canvas/CanvasPanel.tsx`]
- Add `showPerfOverlay` React state (default false)
- Add keyboard listener: `Shift+P` toggles it
- Add `perfStatsRef = useRef({ fps: 0, frameCount: 0, lastFpsTime: 0, visibleCells: 0, fieldComputeMs: 0 })`
- Update FPS counter inside rAF: count frames, compute fps every second
- Update `visibleCells` from `(maxRow - minRow + 1) * (maxCol - minCol + 1)` after cull bounds computed
- Render overlay div (absolute positioned, top-left of canvas, pointer-events: none):
  ```
  FPS: 60
  Cells: 250,000
  Renderer: Performance (PixiJS)
  Field time: 12ms
  Visible: 15,000
  Groups: 3
  ```
- Never visible in production exports (overlay is a DOM element, not drawn on canvas)

### Step 9 — Governance updates  (at end)
- CHANGELOG.md: add Phase 25 entry
- ARCHITECTURE.md: update grid size cap, PERFORMANCE_THRESHOLD section, viewport culling note

---

## Files Changed

| File | Change |
|------|--------|
| `src/components/controls/GridControls.tsx` | Steps 1, 4 (slow field warning) |
| `src/components/canvas/CanvasPanel.tsx` | Steps 2, 3, 4, 5, 8 |
| `src/renderers/standard/CanvasRenderer.ts` | Step 3 (viewport culling) |
| `src/renderers/performance/PixiRenderer.ts` | Steps 6, 7 |
| `src/store/slices/grid.ts` | Step 6 (activeCellsVersion counter) |
| `src/store/slices/field.ts` | Step 6 (fieldValuesVersion counter) |
| `src/store/index.ts` | Step 6 (version increment in setActive/toggleCell/etc) |
| `CHANGELOG.md` | Step 9 |
| `ARCHITECTURE.md` | Step 9 |

---

## Acceptance Checks

Grid Size
- [ ] Rows/cols input accepts values up to 500
- [ ] 500×500 grid generates without crash
- [ ] Warning shown at 250×250 — "Performance renderer required"
- [ ] Hard warning shown at 400×400 — "Extremely large grid — export may be slow"

rAF Loop
- [ ] No `for...of` inside rAF loop — verified by code review
- [ ] No object allocation inside rAF loop per cell
- [ ] State snapshot taken before loop, not inside

Hit Detection and Selection
- [ ] Click-to-toggle correct at 500×500 in < 16ms (already O(1) — verify works)
- [ ] Drag selection correct at 500×500 without freeze (already O(result) — verify works)
- [ ] Lasso selection correct at 500×500 in < 16ms (bbox pre-filter already in — verify works)
- [ ] All interactions work correctly through zoom and pan

Field Computation
- [ ] computeField at 500×500 completes in < 100ms
- [ ] Flow noise cached correctly — only recomputes when config changes
- [ ] Field computation slow warning visible in GridControls when > 16ms

Performance Renderer (PixiJS)
- [ ] ParticleContainer used for mark sprites
- [ ] Static paused view skips sprite update loop (dirty tracking)
- [ ] 500×500 dot marks pulse animation: 30fps minimum

Viewport Culling
- [ ] Only visible cells drawn in standard renderer
- [ ] Culling correct through zoom and pan
- [ ] Significant FPS improvement when zoomed in on large grid

Merge Rendering
- [ ] Max 50 merge groups rendered per frame
- [ ] Off-screen groups skipped correctly
- [ ] for...of removed from merge group loop

Performance Debug Overlay
- [ ] Shift+P toggles performance overlay
- [ ] FPS, cell count, renderer, field time, visible cells, groups all shown
- [ ] Overlay not visible in exports

Exports
- [ ] PNG 500×500 grid at 1× completes without crash
- [ ] PNG 200×200 at 4× completes without crash
- [ ] Animated MP4 200×200 at 1500px completes

Governance
- [ ] CHANGELOG.md updated
- [ ] ARCHITECTURE.md updated
- [ ] tsc -p tsconfig.app.json --noEmit: no new errors in changed files
- [ ] All 99 vitest tests pass
- [ ] All .md files in root and tasks/ are untouched

---

# Phase 26: Noise System Expansion (Grain, Wave, Turbulence)

## Pre-Implementation Analysis

### Current state

- `flow-noise` is one of 10 `FieldType` values in `src/core/field.ts`
- `FlowNoiseConfig` has: `scale`, `octaves`, `persistence`, `lacunarity`, `seed`
- `flowNoiseConfig` lives in `FieldSlice` and is serialised in presets as `Preset.field.flowNoise`
- `FieldControls.tsx` shows Flow params in a conditional block beneath the Noise group
- The field subscribe key in `CanvasPanel.tsx` includes each flow config field individually
- `computeField` dispatches on `fieldType` via a switch — clean extension point

### Architecture decisions

**Approach**: Add 3 new `FieldType` values (`'grain-noise'`, `'wave-noise'`, `'turbulence-noise'`) following the existing pattern. Keep `flowNoiseConfig` entirely untouched for backward compat.

**Unified NoiseConfig**: Instead of 3 separate config objects, one `NoiseConfig` interface holds all params for the 3 new modes. Unused fields for a given mode are ignored. Single `setNoiseConfig(patch)` action. This is simpler than 3 separate slice fields and setters.

**`strength` (shared)**: Blends computed noise toward flat 0.5:
```ts
out[i] = 0.5 + (out[i] - 0.5) * strength; // keeps output in [0,1] when strength ≤ 1
```

**Grain with `spread`**: Block-based clustering — map each cell to a grid block of size `Math.round(spread * maxBlockSize)`, assign per-block deterministic random. Blend between per-cell and per-block value by `spread`. Deterministic hash: `fxhash(seed ^ (row * 73856093 ^ col * 19349663))`.

**Grain with `density`**: Power curve on the raw output: `out[i] = Math.pow(raw, exponent)` where `exponent = density < 0.5 ? 1 / Math.max(0.05, density * 2) : (1 - density) * 2`. This darkens at low density, brightens at high.

**Wave**: `dot = nx * cos(angle) + ny * sin(angle)`. Value = `(sin(dot * freq * TWO_PI + phase * TWO_PI) + 1) / 2`. The shared `scale` (0..1) modulates `freq`: `effectiveFreq = frequency * (0.2 + scale * 0.8)`. No normalise needed — sine already produces 0..1.

**Turbulence**: Build on `createNoise2D(seededRandom(seed))` (same as flow). With swirl, warp sample coordinates before octave loop. Cap `complexity` at `min(complexity, 4)` when `n > 10_000`. Apply `strength` after octave sum.

**`fieldComputeSlow: boolean` in FieldSlice**: Set by `CanvasPanel.recomputeField()` when timing > 50ms. `FieldControls` reads it and shows a small amber warning. Already have `fieldComputeMsRef` from Phase 25.

**Preset / template serialisation**: `FieldConfig` gets `noiseConfig?: NoiseConfig`. `savePreset` appends `noiseConfig: s.noiseConfig`. `loadPreset`/`loadTemplate` restore with fallback to `NOISE_DEFAULTS`.

**No changes needed to**: CanvasRenderer, PixiRenderer, ExportRenderer, marks.ts, motion.ts. The noise output feeds into the existing `fieldValuesRef` float array — all downstream systems consume it identically.

---

## Implementation Steps

### Step 1 — `src/core/field.ts` — new interfaces + compute functions

Add to `FieldType`:
```ts
| 'grain-noise'
| 'wave-noise'
| 'turbulence-noise'
```

Add `NoiseConfig` interface:
```ts
export interface NoiseConfig {
  strength: number;   // 0..1 — amplitude of variation
  scale: number;      // 0..1 — spatial zoom (meaning varies per mode)
  seed: number;       // 0..99 — deterministic seed (grain + turbulence)
  // Grain
  density: number;    // 0..1 — distribution bias (0=dark/sparse, 1=bright/dense)
  spread: number;     // 0..1 — spatial clustering size
  // Wave
  frequency: number;  // 1..20 — cycle count across grid
  direction: number;  // 0..180° — wave propagation angle
  phase: number;      // 0..1 — pattern offset
  // Turbulence
  intensity: number;  // 0..1 — distortion strength
  complexity: number; // 1..6 — octave count (capped at 4 when n > 10k)
  swirl: number;      // 0..1 — rotational warp
}
```

Add `noiseConfig?: NoiseConfig` to `FieldConfig`.

Add private helper `fxhash(n: number): number` — deterministic 32-bit hash used for grain.

Add `computeGrain`, `computeWave`, `computeTurbulence` as private helpers inside `field.ts`.

Add 3 new cases to the `computeField` switch:
- `case 'grain-noise'`: call `computeGrain(out, cells, cfg.noiseConfig ?? NOISE_DEFAULTS)`
- `case 'wave-noise'`: call `computeWave(out, cells, cfg.noiseConfig ?? NOISE_DEFAULTS)`
- `case 'turbulence-noise'`: call `computeTurbulence(out, cells, cfg.noiseConfig ?? NOISE_DEFAULTS, n)`

Export `NoiseConfig` and add `export const NOISE_DEFAULTS: NoiseConfig`.

**Grain implementation detail:**
```ts
function computeGrain(out, cells, cfg) {
  const { strength, scale, seed, density, spread } = cfg;
  const n = cells.length;
  const maxBlock = Math.max(1, Math.round(scale * 20 + 1));
  for (let i = 0; i < n; i++) {
    const cell = cells[i];
    // Per-cell raw value
    const cellHash = fxhash(seed * 1000 + cell.row * 73856093 ^ cell.col * 19349663);
    const rawCell = (cellHash >>> 0) / 0x100000000;
    // Per-block value (for spread clustering)
    const bRow = Math.floor(cell.row / maxBlock);
    const bCol = Math.floor(cell.col / maxBlock);
    const blockHash = fxhash(seed * 999 + bRow * 73856093 ^ bCol * 19349663);
    const rawBlock = (blockHash >>> 0) / 0x100000000;
    // Blend by spread
    const raw = rawCell * (1 - spread) + rawBlock * spread;
    // Apply density (power curve)
    const exp = density < 0.5
      ? 1 / Math.max(0.05, density * 2)
      : Math.max(0.05, (1 - density) * 2);
    const shaped = Math.pow(Math.max(0, Math.min(1, raw)), exp);
    // Apply strength
    out[i] = 0.5 + (shaped - 0.5) * strength;
  }
}
```

**Wave implementation detail:**
```ts
function computeWave(out, cells, cfg) {
  const { strength, scale, frequency, direction, phase } = cfg;
  const angle = direction * Math.PI / 180;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const effectiveFreq = frequency * (0.2 + scale * 0.8);
  for (let i = 0; i < n; i++) {
    const dot = cells[i].nx * cosA + cells[i].ny * sinA;
    const raw = (Math.sin(dot * effectiveFreq * TWO_PI + phase * TWO_PI) + 1) * 0.5;
    out[i] = 0.5 + (raw - 0.5) * strength;
  }
  // No normalise — sine output is already bounded
}
```

**Turbulence implementation detail:**
```ts
function computeTurbulence(out, cells, cfg, n) {
  const { strength, scale, seed, intensity, complexity, swirl } = cfg;
  const cappedComplexity = n > 10_000 ? Math.min(complexity, 4) : complexity;
  const noise2D = createNoise2D(seededRandom(seed));
  const baseScale = 1 + scale * 4;
  for (let i = 0; i < n; i++) {
    let nx = cells[i].nx;
    let ny = cells[i].ny;
    // Swirl: warp coords by base noise
    if (swirl > 0) {
      const warpAngle = swirl * noise2D(nx * baseScale, ny * baseScale) * TWO_PI * intensity;
      const cosW = Math.cos(warpAngle);
      const sinW = Math.sin(warpAngle);
      const wx = nx * cosW - ny * sinW;
      const wy = nx * sinW + ny * cosW;
      nx = wx; ny = wy;
    }
    // Octave sum
    let value = 0; let amp = 1; let freq = baseScale; let ampMax = 0;
    for (let oct = 0; oct < cappedComplexity; oct++) {
      value  += Math.abs(noise2D(nx * freq, ny * freq)) * amp;
      ampMax += amp;
      amp    *= 0.5;
      freq   *= 2.0;
    }
    const raw = ampMax > 0 ? value / ampMax : 0.5;
    out[i] = 0.5 + (raw - 0.5) * strength;
  }
  normalise(out, n);
}
```

### Step 2 — `src/store/slices/field.ts` — new config + slice field

- Import `NoiseConfig` from `'../../core/field'`
- Export `NOISE_DEFAULTS: NoiseConfig`
- Add `noiseConfig: NoiseConfig` to `FieldSlice`
- Add `fieldComputeSlow: boolean` to `FieldSlice`
- Add `setNoiseConfig: (patch: Partial<NoiseConfig>) => void`
- Add `setFieldComputeSlow: (slow: boolean) => void`
- Add to `fieldDefaults`: `noiseConfig: { ...NOISE_DEFAULTS }`, `fieldComputeSlow: false`

### Step 3 — `src/store/index.ts` — wire actions + preset serialisation

- Import `NoiseConfig`, `NOISE_DEFAULTS` from field slice
- Wire `setNoiseConfig` and `setFieldComputeSlow` actions
- Extend field subscribe key in CanvasPanel... wait, subscribe is in CanvasPanel, not index.ts
- Extend `savePreset` field block: add `noiseConfig: s.noiseConfig`
- Extend `loadPreset`: add `noiseConfig: preset.field.noiseConfig ?? { ...NOISE_DEFAULTS }`
- Extend `loadTemplate`: add `noiseConfig: t.field?.noiseConfig ?? { ...NOISE_DEFAULTS }`
- Extend `computeField` call in `recomputeField` to pass `noiseConfig`: update the `FieldConfig` built in `recomputeField()` to include `noiseConfig: s.noiseConfig`

### Step 4 — `src/components/canvas/CanvasPanel.tsx` — subscribe key + slow warning

- In `recomputeField()`: after timing, call `useStore.getState().setFieldComputeSlow(fieldComputeMsRef.current > 50)`
- In field subscribe key: add `JSON.stringify(state.noiseConfig)` to the key string (simpler than listing 9 new fields individually)

### Step 5 — `src/components/controls/FieldControls.tsx` — expand Noise section

- Add `'grain-noise'`, `'wave-noise'`, `'turbulence-noise'` to `FIELD_GROUPS.Noise` alongside `'flow-noise'`
- Add `noiseConfig`, `setNoiseConfig`, `fieldComputeSlow` selectors
- Rename existing `isFlowNoise` flag; add `isGrainNoise`, `isWaveNoise`, `isTurbulence` flags
- Add conditional param sections:
  - Grain: Strength, Scale, Density, Spread, Seed
  - Wave: Strength, Scale, Frequency (1..20), Direction (0°..180°), Phase (0..1)
  - Turbulence: Strength, Scale, Intensity, Complexity (1..6), Swirl, Seed
- Show amber warning text if `fieldComputeSlow`
- Keep existing flow params block unchanged

### Step 6 — `src/store/slices/preset.ts` — add `noiseConfig` to Preset.field

Preset.field is typed as `FieldConfig`. Since I'm adding `noiseConfig?` to `FieldConfig`, the type update is automatic. No change to `preset.ts` needed unless I need to add `noiseConfig` explicitly to `Preset.field` separate from `FieldConfig`.

Actually checking: `Preset.field: FieldConfig` — so adding `noiseConfig?` to `FieldConfig` automatically makes it part of the preset type. ✓

### Step 7 — `src/store/slices/template.ts` — 3 new templates

**Grain texture template** (`grain-texture`):
- 40×40 grid, all cells active, dot mark
- `fieldType: 'grain-noise'`, `noiseConfig: { ..., density: 0.5, spread: 0.3, strength: 0.85 }`
- `sizeMode: 'field'` — field-mapped size creates halftone density variation
- No animation

**Wave stripes template** (`wave-stripes`):
- 30×30 grid, all cells active, dash mark
- `fieldType: 'wave-noise'`, `noiseConfig: { ..., frequency: 6, direction: 45, strength: 0.9 }`
- `animationType: 'sweep'`

**Turbulence flow template** (`turbulence-flow`):
- 40×40 grid, all cells active, dash mark
- `fieldType: 'turbulence-noise'`, `noiseConfig: { ..., complexity: 3, swirl: 0.4, strength: 0.9 }`
- `animationType: 'wave'`

### Step 8 — `src/core/field.test.ts` — extend tests

Add tests for:
- `computeField` with `'grain-noise'` produces values in [0,1]
- Grain is deterministic: same config, same output
- `computeField` with `'wave-noise'` produces correct stripe count
- `computeField` with `'turbulence-noise'` produces values in [0,1]
- `strength=0` produces flat 0.5 for all modes
- `strength=1` produces full range for all modes

### Step 9 — tsc + vitest + governance

---

## Files Changed

| File | Change |
|------|--------|
| `src/core/field.ts` | New FieldTypes, NoiseConfig, NOISE_DEFAULTS, 3 compute helpers, 3 switch cases |
| `src/store/slices/field.ts` | NoiseConfig import, noiseConfig + fieldComputeSlow in slice |
| `src/store/index.ts` | Wire setNoiseConfig/setFieldComputeSlow, extend savePreset/loadPreset/loadTemplate |
| `src/components/canvas/CanvasPanel.tsx` | Extend subscribe key, call setFieldComputeSlow after timing |
| `src/components/controls/FieldControls.tsx` | Expand Noise group to 4 modes + per-mode param blocks |
| `src/store/slices/template.ts` | 3 new noise templates |
| `src/core/field.test.ts` | New tests for 3 noise modes |

---

## Acceptance Checks

Grain
- [ ] Grain produces visually scattered, non-directional variation
- [ ] Same config always produces same pattern (deterministic)
- [ ] Scale control changes grain clustering correctly
- [ ] Density control shifts distribution from sparse to dense
- [ ] Spread control changes block clustering correctly

Wave
- [ ] Wave produces clear stripe/band pattern across grid
- [ ] Frequency control changes number of bands correctly
- [ ] Direction control rotates the wave pattern correctly
- [ ] Phase control shifts the pattern without changing shape
- [ ] Wave looks visually distinct from all other noise modes

Turbulence
- [ ] Turbulence produces swirling chaotic pattern
- [ ] Complexity control adds visible layers of detail
- [ ] Swirl control adds visible rotational distortion
- [ ] Intensity control scales the distortion strength
- [ ] Turbulence looks visually distinct from Flow

Integration
- [ ] All noise modes work with field-mapped size
- [ ] All noise modes work with rotation mapping
- [ ] All noise modes work with animation delay propagation
- [ ] Invert, Clamp, Quantize modifiers work on all noise modes
- [ ] Noise config serialises and restores in presets

Performance
- [ ] Grain computation deterministic — same output on every render
- [ ] Turbulence complexity capped at 4 for grids > 10k cells
- [ ] No noise computation inside rAF loop
- [ ] Amber warning shown in FieldControls if computation > 50ms

Presets/Templates
- [ ] Grain texture template produces halftone-like output
- [ ] Wave stripes template produces clear directional bands
- [ ] Turbulence flow template produces swirling dash pattern
- [ ] Old flow presets load without error (flowNoiseConfig unchanged)

General
- [ ] Flow Noise params section unchanged
- [ ] Mode selector shows correct controls per mode
- [ ] tsc -p tsconfig.app.json --noEmit: no new errors
- [ ] All vitest tests pass
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## Phase 26b: Noise System Cleanup

### Context
Trim noise params to only visually meaningful ones. No new functionality — pure cleanup.

**Changes by mode:**
- Flow: remove `lacunarity` (fix at 2.0 internally), keep Scale/Octaves/Persistence/Seed
- Wave: no changes — already correct
- Turb: remove `intensity`, rename `complexity` → `layers`; keep Strength/Scale/Layers/Swirl/Seed

### Files to Modify (5)

| File | Change |
|------|--------|
| `src/core/field.ts` | Remove `lacunarity` from `FlowNoiseConfig`; fix 2.0 in compute; remove `intensity`, rename `complexity→layers` in `NoiseConfig`/`NOISE_DEFAULTS`; update turbulence case |
| `src/store/slices/field.ts` | Remove `lacunarity` from `FLOW_NOISE_DEFAULTS` |
| `src/store/index.ts` | Backward-compat migration in `loadPreset`/`loadTemplate`: `complexity→layers`, drop `lacunarity`/`intensity` |
| `src/components/controls/FieldControls.tsx` | Remove Lacunarity slider; remove Intensity slider; rename Complexity→Layers |
| `src/store/slices/template.ts` | `turbulence-flow` template: `complexity:3→layers:3`, drop `intensity:0.5` |

### Migration strategy (preset backward compat)
Old preset `noiseConfig` may have `{ intensity, complexity }`. On load:
```ts
layers: raw.layers ?? raw.complexity ?? NOISE_DEFAULTS.layers
// intensity: silently ignored (not in NoiseConfig anymore)
// lacunarity in flowNoise: silently ignored (not in FlowNoiseConfig anymore)
```

### Step Checklist

- [ ] Step 1: `src/core/field.ts` — remove `lacunarity` from FlowNoiseConfig, fix 2.0; remove `intensity`, rename `complexity→layers` in NoiseConfig+NOISE_DEFAULTS; update turbulence switch case
- [ ] Step 2: `src/store/slices/field.ts` — remove `lacunarity` from FLOW_NOISE_DEFAULTS
- [ ] Step 3: `src/store/index.ts` — backward-compat migration in loadPreset + loadTemplate
- [ ] Step 4: `src/components/controls/FieldControls.tsx` — remove Lacunarity + Intensity sliders; rename Complexity→Layers
- [ ] Step 5: `src/store/slices/template.ts` — fix turbulence-flow template
- [ ] Step 6: tsc + vitest

### Acceptance Checks

- [ ] Flow shows exactly: Scale, Octaves, Persistence, Seed
- [ ] Wave shows exactly: Strength, Scale, Frequency, Direction, Phase
- [ ] Turb shows exactly: Strength, Scale, Layers, Swirl, Seed
- [ ] No removed params appear anywhere in the UI
- [ ] Flow field computation works correctly without Lacunarity
- [ ] Turb field computation correctly uses Layers
- [ ] Existing presets load without errors after rename
- [ ] Unknown params in old presets ignored silently
- [ ] Missing params use defaults
- [ ] tsc -p tsconfig.app.json --noEmit: no new errors
- [ ] All vitest tests pass
- [ ] No console errors
- [ ] All .md files in root and tasks/ are untouched

---

## v2 Phase: Design system + feature parity

Plan: /Users/danny/.claude/plans/stateful-greeting-clock.md (approved 2026-11-05)

### Steps
- [x] 1. Design tokens (light + dark), `ui` theme slice, tokenise existing v2 components
- [x] 2. New design-system components + `/v2/design-system` reference page
- [x] 3. Three-column shell + bottom canvas toolbar (zoom, Fit, Reset, renderer label, theme switch)
- [x] 4. Templates tab (search, chips, thumbnail cards)
- [x] 5. Presets tab (save, load, export JSON, delete)
- [x] 6. Mask: All / Clear / Invert in the Grid section (text/image masks dropped at the user's request)
- [x] 7. Share button + popover
- [x] 8. Marks / Color / Motion parity
- [x] 9. Export: React format, custom width/height

### Acceptance Checks
- [ ] tsc -p tsconfig.app.json --noEmit: still the 91 pre-existing errors, none new
- [ ] All vitest tests pass
- [ ] /v2 works in light and dark; / (v1) unchanged
- [ ] No console errors

### Review (2026-11-05)
- Design system: `src/v2/design-system/` (tokens.css, cn.ts, README.md, `/v2/design-system` page). Light and dark themes, switched from the canvas toolbar.
- Course corrections from the user:
  - The left column and toolbar now reuse the sidebar's components (no look-alikes).
  - The Mask section became an All / Clear / Invert row in Grid.
  - The duplicate Grid → Canvas row is removed.
  - UI copy trimmed.
- Verified in the browser at 1512×982:
  - Template load and search; preset save, load, export and delete.
  - Share link round trip.
  - PNG / SVG / CSS / React / GIF / WebM export.
  - Every Marks row per shape; Color modes and glow; Motion types and easings.
- Not verified: MP4 export (needs ffmpeg.wasm download).

---

## Accounts on Cloudflare: Google sign-in, cloud presets, short share links (2026-11-05)

Full plan: `~/.claude/plans/stateful-greeting-clock.md`. Decisions:
- Sign-in is required; Google only this round. Email + password waits for a custom domain and Workers Paid (Email Sending).
- Accounts get cloud presets and short share links. Signed-out share links show a public read-only preview.
- Deploy to workers.dev on Workers Free. v2 is the app at `/`; v1 isn't deployed and stays in dev.

- [x] 1. Worker skeleton: `@cloudflare/vite-plugin`, `wrangler.jsonc`, D1 migrations, `/api/health`
- [x] 2. Better Auth (Google + dev-only test sign-in), AuthGate, SignInPage, AccountMenu
- [x] 3. Preset API + cloud storage adapter, PresetsTab states, import from this browser
- [x] 4. Share API, SharePopover short link, `/s/:id` public preview, `?s=` hand-off, CanvasPanel `readOnly`
- [x] 5. Rate limits, size caps, account-deletion cleanup, `public/_headers`
- [x] 6. Verify locally end to end (curl + browser with the test account)
- [ ] 7. Deploy to workers.dev (after the user's wrangler login and Google OAuth client), production smoke test

### Review (2026-11-05)
- Verified locally (Vite + Worker + local D1), with the dev-only test account:
  - Gate, test sign-in and sign-out.
  - Presets: optimistic save with a server-issued id, persistence across reloads, two-step delete, import from this browser.
  - Short share link, public preview (fits the design to the view), "Sign in to edit" leading to the editor with the design.
  - Account deletion removes the user's presets, shares and sessions (checked in D1).
  - PNG and MP4 export still work; v1 is still at `/` in dev.
- API checks with curl:
  - 401 when signed out, 404 for someone else's preset and for bad or missing share ids.
  - 400 for invalid input, 400 `too_big` for a design over 512 KB.
  - 429 after 30 writes a minute.
- 413 for bodies over 600 KB can't be checked locally (the Vite proxy drops the early response): check it on the deployed Worker.
- Open: step 7 (deploy) waits on the user's wrangler login, Google OAuth client and secrets.

---

## Projects: dashboard, autosaved editor, top bar (2026-11-05)

Plan: `~/.claude/plans/stateful-greeting-clock.md`. Decisions:
- Projects and presets both exist; projects autosave.
- No folders this round.
- The dashboard and the editor top bar were built together.
- The avatar stays in the left column.
- Visuals are GridMotion's design system only.

- [x] 1. `src/store/design.ts`: `captureDesign` / `designToState` / `DESIGN_KEYS`, shared by presets and projects; `designCodec.ts`
- [x] 2. Projects API (`worker/projects.ts`, migration 0003, `AUTOSAVE_LIMIT` 120 a minute, deletion cleanup)
- [x] 3. Routes (`/projects`, `/p/:id`, `/new`), `ProjectEditor`, autosave (1 s idle, 5 s max, retries, thumbnails, keepalive on leave)
- [x] 4. `TopBar`: wordmark, Projects, inline rename, save state, Share and Export moved from the Sidebar
- [x] 5. Dashboard: `ThumbnailCard` grid, ⋯ menu (`MenuItem`) with Rename, Duplicate, Delete; empty, loading and error states
- [x] 6. Share hand-off to `/new?s=`, README
- [x] 7. Verified end to end in both themes

### Review
- **Verified in the browser** with the dev test accounts:
  - Empty state, then New project, then the editor showing "Untitled project".
  - Autosave goes Saving → Saved; the design survives a reload.
  - Inline rename; an edit right before clicking Projects is saved with a fresh thumbnail.
  - Card menu: duplicate, rename, two-click delete.
  - Loading a preset autosaves into the project.
  - With saves failing (offline), the bar shows "Not saved · Retry" and recovers.
  - Share → "Open in editor" makes the viewer's own copy.
  - Account deletion removes its projects (D1).
  - Export and Share work from the top bar; light and dark themes; no console errors.
- **API checks with curl:**
  - 401 when signed out; 404 across accounts on every route; 400 for an empty PATCH.
  - The list has no design data.
  - 429 after 120 autosaves a minute.
  - A thumbnail-only PATCH doesn't change "Edited".
- **Found and fixed during verification:** a project you only open never got a thumbnail. The editor now sends one on opening, without counting as an edit.
- **Open:**
  - Deploy (waits on the user's Cloudflare login and Google OAuth client).
  - The same project open in two tabs: the last save wins.
  - Landing page (item 5).

---

## Projects page: the live wall

### Plan
The user found `/projects` boring and didn't want a normal dashboard. From a 38-reference board (Pinterest, Uiland, Rive, Framer, Spline, Cosmos), they picked **Live wall**: every project plays its own design as a live tile in a mixed-size wall, with no sidebar and no title bar. The avatar and New project sit in a floating dock at the bottom left.
- [x] Split the animated export's per-frame body into `prepareFrame` + `drawFrame` (`src/renderers/export/AnimatedExportRenderer.ts`), so previews and video export share one copy of the animation math.
- [x] `buildAnimatedConfigFrom(state, bgMode)` in `src/components/export/exportConfig.ts`; `computeExportDelays` takes the state it's given.
- [x] `src/v2/projects/livePreview.ts`: designs fetched only near the screen (IntersectionObserver, 3 at a time); one shared rAF loop with a 6ms draw budget per frame (tiles that don't fit go first next frame); designs over 4,096 marks, and all designs under reduced motion, play only on hover or focus.
- [x] `ProjectCard.tsx`: live canvas over the saved thumbnail, caption with name and "Edited …", ⋯ menu (Rename, Duplicate, two-click Delete), inline rename. A thumbnail that fails to load shows the placeholder fill.
- [x] `ProjectsPage.tsx`: dense CSS grid (latest edit 2×2, every fifth tile two rows tall, one column under 520px); the dock reuses the DS `Toolbar`.

### Review
- **Export unchanged:** frame hashes (frames 0, 10, 30 of 4 designs: plain, glow/dash, blob, connections + merge + sweep) match before and after the refactor. A WebM encodes end to end from the editor.
- **Checks:** tsc at the 91-error baseline, eslint clean on changed files, vitest 157/157.
- **Browser (dev test account, 14 projects):**
  - Tiles play. The 2×2 feature and the mixed sizes fill without holes.
  - Rename persists on the server. Duplicate adds a playing tile. Delete takes two clicks.
  - A tile click opens `/p/:id`.
  - The account menu opens upward from the dock.
  - Dark theme, one column at 420px, the empty state (second test account).
  - In one column, only tiles near the screen fetch: 5 of 14 at the top, 8 after jumping to the bottom.
  - A 70×70 design stays on its thumbnail until hovered and returns to it on leave.
- **Measured:** drawing cost is about 2µs per mark and independent of devicePixelRatio. Drawing all 12 visible tiles at once was about 17ms, which led to the frame budget and the 4,096-mark autoplay cap.
- **Not verified:** real frame timing in a visible window (the pane was hidden, so rAF only ran on screenshots); the error state (JSX unchanged); reduced-motion emulation (logic only).

### Rail (replaces the dock)
The user wanted the sidebar from a 21st.dev reference (https://cdn.21st.dev/bundled/1075.html).
- [x] `src/v2/projects/ProjectsRail.tsx`:
  - A 60px rail on the canvas colour, which opens to `--ds-left-w` over the content on hover or keyboard focus.
  - It holds the mark and "GridMotion"; All projects, New project, Profile (ProfileDialog) and Sign out; and at the bottom the avatar with the user's name and email.
  - No width animation. The panel slides with `translate` while its contents slide back by the same amount, so the icons stay put and the panel's edge wipes the labels into view. Labels also fade with opacity.
  - Keyboard: open while a `:focus-visible` element is inside, so a mouse click doesn't leave it stuck open.
  - Reduced motion: transitions off.
- [x] `ProjectsPage.tsx`: the content panel is `bg-ds-surface`, rounded top-left, with hairline left and top borders, 60px in from the left. The dock and AccountMenu are gone from this page.
- [x] `IconAddSquare` (solar:add-square-bold) added to `src/v2/components/icons/index.tsx`.
- **Verified in the browser:**
  - Closed and open, light and dark.
  - Tab opens the rail with the focus ring. Enter on Profile opens the dialog, which is clickable and focused.
  - Mouse-out closes the rail.
  - Phone (375px): the rail stays icons-only, which works because every action is an icon, and one column of tiles.
  - The reduced-motion CSS rule is generated.
- **Checks:** tsc at 91, eslint clean, vitest 157/157.
- [x] **Inset (user: "let it be inset"):**
  - The content panel sits 8px in from the top, right and bottom; the rail is the left gap. All four corners are rounded (`rounded-ds-card`) with a full hairline border, the same inset as the editor's floating columns.
  - The page is `h-dvh` and the panel scrolls itself.
  - Live previews load relative to the panel (`data-preview-root`, one IntersectionObserver per scroll root), so the 200px head start still applies. Verified: 11 of 15 fetched at first, all 15 after scrolling.
  - Checked in light, dark and phone width.

### Calmer, cleaner thumbnails (the user called them "rough" and approved all five fixes)
- [x] **Fill the tile.** `prepareFrame` takes an optional `FrameFit`.
  - Export keeps the default `contain`.
  - Previews use `cover` with a 7px minimum cell, snapped to device pixels.
  - A dense design shows as a centre crop instead of shrinking into moiré. Snapping that would leave a cover short grows the cells a device pixel at a time.
  - Cover fits skip marks outside the crop, so a dense tile costs about the same as a sparse one. The hover-only rule for dense designs is gone.
- [x] **One tile shape.** The 2×2 tile for the latest edit, and no more tall tiles.
- [x] **One loading look.** A `bg-ds-control` skeleton until the tile's first frame is drawn. The saved JPEG is no longer shown.
- [x] **Calm at rest.**
  - Every tile shows a still frame: `drawFrame(…, rest = true)`, the design without motion, like a static export.
  - A tile plays while hovered or focused. The 2×2 tile plays all the time, except under reduced motion.
- [x] **Sharp canvases.** Sized from `device-pixel-content-box` where supported, so nothing is resampled.
- **Verified:**
  - **Exports:** export frame hashes unchanged for 4 designs, re-run on the final code.
  - **New unit tests:** `prepareFrame.test.ts` (contain, cover, minimum cell, snap). vitest 161/161, tsc at 91, eslint clean.
  - **Browser:**
    - At rest only the 2×2 tile changes between frames. Hover plays one tile, and leaving returns it to its still frame.
    - Light, dark and phone width, with a wall mixing dense and sparse designs.
- **Lesson:** Chrome moves a canvas to software rendering after repeated `getImageData` reads, which changes anti-aliasing. Compare frames on a `willReadFrequently` reference canvas, not against a GPU-drawn hash.

### Rename to Dottra, with the new logo (user: "new name and logos, adjust accordingly", 6 Nov 2026)
Brand files: `~/Downloads/Frame 10–13.svg`. A five-dot mark (a 2×2 grid and its centre, sized by a field) in `#FF4802`, which is the existing `--ds-accent`, plus a "dottra" wordmark. Four versions: black on white, white on black, white on dark brown, and white on orange.
- [x] `src/v2/components/brand/Logo.tsx`: `LogoMark`, `Wordmark` and `Logo` (the lockup).
  - The dots are true `<circle>`s, measured exactly from the source paths. The letters are the source paths.
  - Each SVG crops the source artwork with its viewBox, so spacing matches the brand files.
  - Colour comes from `currentColor` on `ds-*` tokens: the mark is `text-ds-accent`, the wordmark `text-ds-fg-strong`. That gives black on white in light theme and white on black in dark, like Frame 10 and Frame 13. No new tokens.
- [x] Top bar and share page header: the "GridMotion" text is now the lockup, 15px tall.
- [x] Projects rail: the 2×2 square mark is now `LogoMark` (20px), and the label is the `Wordmark` (15px).
- [x] Sign-in card: the tile is the app icon, a white mark on the accent (Frame 11), replacing the miniature live field. Copy is now "Sign in to Dottra" and "New to Dottra?".
- [x] `public/favicon.svg` uses the same app icon, generated from the same circles. `index.html` now has the title "Dottra" and points to `/favicon.svg`; it was pointing to `/vite.svg`, which didn't exist.
- [x] User-facing text:
  - Better Auth `appName`.
  - "Open Dottra".
  - Export filenames (`dottra-<ts>.png/svg/tsx/html/mp4…`) and the preset JSON filename.
  - The CSS export's `<title>` and comment.
  - The React export's component, renamed to `DottraCanvas`.
  - The design-system page title.
- [x] Docs renamed: CONTEXT, ARCHITECTURE, TESTING, the CLAUDE.md title, the CHANGELOG intro, and the design-system README and tokens header. `tasks/lessons.md` and earlier todo entries are left as a record.
- **Kept on purpose (internal identifiers; renaming any of these breaks something):**
  - Storage keys `gridmotion-presets` and `gridmotion-v2-theme`: renaming them would lose saved presets and theme choice.
  - Worker name `grid-motion` in `wrangler.jsonc`: renaming it changes the deployed URL, and with it `BETTER_AUTH_URL` and the Google OAuth redirect URI.
  - D1 database `gridmotion` and the `package.json` name.
  - The test account email, the `gridmotion-dev` launch config, and the Figma group ids in `icons/index.tsx`.
- **Verified:**
  - tsc-app at 91 errors and eslint at 73 issues, both the same as before the change (no new ones). tsc-worker 0. vitest 161/161.
  - Browser, on a second dev server on port 5174, since 5173 belonged to another session:
    - Rail closed and open, in light and dark.
    - Editor top bar in light and dark.
    - Share page `/s/<id>`.
    - Sign-in card, rendered directly in the tab rather than by signing out, so no session was touched.
    - The favicon is served as `image/svg+xml`, and the tab title reads "Dottra".
    - No new console errors on page loads.
- [x] **The long Export button is back (user: "check the design, it was long in width"):**
  - Moving Share and Export into the top bar (b6a1b83) turned Export into a standard button sized to its text, 82px wide.
  - In the design (the sidebar header at 778461a), Export used `flex-1`: it filled the row beside Share, with the icon and label on the left and a chevron on the right.
  - Fix: Share and Export now sit in a group `calc(var(--ds-sidebar-w) - 34px)` wide, which is the sidebar's content column with its 19px and 15px insets, so they line up with the sidebar below. Export uses `flex-1` with `justify-between` and `IconChevronRight`, built from the design-system `Button`.
  - Verified: Export is 223×30px, Share starts 19px inside the sidebar, Export ends 15px from its right edge, and the Export panel still drops below with its right edge aligned. tsc still at 91 errors (no new ones); eslint clean on the file.
- [x] **Share popover copy (user: "add some sort of copy here"):**
  - New heading and one-line description: "Share Design" and "Anyone with the link can view this version." The link is a snapshot, so "this version" is accurate.
  - Following the `copy` skill (Title Case labels), the popover's buttons are now "Create Link", "Creating Link", "Copy Link" and "Copy JSON".
  - Labels elsewhere in the app are still in sentence case, which is a wider sweep for another time.
  - Verified rendered in the popover: one line each, in `text-ds-label` and `text-ds-value` on the popover tokens.
- [x] **Avatar inner shadow (user: "AVATAR LOOKS BORING", "add some inner shadow to make it popup"):**
  - New token `--ds-shadow-avatar`, mapped to the `shadow-ds-avatar` utility and registered in `cn.ts` and the README. It's a light theme value plus a dark theme value: an inset top highlight, an inset shaded base and a small outer lift.
  - `Avatar` uses it at every size, and the eight gradients are unchanged.
  - Verified on the design-system page (all eight, both themes) and in the projects rail.
- **Checks:** tsc still at 91 errors (no new ones), eslint clean on the changed files, vitest 161/161.
- **Note:** this browser's local session had been signed out, probably by the other session. I signed in with the dev "Test account" to check the rail.

---

## User management with Resend (6 Nov 2026)

### Plan
User: "let's finish up user management, use resend for email". Email + password was local-only because nothing could send mail. Full plan: `~/.claude/plans/stateful-greeting-clock.md`.
- [x] `worker/email.ts`: `sendEmail` with one `fetch` to Resend's API (no SDK). Local dev without `RESEND_API_KEY` prints the recipient, subject and link in the dev server terminal.
- [x] `worker/emails.ts`: four templates (verify, reset, change email, existing account). Table layout with inline styles, light token values, a text wordmark, the raw link, expiry, "Didn't ask for this?". Values are HTML-escaped.
- [x] `worker/auth.ts`:
  - Email + password is on in dev, and in production once `RESEND_API_KEY` is set. Without it, production stays Google-only.
  - `requireEmailVerification`, reset (1 h, signs out every device), and `onExistingUserSignUp`.
  - Verification on sign-up and on unverified sign-in (24 h); the link signs you in.
  - `changeEmail` (link to the new address). Mail goes out in the background through `waitUntil` (`worker/execution.ts`, AsyncLocalStorage).
- [x] `worker/index.ts`: auth runs inside the execution context. The dev test sign-in marks the test accounts verified.
- [x] `wrangler.jsonc` `EMAIL_FROM` var (Resend's test sender until a domain), `.dev.vars.example` entries, and `worker/env.ts` types.
- [x] `SignInPage.tsx`: the modes are signin, signup, forgot, reset and sent.
  - "Forgot password?" under the password field.
  - "Check your email" with Resend (30 s countdown).
  - `/reset-password` (new route in `main.tsx`, outside AuthGate) swaps the token out of the address bar.
  - Expired or used links get their own messages.
  - Sign-in loads the cleaned return URL, so an old `?error=` doesn't stick.
- [x] `StrengthMeter.tsx` split out, shared by sign-up, reset and profile.
- [x] `ProfileDialog.tsx`:
  - Name saves on Enter or blur.
  - Email: Change, then a link to the new address.
  - Password: Change (current, new, confirm; signs out other devices). Google-only accounts get "Add password", which emails a reset link.
- [x] **Bug found while verifying:** `AuthGate` blanked the screen on every session re-check. Better Auth re-checks after each sign-in or sign-up attempt, so the sign-in page unmounted and lost "Check your email" and errors. Now only the first check blanks the screen.

### Review
- **Checks:** tsc-app at 91 (no new errors), tsc-worker 0, eslint clean on the changed files, vitest 167/167 (6 new in `worker/emails.test.ts`).
- **Browser and curl, locally, with links read from the dev log:**
  - Sign-up shows "Check your email"; the link signs in on `/projects`, verified.
  - Unverified sign-in sends a fresh link.
  - Change password: a wrong current password says so. With the right one, the other session is gone, the old password gets 401 and the new one 200.
  - Change email: the new address gets "Confirm your new email"; the link updates it.
  - Forgot, then reset: the other session is gone and the old password fails.
  - A reused reset link and a bad verify link each show their message.
  - Signing up with a taken email looks identical and emails the owner instead. Resend answers the same for known and unknown emails.
  - A Google-only account (made in local D1) adds a password through the reset link and can then sign in with it.
  - Test account still works. Dark mode and phone width (fixed "Save password" wrapping: now "Save"). No console errors on a fresh load.
  - Test user deleted; the browser is back on the test account in light mode.
- **The rendered verify email was looked at in the browser.**
- **Real sends through Resend (7 Nov, key in `.dev.vars`):**
  - All four templates were sent through the real flows to the account owner's address, and Resend reports each one delivered: change email (from a temp account, since deleted), sign-up verify, existing account, reset.
  - A send to a `.test` address got Resend's 403 testing restriction, which was logged as `[email] Resend 403: …` and didn't break sign-up.
  - Inbox placement and how they render in Gmail are for the user to check.
  - Editing `.dev.vars` makes Vite restart the dev server, and that restart crashed ("Port 5173 is already in use"). A fresh start works.
- **Not checked:** the dev test sign-in's first-time path (both test accounts already exist).
- **Before email works in production (user):**
  1. Verify a domain in Resend and add its DNS records.
  2. Set `EMAIL_FROM` to an address on it.
  3. Run `wrangler secret put RESEND_API_KEY`.

  Until the domain is verified, Resend only delivers to the Resend account's own address.
- **Sender address (7 Nov):** the user asked for mail to come from getdottra@gmail.com. Resend refused that with a 403 ("The gmail.com domain is not verified"), because Resend only sends from domains you verify and gmail.com can't be verified. Added `EMAIL_REPLY_TO` (`wrangler.jsonc`, set to getdottra@gmail.com) as Resend's `reply_to`, so replies go there. `EMAIL_FROM` stays Resend's test sender until a domain is verified. New `worker/email.test.ts` checks the payload with and without it.
- **Email sign-in only once mail reaches anyone (7 Nov, user said yes):**
  - `emailSignIn(env)` in `worker/email.ts` is always on in dev. In production it needs `RESEND_API_KEY` and an `EMAIL_FROM` that isn't `@resend.dev`.
  - In `worker/auth.ts` it decides whether email + password is enabled, `changeEmail.enabled`, and whether the reset and verification senders are passed at all. Better Auth sends resets whenever `sendResetPassword` is set, even with email + password disabled.
  - `GET /api/config` returns `{ emailSignIn }`. `src/auth/emailSignIn.ts` asks once as the app loads, in parallel with the session check.
  - While off, the sign-in card shows only Google: no form, "or" divider or sign-up switch. Profile hides email "Change" and the password field.
  - 6 new tests.
  - Checked in the browser with the route temporarily answering false (reverted): Google-only card and a read-only profile. With it on, the email form, "Change" and "Change password" are back.
  - The console errors seen after the dev server restart came from the previous load's mixed dependency chunks. A fresh load uses one dependency version and has no failed requests.

## First deploy (7 Nov 2026)
- [x] Secrets on the `grid-motion` Worker, set by the user: BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, RESEND_API_KEY.
- [x] Live D1 `gridmotion` created (Western Europe). Its ID is in `wrangler.jsonc`, and migrations 0001–0003 are applied remotely.
- [x] Built with `vite build`, not `npm run build`: that runs `tsc -b` first, which fails on the 91 app type errors that were already there. The client build takes about 8 minutes.
- [x] `wrangler deploy` uploaded the Worker, its assets and bindings.
- [x] The user registered the workers.dev subdomain `dottra`.
- [x] Live at https://grid-motion.dottra.workers.dev (`BETTER_AUTH_URL` set, rebuilt, redeployed). Checked:
  - health is 200 and `/api/config` reports email off.
  - Email sign-up is refused (EMAIL_PASSWORD_SIGN_UP_DISABLED).
  - The dev test sign-in returns 404.
  - The Google start uses the live callback.
  - The sign-in page shows Google only, with no console errors.
- [x] The user wants the address without "grid-motion". A bare `dottra.workers.dev` isn't possible (workers.dev is `<worker>.<subdomain>.workers.dev`). Options: rename the Worker (e.g. `app.dottra.workers.dev`), or put it on a real domain.
- [x] The user chose `app.dottra.workers.dev`. The Worker is renamed to `app` in `wrangler.jsonc`, `BETTER_AUTH_URL` is updated, and it's rebuilt and deployed. Health and config respond there, and local dev still works.
- [ ] Secrets on `app`, set by the user: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, BETTER_AUTH_SECRET, plus RESEND_API_KEY when a domain exists. Copying them from `.dev.vars` was blocked by the permission check.
- [ ] Then: check Google sign-in at the new address, and delete the old `grid-motion` Worker.
- [ ] The user adds https://app.dottra.workers.dev (origin) and https://app.dottra.workers.dev/api/auth/callback/google (redirect) to the Google OAuth client.
- [ ] The user adds that origin and `/api/auth/callback/google` to the Google OAuth client.
- [x] **dottra.app (8 Nov):** the user bought the domain on Cloudflare.
  - The Worker `app` now serves only at https://dottra.app: a custom-domain route, with `workers_dev` and `preview_urls` off, and `BETTER_AUTH_URL` set to https://dottra.app.
  - Live checks: health 200, the certificate is from Let's Encrypt, config reports email off, email sign-up is refused, test sign-in returns 404, app.dottra.workers.dev returns 404.
  - Google start returns 500 until the secrets are set.
- [ ] The user sets the secrets on `app` (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, BETTER_AUTH_SECRET) and adds https://dottra.app plus /api/auth/callback/google to the Google client. Then: test Google sign-in live and delete `grid-motion`.
- [ ] Email on dottra.app: verify the domain in Resend, set `EMAIL_FROM` to e.g. `Dottra <hello@dottra.app>`, then `wrangler secret put RESEND_API_KEY`.
- [x] **Email on dottra.app (8 Nov):**
  - dottra.app is verified in Resend (eu-west-1, sending enabled).
  - `EMAIL_FROM` is now `Dottra <hello@dottra.app>` in `wrangler.jsonc`, deployed.
  - `.dev.vars` pins local dev to `onboarding@resend.dev`, so local test sign-ups never send from the real domain.
  - Live `/api/config` stays off until `RESEND_API_KEY` is on `app`.
- [ ] The user runs `npx wrangler secret put RESEND_API_KEY`. Then check `/api/config` is on and the email form shows on dottra.app.
- [x] **8 Nov, later:**
  - The "Test account" button is gone from the sign-in page. The dev-only route stays: it returns 404 live and is used for local checks.
  - Password fields have an icon-only show/hide eye (Solar `eye-bold` / `eye-closed-bold`) via `PasswordInput`, which uses a new `trailing` slot on the DS `Input`. That covers sign-in, reset, sign-up confirm and the profile's current/new/confirm. Focus stays in the field when the eye is clicked.
  - Deployed. The user set `RESEND_API_KEY` on `app`, so live `/api/config` reports email on and dottra.app shows the email form, the eye, "Forgot password?" and "Sign up".
  - Local D1 files are keyed by `database_id`, so setting the real ID left local dev on an empty database. I copied the old local file (`9ba2…sqlite`) to the new one (`fe0a…sqlite`; the empty one is kept as `.empty-bak`), so local users and projects are back.
- [ ] Not tested live: a full email sign-up (verify mail from hello@dottra.app) and a completed Google sign-in. The old `grid-motion` Worker still needs deleting.
- [x] **Mail to hello@dottra.app (8 Nov):**
  - Cloudflare Email Routing is on for dottra.app: Cloudflare MX + SPF records on the root, while Resend's records stay on `send.dottra.app`.
  - getdottra@gmail.com is the confirmed destination, with the rule `hello@dottra.app → getdottra@gmail.com`.
  - `EMAIL_REPLY_TO` is removed from `wrangler.jsonc` and `.dev.vars.example` (the code still supports it if set) and deployed, so replies go to hello@dottra.app.
- [x] Gmail sender picture: the user created a Google account for hello@dottra.app (the no-Gmail signup route). Google's code arrived through the forwarding, so hello@ → getdottra@gmail.com works. Gmail can take a day or two to show the photo.

## Sign-up with a code instead of a link (8 Nov 2026)
Plan: /Users/danny/.claude/plans/stateful-greeting-clock.md. Built in a side session; not committed or deployed.
- [x] `worker/auth.ts`: Better Auth `emailOTP` plugin, only when email is on.
  - Codes are 6 digits, last 10 minutes, allow 5 tries, and are stored hashed. `sendVerificationOnSignUp` is on.
  - `sendVerificationOTP` sends only `email-verification` codes, and skips addresses already confirmed (D1 lookup).
  - `emailVerification.sendOnSignUp` and `sendOnSignIn` are off. Change email keeps its link.
  - `beforeEmailVerification` refuses a code for an already-confirmed account, so a code is never a passwordless sign-in. It answers like a wrong code; links never reach it.
  - The plugin's unused routes are 404 via `disabledPaths`: sign-in by code, reset by code, email change by code, check-code.
- [x] `worker/emails.ts`: `verificationCode(code, origin)`, subject "<code> is your Dottra code", with the code large and no link. `render()` takes a button + link or a code. `Email.link` became `Email.secret`. Tests added.
- [x] `src/auth/client.ts`: `emailOTPClient()`.
- [x] `SignInPage.tsx`: the `code` step (sign-up, and unverified sign-in, which sends a code first), with Verify, Resend (30 s) and Back. The `sent` step is now reset links only. Code errors are mapped to messages.
- [x] `src/v2/components/auth/CodeInput.tsx` (new): six boxes over one real input (typing, paste, one-time-code autofill).
  - Interactions follow HextaUI's Input OTP (MIT): characters rise in and sink out, a pasted code cascades, a wave while checking, a shake when wrong, a pop when right.
  - Motion is transform and opacity only via the Web Animations API, and fades only under reduced motion.
  - A wrong code shakes, stays 600 ms, then clears with focus back on the first box. The sixth digit sends it.
- [x] `.dev.vars`: emptied the dead local Resend key, so local dev prints codes again.

### Review
- tsc app 91 (none new), worker 0; eslint clean; vitest 181 (the 181 includes the other session's new tests).
- Checked locally:
  - Sign-up and unverified sign-in end on the code step.
  - A wrong code gives "Wrong code. Try again." with the shake and clear. The 4th try in a minute gets 429.
  - The right code, typed or pasted with a space, lands signed in on /projects with the email verified.
  - After Resend, the old code is refused and the new one signs in.
  - A valid code on an already-confirmed account is refused (INVALID_OTP).
  - A pasted code cascades in (rise delays 0–225 ms, 45 ms apart), then the checking wave runs.
  - Throwaway otp-*@gridmotion.test accounts were deleted from local D1 afterwards.
  - A taken (confirmed) email gets only "You already have a Dottra account". Asking for a code for a confirmed account sends nothing.
  - Reset and change email still send links. The disabled routes return 404. Dark mode is fine.
- Not checked: phone width in a real browser (the step is the same card as the reset-link step, already checked at 375 px).
- Follow-up (not in scope): an existing *unconfirmed* account keeps its first password if someone signs up again with that email. That's Better Auth's default, the same as with links.

## Patterns, new-user empty state, phones (8 Nov 2026)
- [x] "Project" is "Pattern" in the UI: rail, dashboard, cards, editor top bar, errors, "Share Pattern", and the default name "Untitled pattern". Code and URLs still say project.
- [x] Dashboard header (sticky): "Patterns" with an accent "New pattern".
- [x] New-user empty state (`src/v2/projects/EmptyState.tsx`):
  - The sign-in backdrop behind "Start a pattern" with "New pattern", then 8 starter templates.
  - A tile opens `/new?template=<id>`, which creates the pattern from that template, named after it.
  - The pick logic is shared as `src/v2/templates/apply.ts` (TemplatesTab uses it too), with 3 tests.
- [x] Phone dashboard (<640px): the rail is hidden. The header has the logo mark and the account menu (View profile, Sign out). Card ⋯ actions show on touch screens (`pointer-coarse:`).
- [x] Phone/tablet editor (<900px, `useCompact`), via `src/v2/mobile/MobileEditor.tsx`:
  - The canvas, plus a tab bar (Templates, Grid, Marks, Field only in Field mode, Color, Motion) that opens a non-modal `BottomSheet`.
  - The sheet slides with translate only. It closes from the tab or by dragging the handle (80px, or a flick; a finger resting 100ms doesn't count as a flick). On ≥640px it's capped at 520px and centred.
  - `SECTIONS` (`src/v2/components/sections.tsx`) drives both the sidebar and the tabs. `LeftTabs` is lifted from LeftPanel.
- [x] CanvasPanel:
  - `fitInsetBottom` re-fits above the sheet.
  - Two-finger pinch zooms around the midpoint, and two fingers pan. The second finger cancels the first finger's stroke.
  - On the read-only share page, one finger pans.
- [x] Compact TopBar: a Patterns icon, the name, Share icon-only, and Export. The popovers anchor to the bar's right edge and scroll. AnchoredPopover centres the colour pickers over the trigger when there's no room beside the panel.
- [x] Share page uses `h-dvh`.
- **Checked:**
  - tsc app 91 (no new), worker 0; vitest 181; eslint clean on the changed files. The two remaining lint errors in CanvasPanel and AnchoredPopover were already there.
  - In the browser at 375×812, 812×375 landscape, 768×1024 and desktop:
    - Tabs open their sections, and the canvas re-fits above the sheet.
    - The sheet closes by tab, slow drag springs back, and a flick closes it.
    - The colour picker sits on screen.
    - Share and Export popovers are on screen.
    - Synthetic pinch zooms 87→174→87%, with no autosave (no design change).
    - The Field tab follows Size mode.
    - The desktop editor and dashboard are unchanged.
    - The share page pinch works (29→58%).
- **Not checked:** a real phone (only an emulated viewport and synthetic touches); fps while the sheet slides on a 100×100 grid; the sheet under reduced motion (class-based, not emulated).
- [x] Live (8 Nov): the Warp Redesign session deployed both sessions' work (version 7e9d56fb). Live check: `send-verification-otp` for the unconfirmed owolabidaniel30+test@gmail.com returned `{"success":true}`, and Resend shows "940562 is your Dottra code" Delivered. Nothing committed.

---

## Empty state like the reference, welcome dialog and editor tour (8 Nov 2026)

Asked: make the new-user empty state like a reference screenshot (big light-grey heading over a row of illustrated cards), and add onboarding steps. Answers: two cards (Blank, Templates); Geist heading, light grey; the Templates card opens a picker; a welcome dialog that leads into an editor tour.

- [x] `--text-ds-display` (32px, −0.8 tracking, 1.1 leading) in tokens.css, the DS page, README and the tailwind-merge config
- [x] `EmptyState.tsx` rewritten: "Start a pattern" over two cards, Blank (a dot-grid chip, one accent dot) and Templates (three round template thumbnails + "+18"); hover lifts 2px, press scales 0.98, transform only, none under reduced motion
- [x] `TemplateGallery.tsx` lifted out of `TemplatesTab.tsx` (search, chips, tiles); the tab and the new `TemplatePicker.tsx` dialog both use it. Picking goes to `/new?template=<id>`
- [x] `ui/complex/Dialog.tsx`: the profile dialog's native-dialog shell, for the picker and the welcome (ProfileDialog itself untouched)
- [x] `src/v2/onboarding/`: `seen.ts` (localStorage per user id, try/catch), `placement.ts` (pure, tested), `steps.ts`, `Welcome.tsx`, `Tour.tsx`, `Onboarding.tsx` mounted in `AppV2`
- [x] Tour targets tagged `data-tour`: both left-column asides, each sidebar section (wrapper div), each phone tab, the Export button

### Review
Checked:
- tsc app 91 (baseline), worker 0; eslint clean on every changed file; vitest 188 (181 + 7 new: placement and the seen flag)
- Desktop editor 1280×800: all 65 sidebar control positions identical before and after; left column and Export unchanged
- Welcome shows on first editor open, focus on "Take the tour"; Escape and Skip count as seen; no welcome after reload
- Tour, desktop: Templates (ring on the left column, popover right), Marks and Motion (popover left; Motion scrolled into view inside the sidebar), Export (below), Done ends it; collapsing the left column mid-step moves the ring to the rail; Escape ends it
- Tour, phone 375×812: rings on the Templates, Marks and Motion tabs with the popover above the tab bar, Export below
- Empty state with a fresh account (`?user=b`): light and dark, 1280, 768 and 375 wide (158px cards, no sideways scroll); hover lift; focus returns to the card after the picker closes
- Picker: search filters ("grid" → 7), Escape closes; picking Noise Halftone Grid created a pattern with that name and opened the welcome, the whole new-user path
- No console errors. Local state restored afterwards (account A signed in, light theme, B's test pattern deleted)

Changed from the plan:
- The tour ring and popover re-enter at each step (ds-enter) instead of gliding: the ring changes size between targets and CLAUDE.md rules out animating width and height
- The card's discs show Noise Halftone, Pixel Grid and Clouds: the first three picked read too pale at 40px
- Added a MutationObserver (childList only) so the ring follows controls that are swapped or pushed down (the rail, Field appearing)

Not verified:
- Reduced motion live (the CSS rules are generated; the pane can't emulate the setting)
- A real phone
- Heading contrast: `fg-subtle` on white is 2.8:1, just under 3:1 for large text (dark passes at 3.9:1)
- "Seen" is per browser: a new device shows the welcome once more

### Follow-up: bigger empty state cards (8 Nov 2026)
- [x] Cards 176 → 240px (row max 490px); on phones they still shrink to fit (158px at 375)
- [x] The art scales with the card (container query units on the card), so it fills the bigger card and still fits on phones
- Checked: 240×240 at 1280 in light and dark; 375 with no sideways scroll and the art inside the card; eslint clean, tsc app 91 (baseline), no console errors
- Padding stays 14px: 16px made Blank's line wrap on phones

## Landing page at dottra.app (8 Nov 2026)

Three passes:
1. A Showroom split with a window of live templates. Turned down: no templates on the landing page.
2. A full-screen throwable pattern plus four live pattern sections. Turned down: "overwhelming with too much pattern". The lesson is in lessons.md.
3. Rebuilt on orelin.app's structure. This is the current version.

The fluid-interactions skill is installed in `.claude/skills/fluid-interactions` and nothing uses it now (the throw went with pass 2).

- [x] `/` is the landing page (`src/v2/landing/LandingPage.tsx`), public. Old `/?share=` links still go to `/new?share=`. Dev v1 moved to `/v1`
- [x] Sticky header: logo, How it works and FAQ links (hidden on phones), Sign in / Open patterns, Start a pattern (hidden on phones; the hero has it)
- [x] Hero: centred two-tone headline (`text-ds-hero` 56px, new token), one line, Start a pattern, then one framed shot of the real editor. `EditorShot.tsx` lays a canvas over the shot's artwork area and plays the same design (Ripple) live through the export renderer. It's the only thing on the page that moves; it stops offscreen and is still under reduced motion
- [x] How it works: three rows (Pick the marks / Set the motion / Export), each a text card beside a crop of the real editor
- [x] FAQ (`Faq.tsx`): four native `<details>` items, only facts (no pricing or usage-rights claims)
- [x] Closing card and footer
- [x] Removed from pass 2: ThrowField, gestures/physics (and its tests), and the GridBackdrop offscreen change (reverted)

Shots (`public/landing/{editor,marks,motion,export}-{light,dark}.png`, 1440×900 at 2×, 117–140 KB each):
- Captured from the local dev server with Playwright and the cached Chromium. The script is in the session scratchpad, not the repo.
- Steps: dev sign-in as A; set the theme and A's onboarding-seen key; open `/new?template=backdrop-ripple`; fold the templates column; find the artwork's bounds from the canvas pixels; hide the canvas and shoot the editor; clip the Marks and Motion sections and the open Export panel; delete the pattern it made.
- After recapturing, update `CANVAS_AREA` in LandingPage.tsx. The artwork was at 188,148 (660×659), padded to 184,144 (668×668) in the 1440×900 shot.

Checked:
- tsc app 91 (baseline), worker 0; eslint clean; vitest 188
- 1440, 1280, 768 and 375, light and dark: no sideways scroll; one canvas on the page, and it plays inside the editor shot; header links land below the sticky header (scroll-mt 88px)
- FAQ opens by click and by Enter on the focused question
- Signed out, Start a pattern opens sign-in at /new; signed in, the header and footer read Open patterns; no console errors; A has no leftover pattern from the capture

Not verified:
- Reduced motion live (still frame by code)
- A real phone
- Retina sharpness on a real 2× screen (the shots are 2×)

### Hero rebuilt on mindcloud.co's (8 Nov 2026, pass 4)
The user found pass 3 "very boring" ("I never said there shouldn't be any pattern") and asked for mindcloud.co's hero with Dottra's content and an animated pattern behind it.

- [x] `src/v2/landing/Hero.tsx`:
  - The sky is a gradient built only from DS tokens: `ds-popover` to `ds-accent` to `ds-canvas`, so the bottom meets the page in either theme.
  - The `GridBackdrop` (Ripple, Flow, Clouds) is drawn in white by pointing its colour tokens at `--ds-on-accent` on a wrapper. It's masked clear of the text and fades out at the bottom.
  - Faint lines mark the content column's edges.
  - The header is transparent over the sky, with text links.
  - Then the pill linking to How it works, the two-line headline and the paragraph.
- [x] Mindcloud's prompt card became "Start with": a mark picker (Dot / Dash / Cross / Diamond) plus a round Start button.
  - Picking a mark switches the sky's pattern to it (`GridBackdrop` has a new `mark` prop).
  - Start goes to `/new?mark=<mark>`. `NewProject` → `defaultDesign(mark)` only accepts the 4 marks, via `startMark.ts` (2 tests).
- [x] Mindcloud's "Trusted by" row became "Exports to": MP4, GIF, PNG, SVG, CSS, React.
- [x] `GridBackdrop` stops its loop while offscreen.
- [x] The editor shot moved out of the hero to the first section under it. How it works, FAQ, the closing card and the footer are unchanged.

Checked:
- tsc app 91 (baseline), worker 0; eslint clean; vitest 190 (188 + 2)
- 1440 light, 375 dark: no sideways scroll; the sky blends into the page; the dots play and clear behind the text
- White text contrast over the gradient, computed: the paragraph's worst point is about 4.6:1 (white at 80%), headline line 2 about 6.7:1, the pill on the dark top 17:1
- Picking Cross switched the sky to crosses
- `/new?mark=cross` created a pattern whose Marks type is Cross (test pattern deleted)
- No console errors

Not verified:
- Reduced motion live
- A real phone
- 768 and 1024 widths: only 1222 (the pane's own width), 1440 and 375 were looked at

### Sections from Pryzm, Raycast and mindcloud; the sky reworked (9 Nov 2026, pass 5)
- [x] Hero sky (`Sky.tsx`), after several rounds with the user:
  - A dark orange (accent 30% + black) over the top 15%, the accent through the middle, then the page colour. Both blends are eased with smoothstep stops.
  - White text throughout.
  - The landing has its own pattern looks (`hive`, `shards`, `tide` in backdrops.ts, not in sign-in's BACKDROPS), drawn faintly in the page colour.
  - Primary and secondary buttons replace the mark card. `/new?mark=` was removed again.
- [x] `LivePattern.tsx`: one export-renderer canvas (pauses offscreen, still under reduced motion), used by the editor shot, the graph and the code panel.
- [x] Editor shot plus "Open the editor →" (Pryzm, "Try the Studio").
- [x] How it works as a graph (Pryzm, "Wire it up as a graph"):
  - The Marks, Field and Motion nodes are real controls, wired with dashed curves into a live Pattern preview.
  - The wires are measured from the ports; on phones the nodes stack and the wires hide.
- [x] Value tiles: Live, In the browser, Saved, Shareable (Raycast).
- [x] Ship it as code (Pryzm, "Embed"): a live pattern with the real `DottraCanvas` usage. ReactExporter writes a self-contained file.
- [x] FAQ in Pryzm's two columns, all answers open.
- [x] Closing card in the brand colour with the `tide` look (mindcloud).
- [x] Footer with columns and "Runs in your browser" (mindcloud and Pryzm).
- [x] Removed: the three Orelin rows and their crop images (`marks`, `motion`, `export` PNGs).

Checked:
- tsc app 91 (baseline), worker 0; eslint clean; vitest 190 (`previewState`: every graph combination builds; the template state loads)
- 1440 light and dark, 375 dark: no sideways scroll; the graph's wires meet the ports; picking Cross, Radial and Spiral redraws the preview; the sky blends smoothly

Contrast (simulated):
- Header and headline pass.
- The white paragraph and pill on the full orange are about 3.7:1, under 4.5:1. That's the user's choice of white text.

Not verified:
- Reduced motion live
- A real phone
- 768 and 1024 widths

### mindcloud's sky, studied at the source; Raycast's bento (9 Nov 2026, pass 6)
- [x] The sky (`Sky.tsx`) is rebuilt from mindcloud's live CSS:
  - **The gradient:** `radial-gradient(201.67% 105.6% at 50% -6.34%)`, a wide ellipse just above the top, so the bands curve like a dome. Six stops at mindcloud's positions, in orange: accent with black at 10%, 20% and 55%, then the accent, then accent with the page colour at 55%, then the page.
  - **The mask:** solid to 72%, 70% at 84%, clear at 100%.
  - **The light beam:** our own shape; mindcloud's recipe (12% opacity, 56px blur, plus-lighter).
  - **The hero:** 860px tall on desktop, with content at mindcloud's proportions of the sky (pill 25%, headline 34%, paragraph 50%, buttons 60%, formats at the bottom).
  - **The pattern:** fades out towards the top.
- [x] A Raycast-style bento (`Bento.tsx` and `landing.css`) replaces the value tiles, acting out real features:
  - **Export:** a format list, a live preview, and steps that tick in.
  - **Share:** a link that copies, and its read-only preview.
  - **Autosave:** the patterns list, with "Saving" giving way to "Saved" and times written by `editedAgo`.
  - **Motion:** CSS keyframes, opacity and transform only, in an 8s loop. With reduced motion everything shows finished.
- [x] Wide previews use denser grids (`graphState` side 72 or 64) so their marks stay small.

Checked:
- tsc app 91, eslint clean, vitest 190
- 1440 light and dark, 375 dark: the dome reads smoothly in both themes; the closing card uses the same dome; the bento loop timeline was sampled each second (steps 1→2→3, clear, repeat; the swaps flip); no sideways scroll; no console errors

Not verified:
- Reduced motion live
- Tablet widths
- A real phone

### The working editor in the hero; tilt, top space, no eyebrows (9 Nov 2026, pass 7)
- [x] **The editor in the hero is live** (`LiveEditor.tsx` replaces the screenshot and `EditorShot.tsx`).
  - It's the real sidebar on the store, with the canvas drawing the store's design. It's laid out at 1440×900 and scaled to fit.
  - The top bar is honest: the pattern's name and an "Open in editor" button. That button opens the design, with every tweak, as a new pattern (`/new?share=`). If the link would be over 8,000 characters, it opens the template instead.
- [x] **The demo** (`editorDemo.ts`, after orelin.app's Screen Studio video):
  - A cursor clicks the real buttons and drags the real sliders.
  - A camera springs in on the controls and back out, following the cursor.
  - It loops through three looks: hex rings rippling, triangles in a diagonal wave, and dots on turbulence clouds (the opening design, so the loop never jumps).
  - It keeps playing on hover. A press inside hands it over, and the sidebar scrolls again.
  - It waits offscreen. With reduced motion there's no script.
- [x] **The design:** Clouds on a 40×40 grid, in a four-step palette (blue, violet, pink, cyan), deeper in light and brighter in dark.
- [x] **`LivePattern`:** observers are set up once, and new designs swap in without recreating them. New props: `playing` (Pause holds the frame) and `density` (sharp under zoom).
- [x] **The tilt:** the editor leans back (`perspective(1000px) rotateX(22deg) scale(1.04)`) and stands up over the first 520px of page scroll. It's CSS scroll-driven, transform only, and flat with reduced motion or without scroll timelines. The hero is now `overflow-clip`, so the timeline reads the page.
- [x] **Spacing and eyebrows:**
  - The hero content starts lower: 136px on desktop, 96px on phones.
  - No eyebrows: the section labels, the FAQ label and the hero pill are gone.

Checked:
- tsc app 91, eslint clean, vitest 190, `vite build` passes
- 1512×820 in light and dark, and 375:
  - The loop ran through all three looks, with the menus opening and options picked.
  - Frame times averaged 114 fps on a 120Hz screen, with no frame over 33ms.
  - The camera moved at most 15px and 0.009× zoom per frame, so there are no jumps.
  - The tilt changes with scroll.
  - The share link is 7,041 characters and decodes to the current design.
  - No sideways scroll.
  - Phones show the canvas alone.

Not verified:
- Reduced motion live
- Firefox, which has no scroll timelines (the editor should be flat)
- Opening the share link through a real sign-in
- A real phone

### The hero demo: view-only, three coloured looks (15 Nov 2026, pass 8)
- [x] **View-only.** The editor stage is `inert`: no clicks, keys, focus or tooltips. The viewport is `role="img"`, with a label describing the demo.
  - The takeover on press is gone, along with the "Open in editor" share link and the landing page's `TooltipLayer`.
  - The top bar shows the editor's real Share and Export buttons, as a video would.
  - The script still drives the controls: programmatic clicks and input events work inside `inert`.
- [x] **Three looks, each with its own background and a three-hue gradient on its marks** (16 palette steps, no hard bands, no orange, no purple):
  - A halftone orb of dots, rippling, on Klein blue `#1F3DFF`: blue, then sky, then a white middle. This is the opening design, and phones show it.
  - Hex stripes in a wave, on forest `#06291F`: sky, then mint, then yellow.
  - Dashes along a flow field, sweeping, on butter yellow `#F4E27A`: green, then teal, then navy.
- [x] **The cursor sets the colours.** Each pass, it taps Background and then Mark in the Color section. Their pickers open outside the stage, so a tap sets the colour through the store's setter.
  - Each pass also drags Min or Max size only when it changes.
  - The design keeps its own colours in both themes.

Checked:
- tsc app 91, eslint clean, vitest 190, `vite build` passes, no console errors
- 1512×820 in light and dark:
  - The loop ran Hex, Dash and Dot, with the field, background, palette and motion changing each pass, at about 7.5–9s per look.
  - A real click on a sidebar control changed nothing and took no focus, and the demo kept playing.
- 375: the orb plays alone, with no sideways scroll.

Not verified:
- Reduced motion live (the orb should hold still)
- Firefox
- A real phone

Rejected by the user: the three unrelated colour pairs ("learn colour combinations better"). Next: one Klein-blue system (blue, its tints, near-black, cream), with gradients only between neighbours. See lessons.md.
- [x] **Mac window bar** on the editor frame: traffic lights, with "dottra.app" as the title. Checked at 1512; not yet at 375.

### The hero demo: six looks in the reference colours (15 Nov 2026, pass 9)
Asked for: no hex wave stripes; the colours from the four references (demoday, Kit, tutu, Mivi), more of them, as gradients; then orange added, and the navy, neon yellow and dark green grounds taken out.
- [x] **Six looks**, each a solid ground under a two-colour gradient on its marks (`LOOKS` in `editorDemo.ts`):
  - Dia, Distance → Spread, Pulse: light blue `#BFE3FF`, sky to navy.
  - Pixel, Directional → Row, Wave: magenta `#F03AA5`, lavender to white.
  - Cross, Radial → Radius, Spiral: lime `#C8F169`, green to dark green.
  - Dash, Noise → Flow, Sweep: peach `#FFD9C2`, orange to magenta.
  - Hex, Noise → Turb, Wave: lilac `#D8C7FF`, periwinkle to violet.
  - Dot, Distance → Hollow, Ripple: orange `#FF6A2B`, peach to a white middle. The opening design, and what phones show.
- [x] No Wave field (stripes) and no Glow motion (it fades the marks out mid-cycle).
- [x] `LiveEditor.tsx` opens on the orange orb and sets the Turb and Flow noise the other looks use.

Checked:
- tsc app 91, eslint clean, vitest 190, `vite build` passes, no console errors
- 1280×800, light: all six looks seen at rest in the live loop, about 8–10s each
- 375, by measurement: one canvas (the orange orb), no sideways scroll, the Mac bar inside the frame

Not verified:
- The hexes are read by eye from the pasted references, not sampled
- Dark theme this pass (the looks' colours don't change with the theme)
- 375 by eye, reduced motion live, Firefox, a real phone

### The hero demo: neon gradients tried and reverted (15 Nov 2026, pass 10)
Asked for: colours that pop, from three new references (the limitless texture; the Base, Push and All-Out mesh gradients); then no blue-to-pink gradient, only three gradients, added to the existing patterns; then "you have spoilt the whole thing, let's go back to before i sent you gradient ideas".
- [x] Tried: all six looks recoloured with gradients sampled from the references (limitless, Base, All-Out), marks grown past 100%, Dash swapped for Bar and Cross for Dot, two looks on black. Rejected.
- [x] **Reverted to pass 9**: `LOOKS` and its colours in `editorDemo.ts`, and the opening design in `LiveEditor.tsx` (orange orb, peach to white, 8–100), restored from the text read before the change. The six looks are the ones listed under pass 9 above.

Checked:
- tsc app 91, eslint clean, vitest 190, `vite build` passes
- 1280×800, light, in the live loop: all six pass 9 looks reached with the expected mark, field, sizes, ground and motion in the store (Dia on light blue, Pixel on magenta, Cross on lime, Dash on peach, Hex on lilac, Dot on orange)
- No gradient-pass names left in `src/v2/landing/` (`GLOW`, `BASE`, `outLime`, `baseCyan`)

Not verified:
- A clean console: the four errors in the buffer date from a broken mid-edit state earlier in the pass, and the buffer wasn't cleared
- Dark theme, 375, reduced motion, Firefox, a real phone (unchanged from pass 9)

### The hero demo: seven looks, the gradient opener, dissolves (15 Nov 2026, pass 11)
Asked for: "mindblowing patterns, these feel basic", more of the reference colours; white instead of cream; the orange opening look replaced with the lime-to-black gradient; "the whole thing to be smoother"; all the current patterns shown; black not the main colour of the first one.
- [x] **Seven looks** (`LOOKS` in `editorDemo.ts`): gradient tiles (opens and closes the loop), hatched sphere (L-Dash at 45°, thickness by field, navy on light blue), brush strokes (Dash on Flow, orange to magenta on white), lattice (Cross, white middle on magenta), engraving (L-Dash on Turb, green on lime), leaves (Eclipse on Flow, violet to white on green), hex contours (Hex on Turb, quantized, plum on lilac).
- [x] **White, not cream**: the brush strokes' ground is `#FFFFFF`; no cream or peach left in `src/v2/landing/`.
- [x] **The gradient opener, black no longer the main colour**: Pixel 70–92% (was 6–94%), Distance → Hollow from Top Center, marks `ink, slate, aqua, aqua, mint, citron, citron` on ink. Lime, mint and aqua cover the canvas; black is the bottom edge and the gaps.
- [x] **Its own Amplitude (0.2)**: `Look.amplitude` (0.8 unless given); the cursor drags the Motion section's Amplitude slider before picking the motion, down for the opener and back up for the next look. `load()` takes the opener's sizes and amplitude from `LOOKS` (`OPENING_SIZES`, `OPENING_AMPLITUDE`), so the two can't drift.
- [x] **Dissolves** (`LivePattern`, `dissolve` prop, on for the hero's `StoreCanvas` only): a changed design fades in over the last frame (kept on a second canvas) for as long as it's been since the change before, up to 300 ms; changes under 24 ms apart (a smooth drag) draw straight. No allocation in the loop; off under reduced motion and while paused. Sky and the How it works graph are unchanged.

Checked:
- tsc app 91, eslint clean on `src/v2/landing/`, vitest 190, `vite build` passes
- A board of all seven looks drawn at rest by the export renderer from the store (sent to Danny)
- The opener at eight points of its ripple at Amplitude 0.2: the tiles stay separate throughout
- 1280×800, light, live after a reload: the opener shows with Min 70 / Max 92; over 57 s the loop ran leaves → hex contours → gradient tiles → hatched sphere → brush strokes with the expected mark, field, ground and motion in the store; Amplitude dragged to 0.2 before Ripple and back to 0.8 before Spiral; no errors thrown
- The dissolve, by sampling canvas pixels after a click: the values move gradually over about 200–300 ms instead of in one frame

- Frame pacing with the dissolve on, 34 s of the loop (4103 frames): p50 8.3 ms, p99 9.3 ms, max 17.1 ms, none over 20 ms; the same as before it
- Console after a fresh reload: no errors (the ones in the buffer were from hot reloads mid-edit)

Not verified:
- Lattice and engraving live in this pass (their settings didn't change; they're on the board)
- Dark theme, 375, reduced motion live, Firefox, a real phone

### The hero demo: brighter gradient tiles, hex contours first (15 Nov 2026, pass 12)
Asked for: "make the first one pop more", "then make no 7 the first one" (numbers from the board: 1 = gradient tiles, 7 = hex contours).
- [x] **Gradient tiles pop**: saturated stops from Danny's gradient instead of the pastel ones (`ink, cobalt, azure, aqua, mint, citron, glint` on ink), a near-white lime core at the top, and tiles shrinking from 92% to 60% away from the light (was 70–92%), so the look has depth as well as colour. Max stays 92 and Amplitude 0.2, so the ripple never merges the tiles. Picked from a board of six variants (D).
- [x] **Hex contours opens and closes the loop**: it is now the last entry in `LOOKS`, and `load()` in `LiveEditor.tsx` sets it (Hex, Turb, quantize 5, inverted, Pulse, plum on lilac). The gradient tiles are the first look the cursor builds.
- [x] Loop order: hex contours → gradient tiles → hatched sphere → brush strokes → lattice → engraving → leaves → hex contours.

Checked:
- tsc app 91, eslint clean on `src/v2/landing/`, vitest 190, `vite build` passes
- A board of all seven looks in the new order, drawn by the export renderer from the store (sent to Danny)
- 1280×800, light, live after a reload: the store opens on hexagon / turbulence / pulse; the cursor then sets pixel (2.3 s), Hollow (19.6 s), the ink ground (21.4 s), Amplitude 0.79 → 0.2 (22.4–23.0 s), Ripple (24.1 s), origin top centre
- Console after the pass 12 marker: no errors

Not verified:
- A live screenshot of the tiles at rest (both shots landed after the next look had started; the board shows the look)
- Dark theme, 375, reduced motion, Firefox, a real phone

### Landing page sections: write-up before content (15 Nov 2026)
Asked for: a quick write-up of the seven sections (hero, use cases, how to use, features, FAQs, CTA, footer), with saaspo.com as the reference; Danny brings the content next.
- [x] Write-up in `tasks/landing-sections.md`
- [ ] Danny's content for each section
- [ ] Rebuild the sections (plan first, once the content is in)

### Landing page sections: rebuilt with Danny's content (15 Nov 2026)
Asked for: the seven sections rebuilt with the "Dottra landing page content" document, word for word. Answers to the gaps: free for now; patterns are yours commercially; thirteen marks; no Legal column. Two layout references added mid-build: miter.com's product section (used for How it works) and a three-card picture-and-caption image (used for Use cases). Queued after the sections: the live editor on a soft grainy backdrop, like the window image Danny sent.
- [x] Look builders in `previewState.ts` (the hero's approved colours, exported from `editorDemo.ts`), with tests
- [x] Use cases (`UseCases.tsx`, `#use-cases`): four picture-and-caption cards, a live pattern with a small mock of the setting floating on it
- [x] How it works (`HowItWorks.tsx`, `#how`): rebuilt as miter.com's Products section as it is, on dark (see below)
- [x] Features (`Features.tsx`, `#features`): one bento, "Ship it as code" large, eight small tiles; `Bento.tsx` and `ShipAsCode.tsx` deleted
- [x] FAQs as an accordion, eight questions
- [x] Closing card: new copy, one button, a faint pattern
- [x] Footer: Product and Account columns, no Legal, the wordmark in dots; `/projects?signup` opens sign-up
- [x] Hero nav: Use cases, How it works, Features, FAQ
- [x] Queued: grainy backdrop behind the live editor. Built (an SVG noise filter, `EditorBackdrop.tsx`), then removed on Danny's word ("remove the background image")
- [x] The editor's title bar: Safari on macOS Tahoe, dark in both themes (traffic lights, sidebar and back/forward capsules, the address field centred, share/new tab/tabs); the window runs edge to edge under it, no bezel
- [x] How it works, Miter's section as it is (Danny: "recreate the way it is, just change the color and type"): 52px heading in the 1200px frame; a sticky bar of four tabs (icon and title, 60px tabs, 6px inset) that lets go when the panels end; 40px ruled spacer; dotted band; four panels (label row over a dashed rule, 44px title and 18px line in a 421px column, sub-tabs at the bottom; the pattern at 600 × 638 with the editor's control on it); a strip under each (here "Next step" and the next step's title); hatched bands; a closing row (the section's line at 32px and "Start creating" beside a pattern); dashed and hatched rules out to the window edges
- [x] Sub-tabs step through on their own while their panel is in view (6s each), a ring filling clockwise before the chosen one and sliding to the next (two half rings turned by transform); still, full rings under reduced motion
- [x] Dark sections: How it works, then FAQs, the closing card and the footer as one dark block (a nested `v2-root` with `data-theme="dark"`); Use cases, Features and the hero follow the page theme
- [x] Verify in the browser (1280×800 and 375, light and dark)

Review:
- Checked in Chrome at 1512 × 762 (visible tab): How it works beside miter.com at the same width (frame, heading, tab bar, panel and strip sizes match); the sticky bar follows the scroll, including jumps of a page or more; clicking a tab, a sub-tab (Spiral: the sub-tab, the card's control and the pattern all change) and "Next step" (lands at 74px, under the bar); the ring fills and moves on (Dot → Dash → Cross); FAQs and footer on dark.
- Checked in the built-in browser: the dark title bar at 1280 × 800; How it works, FAQs and the closing card at 375 wide (panels stack, no sideways scroll; the five export sub-tabs scroll sideways inside their row, as Miter's do on phones).
- Checks: tsc 91 errors (the baseline, none in the landing), eslint clean, vitest 191 passed, `npx vite build` passes.
- Choices to confirm with Danny: no "PRODUCTS"-style label over the heading (his earlier "no eyebrows"); the section's subheading moved to Miter's closing row, beside "Start creating"; Miter's strip holds "Next step" (no customer stories to link); Miter's speckled band drawn as a dot grid.
- Not verified: reduced motion (can't be emulated here; the CSS and JS guards exist); the built-in browser pane was hidden for part of the session, so its screenshots there were stale and Chrome was used instead.

## Deploy: the hero demo and the sections write-up (15 Nov 2026)

- [x] Committed as 3f630bb on `accounts-and-projects` (not pushed)
- [x] Built with `npx vite build`, deployed with `npx wrangler deploy`: version 2e4b65e1-cd87-4427-aa6f-c3093af888ad
- [x] Live check on dottra.app at 1512 wide: serves the new bundle, the hero opens on hex contours, the cursor builds the gradient tiles next, no console errors, `/api/auth/get-session` answers 200
- [x] The sections write-up sent as `tasks/landing-sections.pdf` (untracked; made from `tasks/landing-sections.md`)

Not checked live: dark theme, a phone, reduced motion, Firefox.

## Landing page: kerning, smaller headings and the fuller copy (15 Nov 2026)

- [x] Kerning: every heading in the display face (Sora) at -1px letter-spacing
- [x] Headings smaller: hero 56 → 48px, section headings 52 → 40px (30 on phones), How it works step titles 44 → 32px (28 on phones)
- [x] Sora for headings only; card titles, FAQ questions, the "Step 0N" labels, subheadings and body in Geist (the dashboard's face)
- [x] Danny's "Dottra — Landing page content" copy, word for word except where he answered otherwise:
  - Use cases: new heading and subheading, six cards (two new: Brand & Visual Identity, a business card over a diamond pattern on black; Creative Exploration, a panel of choices over a corner-pair flow on white), three columns on desktop
  - How it works: new heading, the subheading under it, new step lines, step 4 "Export your creation"; the closing row keeps the button beside its pattern
  - Features: new heading, subheading and nine lines; tiles renamed "Multiple export formats" and "Shareable creations"
  - FAQs: new heading and subheading, ten questions
  - Closing card: "There's a pattern in everything. Create yours." and its line
  - Footer: the new description; Resources and Legal columns, their links marked Soon, not clickable
- [x] Danny's answers (15 Nov 2026): "thirteen" marks, not "eight" (the picker has 13); commercial use stays "Yes. The patterns you make are yours…"; pricing stays "free while it's in early access"; Resources and Legal shown as Soon

Review:
- Checked in Chrome at 1512 × 706: every section read against the document; computed styles show Sora only on the hero, the section headings and the step titles, all at -1px; the first FAQ row opens; the footer's four columns sit on one row beside the description.
- Checked in the built-in browser at 375: six use cases and ten FAQs, all headings 30px, no sideways scroll; the footer's Soon tags wrap under their link instead of running off the edge.
- Checks: tsc 91 (baseline), eslint clean, vitest 191 passed, build passes.
- Choices to confirm: the How it works subheading now sits under the heading (as every other section's does), so Miter's closing row holds only the button; the "01." numbers in the document aren't shown on the cards.

## Landing page: How it works slides sideways (15 Nov 2026)

Danny: "instead of the how it works section to list it all vertically, let's have it horizontally". He picked "Slide sideways on scroll" from three layouts, and "Don't ship yet".

- [x] From lg (1024px) up, the steps sit in one row. A frame holds still in the window: the tab bar, a dotted band, the track and another dotted band. It is centred, and its track is at most 638px tall. As the page scrolls, the track slides the steps past, 80vh of scroll per step.
- [x] Each step holds still for half the scroll between two steps, then eases across in the other half. The tab bar follows the step in view.
- [x] Clicking a tab scrolls the page to where that step holds still.
- [x] Tabbing into a step that has slid away brings it back. The track is clipped, not scrolled, so focus can't push it out of line.
- [x] Miter's hatched band now stands upright between steps; it shows as they slide.
- [x] Below lg the steps are a row to swipe. They snap into place, and each is 88% wide, so the next one peeks at the edge.
- [x] On phones the sub-tab names are 20px apart (28 on desktop), so every row fits a 300px panel.
- [x] Reduced motion: no slide. The next step takes the frame half way between.
- [x] Left out: each step's "Next step ↓" strip. Scrolling now moves you on, so the strip has no job left.

Review:
- Checked in Chrome at 1512 × 762:
  - The frame holds at 26px from the top. The track moves 1262px per step, landing exactly on each.
  - A screenshot mid-slide shows the hatched column between two steps.
  - The tab bar marks the step in view.
  - Clicking "Set the motion" scrolls to step 3.
  - Focusing a step 1 control from step 3 brings step 1 back.
  - The closing row follows on with no gap when the frame lets go.
  - No console errors.
- Checked in the built-in browser at 375:
  - No sideways page scroll.
  - Panels are 300px. Swiping the row to step 3 lands on it.
  - Every sub-tab row fits.
- Checks: tsc 91 (baseline), eslint clean, vitest 191 passed, build passes.
- Not verified:
  - Reduced motion (can't be emulated here).
  - Tablet widths between 768 and 1023 (same swipe row as phones).
  - Trackpad smoothness on a real scroll, beyond the stepped checks.

## Landing page: motion everywhere, without a library (15 Nov 2026)

Danny: "this website needs animation, interactions, scrolling, texts, everything. check gsap for effects. i need it to be very very smooth". His answers:
- No library, using GSAP as the reference (CLAUDE.md's rAF-only rule stays).
- Smoothed scrolling on desktop.
- Heading lines rise from a mask.

- [x] `motion/ticker.ts`: one rAF loop for every scroll-linked effect. The smoother runs first, so effects read the scroll in the same frame. The loop sleeps when idle.
- [x] `motion/smoothScroll.ts`: Lenis-style damping of the real window scroll (sticky, observers and scroll timelines keep working).
  - Left native: touch, zoom, sideways wheels, nested scrollers and reduced motion.
  - Keys, presses and the scrollbar take over at once.
  - `scrollToY` glides on the house movement curve, 600–1200ms. The nav and footer links, "See how it works" and the How it works tabs use it.
- [x] `motion/Lines.tsx` + `split.ts`: a heading's lines, measured from an unseen copy at the same width and measured again when the width changes. Each line rises from its own mask, 80ms apart. The heading keeps its full text as its accessible name.
- [x] `motion/reveal.ts`: one IntersectionObserver, and each element plays once.
  - Elements arriving together play as a wave, 80ms apart (40ms for the FAQ rows).
  - Content is hidden only once JS sets `motion-on`.
- [x] `motion/Magnetic.tsx`, `tilt.ts`, `pointer.ts`: magnetic buttons (up to 6px) and tiles that lean (up to 3°). Both ease on the ticker, for fine pointers only.
- [x] Hero:
  - Plays in on load: header, then the two headline lines, the line, the buttons, the editor.
  - Scrubbed: the words drift up and fade over the first 480px, and the sky falls behind at 0.9.
  - The main button is magnetic.
- [x] Use cases:
  - The heading rises, and the cards come in as a wave.
  - Scrubbed: each pattern settles from 108%, and each mock drifts against it.
  - Hover: the pattern scales to 1.04 and the mock lifts 6px.
- [x] How it works:
  - The heading rises.
  - One highlight slides under the tabs with the track.
  - Each panel's text trails and its pattern drifts, for depth.
  - The scroll handler is now on the ticker.
  - "Start creating" is magnetic.
- [x] Features:
  - Tiles rise row by row and lean toward the pointer.
  - The code types in, and the thirteen marks pop in.
  - The patterns get the scrubbed settle.
- [x] FAQ: rows come in 40ms apart, and the plus icon turns on the house curve.
- [x] Closing card: it grows from 0.92 as it rises into view (scrubbed), the lines rise, and the button is magnetic.
- [x] Footer: the description and columns come in as a wave.
- [x] Landing buttons give a little when pressed (scale 0.98, 120ms). Hover colours now change at once (the house rule).
- [x] Tests: wheel units, frame-rate-independent damping, the glide curve and length, grouping words into lines, and wave delays (9 new).

Review:
- Smoothness, in Chrome at 1512 × 706 on a 120Hz display:
  - 30 synthetic wheel turns over 1.8s, then the ease to a stop: 365 frames.
  - Median frame 8.3ms, p95 9.2ms, max 9.3ms. None over 20ms, and no long tasks.
  - The scroll travelled 3000px, at most 18px a frame, and never stepped backwards.
- Seen in Chrome:
  - The hero's entrance.
  - The use-case heading's second line mid-rise, and the cards mid-wave.
  - How it works half way between steps 2 and 3: the highlight sits half way between their tabs, and step 3's text trails its panel.
  - The features' code typing in and marks popping in after their tile.
  - A tile leaning about 1° by 2° under the pointer.
  - The closing button drifting 6px toward the pointer and settling back.
  - The nav's FAQ link gliding to the FAQ (landing 24px from the top, the hash updated). Page Down still scrolls natively afterwards.
  - No console errors.
- In the built-in browser:
  - At 375: no sideways scroll, every heading line fits, reveals play, and nothing magnetic or tilting (not a fine pointer).
  - At 1024: the headings split again for the new width.
- Checks: tsc 91 (baseline), eslint clean, vitest 200 passed, build passes.
- Not verified:
  - Reduced motion (can't be emulated here; the CSS and JS paths exist).
  - Firefox (no scroll timelines there, so the scrubbed decoration sits still by design).
  - A real wheel and trackpad by hand.
  - Safari.

## Landing page: How it works tidy-up (16 Nov 2026)
- [x] Remove the two dotted bands above and below the steps (`Dots` deleted)
- [x] Re-centre the pinned frame without them: top `calc(50svh-368px)`, track cap `calc(100svh-148px)`; a hairline closes the frame's bottom edge
- [x] Each step gets its own mark in its icon: dot, diamond, cross, triangle (the editor's own mark icons)
- [x] A "Start creating" button under each step's line, to /new, magnetic with press feedback

### Review
- Chrome at 1512 × 762: the pin sits 26px from the top and 24px from the bottom, as before; no dotted band left; the four marks show in the tab bar and the step rows; all four buttons go to /new (navigation intercepted, so no project made); step 4 checked at the end of the slide.
- Phone at 375: the button sits under the line, nothing overflows.
- tsc 91 (baseline), eslint clean, vitest 200 passed.

## Landing page: smoother sideways slide, bottom band removed (16 Nov 2026)
- [x] Holds cut from 25% to 10% of each step's scroll; runway from 80vh to 100vh a step (300vh)
- [x] The track follows the scroll with its own easing (`FOLLOW = 10`, like GSAP's `scrub`), so wheel notches no longer jolt it
- [x] The hatched band at the bottom of How it works removed (`Hatch` and `BLEED` deleted, they had no other use)

### Review
- Chrome at 1512 × 762, 120Hz, same synthetic input before and after:
  - mouse wheel (100px notches, 12 a second): biggest move in one frame 61 → 27px, biggest jump in speed between frames 25–43 → 4.9px
  - trackpad flick: biggest move 52 → 23px, biggest jump in speed 8.8 → 1.5px
  - a scrollbar-style jump of 381px now eases the track over ~0.3s instead of moving it in one frame
- No dropped frames on a second pass. The first pass after a load misses a handful of 120Hz frames (17ms, once 25ms), as before.
- Not this change: at rest at the top of the page the hero misses 3–12% of frames (up to 25ms); lower down, none.
- tsc 91 (baseline), eslint clean, vitest 200 passed.

## Landing page: How it works, fewer frames (16 Nov 2026)
- [x] The closing row (the button beside the grey-to-orange pattern) removed; each step has its own "Start creating" now. `CLOSING_COLOURS`, the `closing` pattern, `DASH_Y` and the `PALETTE` import went with it
- [x] The hatched columns between the steps removed (`HatchColumn`, `HATCHING`); the panels now sit edge to edge, 1198px apart at 1512
- [x] Step descriptions 18px → 16px (24px lines) and regular → light (300)

### Review
- Chrome at 1512: the section ends at the steps' frame; the slide still lands exactly on each step (track at −1198px on step 2); descriptions measure 16px, weight 300; no console errors.
- Phone at 375: panels 300px apart with no gap, no sideways overflow.
- tsc 91 (baseline), eslint clean, vitest 200 passed.

## Landing page: tighter heading gaps, no step label (16 Nov 2026)
- [x] Heading to subheading 16px → 8px everywhere (hero, every section header, How it works, the closing card); step title to description 16/24px → 8/12px
- [x] The "Step 01" label row (mark, label, dashed rule) removed from each step; the marks stay in the tab bar (`StepIcon` now one size; `num` and `DASH_X` deleted)

### Review
- Chrome at 1512 and the built-in browser at 375: the gaps read tight and even; no "Step 0x" text left; no sideways overflow at 375.
- tsc 91 (baseline), eslint clean, vitest 200 passed.

## Landing page: glass editor cards (16 Nov 2026)
- [x] The editor card on each step is frosted glass in the editor's light theme: white/40 over a 20px blur (saturate 1.6), a white/50 edge, a soft shadow; the controls inside use translucent tracks, a white selected segment and near-black text (the card overrides the ds tokens, so `SegmentedControl` is untouched). Solid white/95 under prefers-reduced-transparency
- [x] Positioning: centred at the bottom of the pattern, 340px wide at most; 16px clear on phones, 24px from the bottom from sm, 40px from lg. Padding 12px, radius 20px (8px controls + 12px)

### Review
- Tried a dark glass on the same steps too: muddy over the orange and the blue, so the light one stays.
- Chrome at 1512: card centred (130px each side, 40px up, 340px wide); the slide drops no frames in two passes; at rest, turning the blur off made no difference to dropped frames (19/334 without, 8/347 and 5/354 with).
- Built-in browser at 700 (centred, 340 wide) and 375 (268 wide, 16px all round); no sideways overflow.
- Not checked: Safari (uses -webkit-backdrop-filter, which Tailwind adds) and reduced transparency, which can't be emulated here.
- tsc 91 (baseline), eslint clean, vitest 200 passed.

## Landing page: How it works as wonder.design's grid (16 Nov 2026)
Asked for: wonder.design's "From live product to editable design" section, for How it works, with the screenshots done the same way (cropped, faded); plus a second reference of one card in focus among faint ones, fading out.
- [x] The pinned sideways slide, its tab bar, sub-tabs and glass cards are gone. The heading sits in its own row, then the four steps in a grid of hairlines: a third and two thirds, then two thirds and a third (one column below md). Cells are 448px tall at least, 40px padding, the picture pinned to the top and the caption at the foot: the title bright with a full stop, the line after it at 50%
- [x] Each picture is a piece of the real editor laid out at full size and scaled into the cell (wonder lays its windows out at 1200px and scales them to 0.56), faded with wonder's own masks:
  - Pick your marks: the thirteen marks as cards among empty ghost cards in a frame (the second reference), the picked one bright, the field gliding to keep it in the middle; the frame runs off the left and fades
  - Shape your field: the editor window (top bar, canvas, the real Field controls), fading over its last quarter
  - Set the motion: the editor window with the real Motion controls, eased out in steps, the real canvas toolbar floating sharp over the fade
  - Export your creation: the top bar's Export with the real export panel under it, running off the left edge
- [x] A pointer in each cell (wonder's) glides to a control and clicks it every few seconds while half the cell is in view: marks, field type and mode, motion type, export format. They click the real controls, so the store and both canvases change; Wave noise and Glow are never picked. What they change (mark, field, motion) is put back when the section leaves the window, so the hero's demo picks up where it was. Off with reduced motion
- [x] `EditorTopBar` and `StoreCanvas` exported from LiveEditor.tsx so both sections draw the same top bar; the old step state (`stepState`, `STEP_COLOURS`, `GRAPH_*`), its test and the sub-tab ring CSS removed

### Review
- Chrome at 1512: all four cells drawn and the pointers cycling; leaving the section put the mark back (it was Dot, came back Hexagon); no console errors.
- Built-in browser at 700 and 375: one column, no sideways overflow; the canvas toolbar drops to 0.75 on phones.
- Frame rate (Chrome, 120Hz, warmed up): 10s on each row of the grid, 1 and 2 frames over 20ms of about 1,150; a click costs under 10ms. The one long pause (~270ms, no script in it) shows up on the hero and Features too.
- The export panel brings no encoder in: the encoder is still its own chunk.
- The four "Start creating" buttons went with the old panels (wonder's cells have none).
- Not checked: Safari (mask-image and mask-composite are unprefixed there from 15.4) and reduced motion, which can't be emulated here.
- tsc 91 (baseline), eslint clean, vitest 199 passed (the old step-state test removed).

## Landing page: Social Media & Campaigns made real (18 Nov 2026)
- [x] Four reference campaigns rebuilt as layouts with our own copy (`SocialCampaigns.tsx`): a studio's six posts on a black board, three posters, a talk's title slide, a poster in a collage
- [x] Every picture in them (illustrations, photographs, type art) is a plain Dottra pattern in the campaign's colours: a mark, a field, a motion and a ramp, no drawn shapes (Danny: "it doesn't have to be the same")
- [x] The card plays them in turn (Danny's choice): the next fades in over the one showing every 4.5s, only while the card is in view and the tab is visible; patterns move only in the designs on screen; reduced motion keeps the first
- [x] Laid out on a square stage in cqw, so the proportions hold at any size; the card is square at every width so nothing is cropped
- [x] `Look` takes `rows`/`cols` for grids that aren't square

### Review
- Checked each design in Chrome at 1512 and the built-in browser at 574 (one column): layouts, type and patterns as intended, nothing under the slide's title or label, no sideways overflow
- The cycle advances 0 → 1 → 2 on its own; 1,141 frames over 9.5s with none over 20ms (worst 9ms)
- Console clean on a fresh load (the dependency-size warnings seen earlier came from hot reloads while LivePattern was being edited; LivePattern is back as committed)
- tsc 91 (baseline), eslint clean, vitest 199
- Not checked: Safari, reduced motion

## Landing page: Use cases as tabs and cards (18 Nov 2026)
- [x] The section takes the layout Danny sent: the heading, then the six use cases as a vertical tab list on the left (the open one's line under its name, hairlines between) and the open case's cards on the right, three across from 1280px, two from 640px, the list over the cards below 1024px
- [x] Use cases are the tabs (Danny's choice). Social Media & Campaigns opens first, with four cards: posts, posters, a talk slide, and the collage poster. Each is a design floating on a quiet card with Dottra patterns cut into its corners, where the reference has plaster textures
- [x] The other five cases keep their pattern-and-mock picture as one card, with a short title and line of ours, until they're made real
- [x] The rotating Social card is gone; its designs are split into standalone posts, posters and a 16:9 slide, each sized in its own width (cqw)
- [x] Tabs: a roving tab stop, with the arrow keys, Home and End; a new tab's cards fade in (opacity only)

### Review
- Chrome at 1512: all four Social cards draw, 18 live patterns, 961 frames in 8s with none over 20ms (worst 9ms), console clean
- Built-in browser at 1440 and 375: the layout and stacking are right, no sideways overflow; clicking and arrow keys switch tabs, and aria-selected and the panel's label follow
- tsc 91 (baseline), eslint clean, vitest 199
- Not checked: Safari, reduced motion

## Landing page: Use cases in two columns, the display a carousel (18 Nov 2026)
- [x] Two columns (Danny): a narrow one for the six use cases (tabs), a wide one for the open case's display
- [x] The display is a carousel, one design to a slide: the 2×2 posts and the pair of posters are spread out, so Social Media & Campaigns runs eight slides (four posts, two posters, the talk slide, the collage poster), each floating on a quiet ground with Dottra patterns in its corners; the slides are 5:4
- [x] Native scroll-snap: swipe and trackpad move it with the platform's momentum, and the page's smoothed wheel scrolling leaves it be. Round arrows step one slide (disabled at the ends), with a counter; the caption under the display follows the slide. Single-slide cases show no controls
- [x] Carousel semantics: region with roledescription carousel, each slide a group labelled "n of N: title"; the track takes focus for the arrow keys

### Review
- Chrome at 1512: all eight slides checked through the arrows, the counter, caption and disabled Next at 8/8 right; 721 frames in 6s with none over 20ms (worst 9ms)
- Built-in browser at 375: the list stacks over the display, a swipe to the last slide updates the counter and caption, no sideways overflow
- The console errors seen in Chrome were hot reloads mid-edit (an export renamed between two files), gone after a reload
- tsc 91 (baseline), eslint clean, vitest 199
- Not checked: Safari, reduced motion, a real touch swipe

## Landing page: Use cases trimmed (18 Nov 2026)
- [x] The posts are Instagram's portrait size, 1080 × 1350 (4:5); their pattern grids are 16 × 20 to match
- [x] Every Social slide sits on a plain ground (the theme's control-strong grey); the corner patterns are gone
- [x] No caption under the display; the count and arrows stay, right-aligned (without them a mouse can't move the carousel)
- [x] Brand & Visual Identity and Creative Exploration removed, with their mocks and patterns: four use cases remain

### Review
- Built-in browser at 1440: four tabs, the post at 4:5 (measured 0.8), plain grey ground, no caption, the count and arrows stepping to the poster (5/8) and the talk slide (7/8)
- tsc 91 (baseline), eslint clean, vitest 199

## Landing page: Use cases copy, portrait display, autoplay (18 Nov 2026)
- [x] The designs' copy is from other industries, not design (Danny): a coffee roaster's posts (#haldencoffee), a payments company's posters, an energy summit's title slide, a travel company's poster with a train timetable where the code was. The brands are made up
- [x] The display is portrait, 5:6, and a container: a post inset 10cqw is exactly 4:5 with the same margin on every side; posters fill the same height, the talk slide the same width, the collage covers
- [x] Two columns: the tabs at 280px, the display at up to 560px, set to the right
- [x] The carousel plays by itself every 1.8s (Danny: "make the autoplay fast"; was 3.5s) and loops forward (a copy of the first slide after the last, jumped back to once the scroll settles); it plays only in view with the tab visible, holds on hover or keyboard focus, and doesn't play under reduced motion. No arrows; a count stays under it

### Review
- Built-in browser at 1440: display 560 × 672, the post 4:5 with 56px on all four sides; autoplay stepped 3 → 4 → 5 → 6; from slide 8 it moved on and settled back at 1 / 8 with scrollLeft 0
- At 375: 34px on all sides, autoplay running, no sideways overflow
- tsc 91 (baseline), eslint clean, vitest 199
- Not checked: Safari, reduced motion, a real touch swipe

## Landing page: Use cases display as a marquee (18 Nov 2026)
- [x] "Fast, smooth, no stopping" (Danny): the display is a marquee now, not a snapping carousel. The row of slides is there twice and slides left one row's width a loop at one even speed, 1.6s a slide (12.8s for eight), as a CSS animation on transform, so it runs on the compositor. Paused offscreen and in a hidden tab; still under reduced motion
- [x] The count is gone
- [x] The travel poster is out of its collage, alone on the plain ground at the posters' height; the collage's cut-outs and paper are removed

### Review
- Built-in browser at 1440: the row moves about 2.9px a frame at 120Hz (560px every 1.6s), 360 frames in 3s with none over 20ms; the window shows the work passing through, no count; slide 8 is the travel poster on grey
- tsc 91 (baseline), eslint clean, vitest 199
- Not checked: Safari, reduced motion

## Landing page: Every reference design, more colour, all portrait (18 Nov 2026)
- [x] The designs that were missing are in: the open day post (its photograph now light-blue strokes, details on a navy band), the type-only post, and the third poster (the grey grid lit yellow). Eleven slides: six posts, three posters, the summit's title card and the travel poster
- [x] Less orange (Danny: "orange is too much"): each post has its own pair from the page's palette, deep green with lime, lilac with plum, cobalt with blue to mint, magenta with lavender to white, ice with light blues; only the type-only post stays orange
- [x] The summit's title slide is portrait now (Danny), at the posts' 1080 × 1350 with the same even margin, its arcs re-cut for the taller frame
- [x] The marquee's loop is 17.6s for eleven slides (1.6s a slide)

### Review
- Built-in browser at 574 (one column): each slide paused in turn and checked: every post's colours and type, the open day's line legible over the lighter strokes, the lit poster, the portrait title card with its arcs clear of the title and the summit's name
- tsc 91 (baseline), eslint clean, vitest 199

## Landing page: Banking poster and arrow marks (18 Nov 2026)
- [x] The banking poster has more content, laid out as the open day post (Danny): the bank's name (Fernbank, made up) and "Business" over the picture, the crosses starting below them, the headline under the picture, and a dark band at the foot with Monthly fee £0, Payouts Same day, Card reader Free, and "Open an account in ten minutes →"
- [x] No arrow marks: arrow isn't in the editor's picker of thirteen marks (MARK_OPTIONS), so the hiring post's arrows are dashes and the Motion Graphics tab's pattern uses tapers
- Checked in the built-in browser (paused on each changed slide, and the Motion Graphics tab); tsc 91, eslint clean, vitest 199
- [x] The yellow poster is a real poster now (Danny: "not a poster or social media design or anything"): Fernbank's payments poster, the pair to its business one. Name and "Payments" at the top, "Paid in seconds, not days." filling the top, squares sweeping in from the left as its picture, and Settles in 3 seconds, Fee 0.9% a tap, Works with Every card in a row at the foot. Checked paused in the built-in browser; tsc 91, eslint clean, vitest 199
- [x] The lit grid poster is removed (Danny); ten slides now, a 16s loop. Checked in the built-in browser; tsc 91, eslint clean
- [x] Fernbank's business poster is black and white, mostly black (Danny): white type and white crosses fading to grey on black, the details band white with black type
- [x] The travel poster is deep sea teal (Danny: another colour): white type, the halftone sphere teal to sea glass to pale sand, a white "Plan a trip" button with teal type
- [x] The cupping night post is calm at the top (Danny): its diamonds grow from low down (origin 0.66, 0.72, sizes from 0), so under the headline and date they're tiny and close to the cobalt. All three checked paused in the built-in browser; vitest 199, tsc 91, eslint clean
- [x] The marquee is slower (Danny): 2.6s a slide, a 26s loop for ten (was 1.6s). Measured in the built-in browser: 2.6s per slide
- [x] The type-only post has a pattern and isn't orange (Danny): violet, white type, and under the copy a clean halftone, dots in even rows growing toward the foot, lavender to white (stems were blobby, then corners, then this, Danny: "make this cleaner")
- [x] The travel poster is deep plum (Danny didn't like the teal): white type, the sphere purple to lavender to white, a white button with plum type. Both checked paused in the built-in browser; vitest 199, tsc 91, eslint clean
- [x] The plum poster is an event now (Danny): the Kestrel Quartet's open-air concert, "Strings under the stars", a line on the evening, Date 21 June, Doors 19:30, Tickets From £18; its pattern is the venue, an amphitheatre's tiers of seats curving up from the stage at the foot, larger toward the stage, rippling out from it
- [x] The display's ground is near black (#141414) with a faint, still dot pattern behind the moving row (Danny: dark, the pattern very faint), so there are no seams between slides; the designs have a white hairline at 10% so the black one still reads
- [x] Hero: the "Open the editor →" button under the editor is gone; the editor is in the dark theme whatever the page's; on phones its frame runs 10px into the margins and is 4:3, the pattern covering it (StoreCanvas takes `fit`)
- Checked in the built-in browser at 574 and 1440; vitest 199, tsc 91, eslint clean
- [x] The display's ground pattern is tiny (Danny): a 50 × 60 grid of dots at 12–40% of a cell, still faint and still. Checked at 1440
- [x] No stroke around the designs (Danny): the hairline is gone, only the shadow stays
- [x] The hero sky's dots are light orange (Danny), not the page's white: the backdrop's three colours set to #FFB78F / #FFC9AA in Sky.tsx (only the hero uses it). Checked at 1440
- [x] The hero sky's dots are lighter still (Danny): #FFD6BF / #FFE6D8
- [x] Stock photos in four designs (Danny approved the download): public/landing/photos/ barista, roasting, violins, bakery (Unsplash License, 1080px, 932 KB in all, credits in SocialCampaigns.tsx). The hiring and roasting posts put the photo beside a strip of their pattern, the Fernbank business poster shares its picture band between the bakery and the crosses, and the concert poster has the violins beside its headline. Images sized by width and height (an img given only insets keeps its own ratio and overflowed), loaded up front at low priority so none pops in mid-marquee. Checked paused on each in the built-in browser, all 8 images loaded, console clean; vitest 199, tsc 91, eslint clean
- [x] The photos are the main picture now (Danny: "they need to be a major part of the poster", "researchy"). From the realmscraft reference's photo posts (photo full bleed in the brand colour, type over it, an info band) and print's halftone-to-flat: each photo is a duotone in its design's own two colours (greyed, screened over the dark, multiplied by the light), filling the design or most of it, and a Dottra pattern drawn over its edge dissolves it into the flat colour (LivePattern's `transparent` is back for this):
  - Hiring post: the barista full bleed in plum and lilac, headline over a plum scrim, lilac dots growing to solid at the foot
  - Roasting post: the green headline block over the drum in green and lime, the block breaking into diamonds down into the photo
  - Fernbank business poster: the shop across the top 64% in black and white, its name over it, the photo pixelating into black; the headline set on two lines above the white band; the crosses are gone
  - Concert poster: the stage across the top 54% in plum and lavender, the headline over it, dissolving into plum dots; the amphitheatre is smaller at the foot
  Checked paused on each at 574 in the built-in browser, all 8 images loaded; vitest 199, tsc 91, eslint clean
- [x] Dark use cases tried and reverted (Danny): back to the page's own theme, with the section's 120/160px top margin and How it works' top margin as before
- [x] The display is wider (Danny): it fills the right column (280px tabs, the display 1fr), landscape 6:5 from 1024px so a poster and part of the next show at once (744 × 620 at 1440, slides 517 × 620, sized from the display's height in cqh, the display a size container); portrait 5:6 and at most 560px below 1024px, one at a time; a single-picture case fills it; the ground pattern covers. Checked at 1440 and 574; vitest 199, tsc 91, eslint clean
- [x] The page's two vertical lines run down every section below the hero (Danny): a Rails layer (How it works' FRAME geometry, 1280px inset 16/24/40) under the light sections from the hero's foot and under the dark FAQ-to-footer part, each in its theme's hairline; How it works covers them with its own at the same x (120 / 1320 at 1440). The space before the dark part moved inside the light wrapper so the lines don't break. From 768px only. Checked at 1440; vitest 199, tsc 91, eslint clean
- [x] The hero editor's artwork fills the workspace up to the sidebar (Danny: wider), the pattern covering it (StoreCanvas fit cover), no longer a 716px square with dark either side. Checked at 1440: 696 frames in 6s, one at 25ms, as before

## Landing page: Web & Digital Experiences made real (18 Nov 2026, in progress)
- [x] Research: One Page Love's dot-grid collection (onepagelove.com/tag/dot-grid): Builders Table (event page, dark hero, pattern panels, stats), The Content Architecture (type spiral, dark and cream halves), MA Studio Speculative Software (big blue type over a photo), Modulify (full-bleed photo hero, dot grid below), Paper and Kevin (product pages)
- [x] Danny sent his own seven references instead (heroes, a footer, a split pattern tool) and asked for heroes, footer, sign-up/sign-in and other web experiences
- [x] The hero editor is wider, 24px from the window up to 1200px, lined up with the page's vertical lines (1392px was too wide)
- [x] Eight web pages in browser windows (WebExperiences.tsx), made-up businesses outside design, graphics in picker marks only:
  - Harbourline freight hero: serif headline, mono nav, a port skyline of periwinkle L-dashes (windows left out)
  - Claimwise insurance hero: dark nav pill, big serif headline, two rows of vertical L-dash rules, a few violet
  - Tablekeeper bookings hero: a band of tall slats (pixel 0.5 × 1) in brown, olive and pales, serif headline, logo strip
  - Brightfield solar hero: split serif headline around two tilted rings of crosses
  - Acreage farm-data hero: framed page, contoured field of tiny dashes, logo strip
  - Northway travel footer: link columns over a landscape of tiny squares, lime to blue, fading in
  - Fernbank sign-in: form on the left, tall slats in a blue-to-peach glow on the right
  - Acreage sign-up: card over a field of green tapers
- [x] Web slides are landscape (6:5) through the same marquee (UseCase `wide`); `Look.shape` sets a mark's own shape; the shared pattern helpers moved to looks.ts and Marks.tsx; patterns on a page draw their marks only so they can't cover type
- [x] Checked each page paused at 1024 in the built-in browser; 721 frames in 6s, none over 20ms; console clean; vitest 199, tsc 91, eslint clean

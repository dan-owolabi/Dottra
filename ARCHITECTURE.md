# GridMotion — Architecture

This document records the system design decisions for GridMotion.
Do not second-guess or rewrite these decisions mid-build without an explicit architectural review.

---

## Overview

GridMotion is a browser-based grid animation tool with three core systems:

1. **Visual Editor** — grid construction, cell selection, mark rendering
2. **Computation Engine** — field values, motion delays, formulas, masks
3. **Export Pipeline** — static SVG/PNG, animated MP4/GIF, developer exports

---

## Stack Decisions

| Concern | Choice | Reason |
|---|---|---|
| Framework | React 18 + Vite | Best ecosystem for complex UI tooling. Vite gives fast dev builds and lean production bundles. |
| State | Zustand | Lightweight, works outside React (critical for rAF loop), no boilerplate. |
| Standard renderer | Canvas 2D | Simple API, sufficient for grids up to ~10k cells, easy to reuse for export. |
| Performance renderer | PixiJS | WebGL-backed, handles 40k+ cells smoothly, reasonable API surface. Must be lazy loaded. |
| Language | TypeScript strict | Strict mode catches field/mark math errors early. |
| Styling | Tailwind CSS | Utility-first, no runtime cost, consistent design tokens. |

---

## Rendering Architecture

### Two-renderer model

```
cellCount <= 10,000  →  Standard Renderer (Canvas 2D)
cellCount >  10,000  →  Performance Renderer (PixiJS, lazy loaded)
```

- The threshold constant is `PERFORMANCE_THRESHOLD = 10000`
- Switching renderers must preserve all current state
- The UI always shows which renderer is active
- PixiJS is **never** in the main bundle — dynamic import only

### Mark rendering

All mark draw logic lives in `src/core/marks.ts` as pure functions:

```ts
drawMark(ctx, type, x, y, size, rotation, opacity, markOptions)
```

The same functions are called by:
- The Canvas 2D standard renderer (screen)
- The PixiJS performance renderer (screen)
- The offscreen export renderer (export)

Never duplicate mark logic. Never write separate mark functions for export.

---

## State Architecture

### What lives where

| Data | Location | Reason |
|---|---|---|
| Editor settings (grid, marks, field, motion, color) | Zustand store | Source of truth, serialisable for presets |
| Grid cell array (40k cells at max) | Zustand ref or external store | Never React state — too large |
| Animation values (phase, progress, frame) | React refs, updated in rAF | Never React state — must not trigger re-renders |
| Mask state | Zustand store | Serialisable, part of preset |
| Export encoder | Dynamic import, local scope | Never bundled, never global |

### Store slices

```
store/
  slices/
    grid.ts       # rows, cols, cellSize, PERFORMANCE_THRESHOLD
    marks.ts      # type, rotation, opacity, dash options
    field.ts      # field type, origin, modifiers
    motion.ts     # animation type, duration, delay, easing, amplitude
    color.ts      # primary, background, mapping mode, gradient
    mask.ts       # per-cell active state, coverage map
    template.ts   # active template
    preset.ts     # saved presets, import/export
```

---

## Animation System

- A single `requestAnimationFrame` loop drives all animation
- The loop reads from Zustand store (not React state)
- The loop writes directly to DOM elements via refs or Canvas draw calls
- **The rAF loop never triggers a React re-render**
- Only `transform` and `opacity` are animated — no layout properties

### Delay propagation

```
delay = fieldValue * delayStep
```

Field values are normalised 0..1. The delay step is a user-controlled scalar. This drives all ripple, sweep, and wave effects.

---

## Export Architecture

### Static export (SVG, PNG)

- Reuses `src/core/marks.ts` draw functions directly
- SVG: outputs primitives (circle, rect, polygon) with transforms applied
- PNG: renders to an offscreen canvas at target resolution, then encodes

### Animated export (MP4, GIF)

- Strictly opt-in — never runs during editing
- Renders frames offscreen at target resolution
- Encoder (ffmpeg.wasm or equivalent) is a **dynamic import inside the export function**
- Encoder is never in the main app bundle
- Export does not touch the main canvas

### Developer exports

- React component export: lightweight, uses the same grid config
- CSS loader export: minimal HTML + CSS, standard grid sizes only

---

## Performance Guardrails

- No `.forEach` inside rAF for grids > 10k cells — use typed arrays and indexed loops
- No object allocation inside the rAF loop (`{}`, `[]`, `new` are banned in the hot path)
- Canvas clear: always `clearRect` — never reassign `canvas.width`
- PixiJS: pool `PIXI.Graphics` objects — never create new Graphics per frame
- Effects (glow, blur): CSS `filter` only — never canvas shadows in rAF
- Warn in UI when approaching performance limits

---

## Directory Structure

```
src/
  core/           # Pure logic — no React, no DOM
    grid.ts       # Grid model, cell generation
    field.ts      # Field engine (distance, directional, radial)
    motion.ts     # Animation delay computation
    marks.ts      # Mark draw functions (pure, reused by all renderers)
    mask.ts       # Mask state and coverage maps
    formula.ts    # Sandboxed formula evaluator
  renderers/
    standard/     # Canvas 2D renderer
    performance/  # PixiJS renderer (lazy loaded)
    export/       # Offscreen export renderer (lazy loaded)
  store/
    index.ts      # Zustand store root
    slices/       # One file per domain slice
  components/
    canvas/       # Canvas panel and interaction layer
    controls/     # Right panel controls
    export/       # Export section (bottom of right panel)
  hooks/
  utils/
```

---

## Decisions That Are Final

These are not up for debate during implementation. Open an explicit architectural review to change them.

- PixiJS is always lazy loaded — never eagerly bundled
- The animated export encoder is always a dynamic import
- Mark draw functions are always pure and shared across all renderers
- The rAF loop never triggers React re-renders
- Cell array never lives in React state
- Export UI lives in the control panel — it is not a modal

---

## Phase 19–25 Expansion: Advanced Geometry + Editing System

### Mark Geometry Families

The mark system expands into four families. All draw logic remains
in `src/core/marks.ts` as pure functions — no exceptions.

```
Point Marks:     dot, ellipse, pixel
Line Marks:      dash, long-dash, bar, tapered-bar
Polygon Marks:   triangle, diamond, hexagon
Composite Marks: corner-pair, cross, network-node, stem-mark
```

The old `size` property becomes `base_scale`. Geometry dimensions
are applied on top:

```ts
final_width  = width  * base_scale
final_height = height * base_scale
```

drawMark signature expands to:

```ts
drawMark(ctx, type, x, y, geometry, rotation, opacity, options)
```

Where `geometry` contains: width, height, length, thickness,
aspect_ratio, head_size, tail_size — only relevant fields per type.

### Marks Larger Than One Cell

Marks can extend beyond their base cell. They are anchored to
their cell centre but can render across neighbouring cells.
Hit detection and selection still uses the base cell.

### Repeat System

Lives in `src/core/repeat.ts` as pure functions.

```ts
computeRepeat(cell, repeatConfig): RepeatInstance[]
```

Each RepeatInstance has: x, y, rotation, scale, opacity, color offset.
Repeat modes: none, row, column, radial, ring, diagonal.

### Transform System

Lives in `src/core/transform.ts` as pure functions.

Each repeated mark transforms relative to its position.
Transform properties map to: x, y, distance, angle, noise, constant.

### Frame System

One frame only. Lives in `src/store/slices/frame.ts`.
Defines the export area. Everything outside the frame is clipped
on export. The main canvas shows the frame as a visible boundary.

### Lasso Tool

Freeform cell selection. Lasso path is computed in screen space,
converted to grid space for cell hit detection.
Lives in `src/components/canvas/lasso.ts`.

### Cell Networking

Each cell stores optional connections: north, south, east, west,
diagonals optional. Connections live in `src/store/slices/network.ts`.
Rendering reads connections and draws lines between connected cells.
Connection rendering is part of the standard and performance renderers.

### Text System

Lives in `src/core/text.ts`.
Mode A: rasterise text to a coverage map, activate cells.
Mode B: render text directly to canvas as an overlay layer.
Text overlay is drawn after marks in the rAF loop.

### Grid Size Expansion

PERFORMANCE_THRESHOLD remains at 10,000.
Hard cap is 500×500 (250,000 cells). Rows/cols inputs clamp to [2, 500].
Warning thresholds in GridControls:
- 8,000 cells: "switching to Performance renderer soon"
- 10,000 cells: "Performance renderer active"
- 62,500 cells (250×250): "Very large grid — Performance renderer required"
- 160,000 cells (400×400): "Extremely large grid — export may be slow"

Hit detection: `getCellAt` is O(1) via `Math.floor((px - offset) / stride)`.
Drag selection: `getCellsInRect` is O(result) via direct row/col range computation.
No spatial partitioning is needed for either operation.

Lasso selection: bounding-box pre-filter, then ray-cast only on candidates.

Viewport culling (Phase 25): `renderStandard` accepts `cullBounds?` (minRow/maxRow/minCol/maxCol).
CanvasPanel computes visible row/col range from viewport transform before each frame.
Cells outside bounds skip all draw calls. O(total) iteration, O(visible) draw cost.

PixiJS performance optimisations (Phase 25):
- `ParticleContainer` for mark sprites (GPU-batched uniform-texture rendering)
- Static-frame early exit: when paused and state unchanged, skip sprite update loop

### New Store Slices

```
store/
  slices/
    geometry.ts    # mark geometry dimensions per mark type
    repeat.ts      # repeat mode, count, spacing, offset
    transform.ts   # transform mappings per property
    frame.ts       # frame size and position
    network.ts     # per-cell connection state
    text.ts        # text overlay config
```

### New Directory Entries

```
src/
  core/
    repeat.ts      # repeat computation (pure)
    transform.ts   # transform computation (pure)
    text.ts        # text rasterisation and overlay (pure)
    network.ts     # cell connection logic (pure)
  components/
    canvas/
      lasso.ts     # lasso selection tool
      frame.ts     # frame overlay rendering
      network.ts   # connection rendering
```
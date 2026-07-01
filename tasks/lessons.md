# Lessons Learned

This file is updated by Claude after every user correction. It exists to prevent repeated mistakes.
Review this file at the start of every session before writing any code.

---

## How to Use This File

- After any correction from the user, add a new entry below
- Be specific: what went wrong, what the correct pattern is
- Group by category for easy scanning
- Never delete entries — they are a permanent record

---

## Animation

_No entries yet._

## State Management

_No entries yet._

## Rendering

### Cell gap = inter-cell space (stride), not intra-cell reduction
**What happened:** Gap was implemented as `sw = cellSize - colGap - 2` (reducing mark size) while cell position stayed `col * cellSize` (no gap between cells). This made all marks shift diagonally as gap increased, and never created visible space between cells.

**Correct pattern:**
- Gap creates **space between cells**: stride = `cellSize + colGap` (horizontal), `cellSize + rowGap` (vertical)
- Cell position: `offsetX + col * (cellSize + colGap)`, `offsetY + row * (cellSize + rowGap)`
- Mark size: `cellSize - inset * 2` — unchanged regardless of gap
- Total grid width = `cols * cellSize + (cols-1) * colGap` — used for centering offsets

**Downstream effects of gap fix (all must be updated together):**
1. Renderer (CanvasRenderer, PixiRenderer) — stride formula for `cx`, `cy`
2. Hit detection (`getCellAt`, `getCellsInRect`) — divide by stride, not cellSize
3. Grid centering offsets (CanvasPanel) — include gap in total grid width; must recompute when gap changes (subscribe to gap in a separate useEffect)
4. Export renderers — scale gap proportionally: `fitScale = widthPx / sourceTotalW` where `sourceTotalW = cols*cellSize + (cols-1)*colGap`
5. handleFit — use gap-inclusive gridW/gridH
6. Attractor overlay — use gap-inclusive gridW for normalizing attractor position
7. Origin-set / attractor-move normalization — divide by total grid size (with gap)

## Export Pipeline

### Thumbnail capture reuses export renderer pipeline
`captureThumbnail()` in PresetLibrary builds an `ExportConfig` from current store state and calls `renderToCanvas(cfg, 200, 200, 1)` directly — no separate canvas setup required. The export renderer is already a pure function designed for exactly this kind of programmatic use.

### ffmpeg.wasm must always be loaded from CDN, never bundled
`toBlobURL` fetches `ffmpeg-core.js` and `.wasm` from unpkg at runtime. This avoids bundling ~30MB into the app. Confirmed absent from main bundle: only the tiny `encoder-*.js` wrapper chunk is present; actual ffmpeg bytes are fetched on first MP4 export.

## TypeScript

### `noUncheckedIndexedAccess` in vite build vs tsc --noEmit
Running `npm run build` (via `tsc -b`) uses a stricter tsconfig than `tsc --noEmit` (which uses tsconfig.json directly). Pre-existing files (field.ts, motion.ts, CanvasRenderer.ts) have `noUncheckedIndexedAccess` violations that show only in the build path. **Rule:** use `tsc --noEmit` as the primary type-check gate; vite build errors in pre-existing files are not blockers for new code changes.

## Architecture Decisions

### Keep share.ts as a pure utility (no store imports)
First attempt put `applySharePayload` inside `share.ts`, using dynamic `require()` to import the store. This is wrong for two reasons: (1) ESM doesn't support `require()`; (2) importing the store from a core utility creates a circular dependency. **Rule:** core utility modules (`src/core/`) must never import from `src/store/`. State application logic always belongs at the callsite (e.g., `main.tsx`).

### viewportResetCount integer pattern for triggering side effects
When a store action needs to trigger a side effect in a component (e.g., "fit viewport after template load"), add an integer counter to the slice and increment it in the action. Components subscribe and compare `prevCount !== newCount`. This avoids storing action identity, timestamp, or boolean flags that need manual reset.

## General

### Always account for trackpad/touchpad gestures alongside mouse input
**Rule:** Trackpad users expect pinch-to-zoom and two-finger scroll to pan. Never build zoom/pan for mouse wheel only. Whenever implementing zoom or pan, handle both:
- `ctrlKey` + wheel = pinch-to-zoom (browsers report trackpad pinch as `WheelEvent` with `ctrlKey: true`)
- wheel without `ctrlKey` = two-finger scroll → pan
- Mouse wheel (no trackpad) = zoom (same handler, `ctrlKey` may or may not be set depending on OS)

### Never run `create-vite` directly in the repo root
**What happened:** `npx create-vite@latest . --overwrite` deleted CLAUDE.md, SECURITY.md, ARCHITECTURE.md, TESTING.md, CHANGELOG.md, tasks/todo.md, and tasks/lessons.md — wiping everything not in the Vite template.
**Rule:** Always scaffold into a temp folder first: `npm create vite@latest /tmp/gm-scaffold -- --template react-ts`, then manually copy only the generated files (src/, package.json, index.html, vite.config.ts, tsconfig*.json, eslint.config.js) into the repo root. Never use `--overwrite` in a directory that contains files you care about. Never run create-vite directly in the project root.

### `tsc --noEmit` with project references uses stale build cache
**What happened:** Running `npx tsc --noEmit` (uses root `tsconfig.json` with `"files": []` + project references) returned exit 0 even though `ExportPanel.tsx` and `PresetLibrary.tsx` were missing the new `markGeometryConfig` required field. The build cache (`tsBuildInfoFile`) hid the errors.
**Rule:** Always use `npx tsc -p tsconfig.app.json --noEmit` for a definitive clean check in this project. The root `tsc --noEmit` is cached and unreliable.

### `noUncheckedIndexedAccess` and complete Records
When accessing a `Record<Enum, Value>` with a key that is a member of the enum, TypeScript under `noUncheckedIndexedAccess` still returns `Value | undefined`. Fix with non-null assertion (`!`) when the Record is provably complete (e.g., `geometryDefaults` initialises every `MarkType`). Do not use `??` fallback on records that are always complete — it adds unnecessary noise.

### Stray files from misplaced writes
**What happened:** `tasks/todo.md` and `tasks/lessons.md` ended up duplicated in the repo root after the scaffold destroyed the `tasks/` directory and it was recreated without the correct path.
**Rule:** After recreating `tasks/`, always verify the files land in `tasks/` and not in the root. Check with `ls` before and after.

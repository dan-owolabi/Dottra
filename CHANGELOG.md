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
- [ ] Phase 2 — Mark rendering v1
- [ ] Phase 3 — Mark size system
- [ ] Phase 4 — Field engine v1
- [ ] Phase 5 — Motion engine v1
- [ ] Phase 6 — Zoom, pan, fit
- [ ] Phase 7 — Templates
- [ ] Phase 8 — Preset system
- [ ] Phase 9 — Color and effects
- [ ] Phase 10 — Flow fields and attractors
- [ ] Phase 11 — Masks from text and logo
- [ ] Phase 12 — Performance renderer (PixiJS)
- [ ] Phase 13 — Export v1 (static)
- [ ] Phase 14 — Export v2 (developer)
- [ ] Phase 15 — Animated export
- [ ] Phase 16 — Formula mode
- [ ] Phase 17 — Sharing
- [ ] Phase 18 — Final polish and QA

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

# GridMotion — Task Tracker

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

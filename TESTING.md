# GridMotion — Testing

This document defines what to test, how to test it, and the minimum bar before any phase is considered done.

---

## Testing Stack

- **Unit tests**: Vitest (fast, native Vite integration)
- **Component tests**: React Testing Library
- **E2E**: Playwright (for export pipeline and critical user flows)
- **Visual regression**: Optional — screenshot comparison for renderer output

---

## Core Principle

Every acceptance check in the PRD maps to at least one test or a documented manual check.
Never mark a phase complete without running its checks.

---

## What Must Have Unit Tests

### `src/core/grid.ts`
- [ ] Grid generator produces correct cell count for given rows/cols
- [ ] Cell `id`, `row`, `col`, `x`, `y`, `nx`, `ny` values are correct
- [ ] `cellCount = rows * cols` is accurate
- [ ] Grid bounds and center coordinate are correct
- [ ] Default mask state is all inactive

### `src/core/field.ts`
- [ ] All field types return normalised values (0..1) for any grid size
- [ ] Manhattan, Euclidean, Chebyshev distances produce distinct value distributions
- [ ] Directional fields (row, column, diagonal) sweep in the correct direction
- [ ] Radial fields produce correct distance and angle values
- [ ] Invert modifier correctly flips values
- [ ] Clamp min/max modifier constrains output range
- [ ] Quantize modifier produces correct step count

### `src/core/motion.ts`
- [ ] `delay = fieldValue * delayStep` formula is correct
- [ ] Delay values are non-negative
- [ ] Delay propagation produces expected ripple ordering across cells

### `src/core/marks.ts`
- [ ] Each mark type renders without throwing
- [ ] Mark is centred in its cell bounding box
- [ ] Rotation applies correctly (0°, 90°, 180°, 270°)
- [ ] Opacity clamps to 0..1

### Size mapping (Phase 3)
- [ ] Fixed size returns constant value
- [ ] Field-mapped size: min/max bounds are respected
- [ ] Field-mapped size: linear, ease, and power curves produce distinct outputs
- [ ] Coverage-mapped size: edges shrink correctly when coverage < 1
- [ ] Coverage threshold clips correctly

### `src/core/formula.ts`
- [ ] Valid formulas evaluate correctly for variables: `x`, `y`, `nx`, `ny`, `d`, `a`, `t`, `i`
- [ ] Invalid formula syntax does not crash the app
- [ ] Formulas cannot access `window`, `document`, or any global object
- [ ] Sample preset formulas all evaluate without error

---

## What Must Have Integration Tests

### Renderer switching
- [ ] Switching from Standard to Performance renderer preserves all cell state
- [ ] Switching back preserves state
- [ ] UI indicator updates correctly

### Preset round-trip
- [ ] Full project state serialises to JSON without data loss
- [ ] Deserialised state matches original exactly
- [ ] Export preset JSON → import preset JSON produces identical output

### Export pipeline
- [ ] SVG export produces valid SVG with correct primitives
- [ ] PNG export renders at correct resolution (1×, 2×, 4×)
- [ ] Animated export encoder is not present in the main bundle (check bundle output)
- [ ] Animated export produces a valid file at 1500px+ resolution

---

## Manual Acceptance Checks by Phase

Run these manually at the end of each phase. Document pass/fail in `tasks/todo.md`.

### Phase 0
- [ ] App loads without console errors
- [ ] 2-panel layout renders correctly
- [ ] Renderer indicator shows "Standard"
- [ ] TypeScript compiles clean (`tsc --noEmit`)

### Phase 1
- [ ] Click toggles a cell active/inactive
- [ ] Drag selection highlights correct cells
- [ ] Activate, Deactivate, Invert, Select All, Clear All all work
- [ ] Shift-drag adds to selection, Alt-drag subtracts

### Phase 2
- [ ] Switching mark type changes visuals immediately
- [ ] Dash length and thickness controls work
- [ ] Global rotation and opacity work

### Phase 3
- [ ] Fixed size applies uniformly
- [ ] Field-mapped size creates visible gradient across cells
- [ ] Coverage-mapped size visibly shrinks edge cells

### Phase 4
- [ ] Changing field type changes the distribution of values
- [ ] Values are stable and normalised across different grid sizes
- [ ] Custom origin point can be set by clicking the grid

### Phase 5
- [ ] Animations run without jank (target 60fps on a mid-range laptop)
- [ ] Delay propagation produces clear ripple/sweep effects
- [ ] Play/pause works
- [ ] No layout properties are animated (verify with DevTools Performance panel)

### Phase 12 (Performance Renderer)
- [ ] 200×200 grid (40k cells) runs smoothly
- [ ] Tiny marks (< 2px) render without disappearing
- [ ] PixiJS is absent from main bundle (verify with `vite build --report`)

### Phase 13 (Static Export)
- [ ] SVG stays crisp when opened at 4000px+ in a browser
- [ ] PNG is sharp at 1500px, 3000px, 6000px

### Phase 15 (Animated Export)
- [ ] Main editor remains responsive while export is encoding
- [ ] MP4 and GIF files open and play correctly
- [ ] Encoder chunk is absent from main bundle

---

## Performance Benchmarks

Test these with browser DevTools Performance panel and a mid-range laptop (no GPU acceleration assumptions).

| Scenario | Target |
|---|---|
| 20×20 grid, standard renderer, animated | 60fps |
| 80×80 grid, standard renderer, animated | 60fps |
| 100×100 grid, renderer switch point | Smooth switch, no freeze |
| 200×200 grid, PixiJS renderer, animated | 60fps |
| Static PNG export at 4× scale | < 5 seconds |
| Animated export 5s at 30fps, 1500px | Completes without crash |

---

## What Not to Test

- Internal Zustand store shape (test behaviour, not implementation)
- React component internals (test what the user sees)
- PixiJS internal rendering (trust the library)

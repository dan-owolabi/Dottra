# GridMotion — Claude Code Instructions

Read CONTEXT.md alongside this file at the start of every session.

Read this file completely before touching any code. These rules are non-negotiable and apply to every session.

---

## Stack

- **Framework**: React 18 + Vite
- **State**: Zustand (one store, sliced by domain)
- **Standard Renderer**: Canvas 2D (HTML canvas, direct draw calls)
- **Performance Renderer**: PixiJS (WebGL, loaded lazily when cell count exceeds threshold)
- **Language**: TypeScript strict mode throughout
- **Styling**: Tailwind CSS utility classes only, no CSS-in-JS

---

## Project Structure

```
src/
  core/           # Pure logic — no React, no DOM
    grid.ts       # Grid model, cell generation
    field.ts      # Field engine (distance, directional, radial)
    motion.ts     # Animation delay computation
    marks.ts      # Mark draw functions (pure, reusable for export)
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

## Animation Rules — NO EXCEPTIONS

**ONLY these CSS/transform properties may be animated:**
- `transform` (translate, scale, rotate)
- `opacity`

**NEVER animate these properties:**
- `width`, `height`
- `left`, `top`, `right`, `bottom`
- `margin`, `padding`
- `font-size`, `border-width`
- Any property that triggers layout or paint

**For size changes**: use `transform: scale()`
**For position changes**: use `transform: translate()`
**For visibility**: use `opacity`

The animation loop must run inside a single `requestAnimationFrame` callback. It must read from Zustand store state (not React state) and write directly to DOM elements via refs or Canvas draw calls. Never trigger a React re-render from the animation loop.

---

## State Rules

- Grid cell array must NEVER live in React state. Store it in a ref or Zustand with `subscribeWithSelector`. At 200×200 that is 40,000 cells.
- Animation values (current frame, phase, progress) are never React state. They live in refs, updated inside rAF.
- Zustand store is the source of truth for all editor settings (grid config, mark config, field config, motion config, color config, mask, templates, presets).
- Components read from the store with fine-grained selectors to avoid unnecessary re-renders.

---

## Renderer Architecture

```
if (cellCount > PERFORMANCE_THRESHOLD) {
  // switch to PixiJS renderer
} else {
  // use Canvas 2D renderer
}
```

- `PERFORMANCE_THRESHOLD` defaults to 10,000 cells (100×100).
- Renderer switch must not lose the current state.
- UI must show a small "Renderer: Standard" or "Renderer: Performance" indicator.
- PixiJS must be dynamically imported — never in the main bundle.

---

## Mark Rendering Rule

Mark draw functions must be **pure functions** defined in `src/core/marks.ts`:

```ts
drawMark(ctx, type, x, y, size, rotation, opacity, markOptions)
```

These same functions are reused by the Canvas renderer AND the export renderer. Do not write separate mark logic for export.

---

## Export Rules — CRITICAL

- The animated export encoder (ffmpeg.wasm or equivalent) must be a **dynamic import inside the export function**. It must never be bundled with the main app.
- Export section lives inside the right control panel, at the bottom. It is not a modal.
- Static export (SVG, PNG) uses the same mark draw functions from `src/core/marks.ts`.
- Animated export renders offscreen at target resolution. The main canvas is not involved.
- Never start encoding automatically. Export is always user-initiated.

---

## Performance Guardrails

- No `.forEach` inside rAF for grids > 10k cells — use typed arrays and indexed loops.
- No object allocation inside the rAF loop (no `{}`, no `[]`, no `new`).
- Canvas clear: use `clearRect`, never set `canvas.width`.
- PixiJS: use `PIXI.Graphics` pooling or sprite sheets, not new Graphics per frame.
- Effects (glow, blur): CSS `filter` only, never canvas shadow in the rAF loop.
- Warn in the UI when grid size approaches performance limits.

---

## Phase Discipline

Before starting each phase, state which phase you are implementing. Do not implement features from future phases speculatively. Do not refactor previous phases unless explicitly asked.

After completing each phase, verify the acceptance checks listed in the PRD before declaring done.

---

## What Not to Build

- No freehand brush tools (PRD explicitly excludes this)
- No per-cell React components (performance killer)
- No heavy animation libraries (GSAP, Framer Motion, etc.) — rAF only
- No localStorage for cell state — serialize through the preset system only
- No CSS-in-JS (styled-components, emotion, etc.)
- Do not eagerly import PixiJS, ffmpeg.wasm, or any export encoder

---

## Acceptance Check Protocol

Each phase has acceptance checks. Run through all of them before moving to the next phase. If an acceptance check fails, fix it before proceeding. Do not carry forward known failures.

---

## Workflow Orchestration

### 1. Plan Node Default
- Enter plan mode for ANY non-trivial task (3+ steps or architectural decisions)
- If something goes sideways, STOP and re-plan immediately — don't keep pushing
- Use plan mode for verification steps, not just building
- Write detailed specs upfront to reduce ambiguity

### 2. Subagent Strategy
- Use subagents liberally to keep main context window clean
- Offload research, exploration, and parallel analysis to subagents
- For complex problems, throw more compute at it via subagents
- One task per subagent for focused execution

### 3. Self-Improvement Loop
- After ANY correction from the user: update `tasks/lessons.md` with the pattern
- Write rules for yourself that prevent the same mistake
- Ruthlessly iterate on these lessons until mistake rate drops
- Review lessons at session start for relevant project

### 4. Verification Before Done
- Never mark a task complete without proving it works
- Diff behavior between main and your changes when relevant
- Ask yourself: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness

### 5. Demand Elegance (Balanced)
- For non-trivial changes: pause and ask "is there a more elegant way?"
- If a fix feels hacky: "Knowing everything I know now, implement the elegant solution"
- Skip this for simple, obvious fixes — don't over-engineer
- Challenge your own work before presenting it

### 6. Autonomous Bug Fixing
- When given a bug report: just fix it. Don't ask for hand-holding
- Point at logs, errors, failing tests — then resolve them
- Zero context switching required from the user
- Go fix failing CI tests without being told how

---

## Task Management

1. **Plan First**: Write plan to `tasks/todo.md` with checkable items
2. **Verify Plan**: Check in before starting implementation
3. **Track Progress**: Mark items complete as you go
4. **Explain Changes**: High-level summary at each step
5. **Document Results**: Add review section to `tasks/todo.md`
6. **Capture Lessons**: Update `tasks/lessons.md` after corrections

---

## Core Principles

- **Simplicity First**: Make every change as simple as possible. Impact minimal code.
- **No Laziness**: Find root causes. No temporary fixes. Senior developer standards.
- **Minimal Impact**: Changes should only touch what's necessary. Avoid introducing bugs.

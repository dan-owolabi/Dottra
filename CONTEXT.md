# GridMotion — Product Context

Read this file at the start of every session alongside CLAUDE.md.
This is the definitive reference for what GridMotion is, who it's for,
and what makes it different. Use this to make decisions that aren't
explicitly covered by CLAUDE.md.

---

## What Is GridMotion

GridMotion is a browser-based creative tool for designing and exporting
animated grid patterns. Users construct shapes on a grid using cells,
apply marks (dots, dashes, triangles, etc.) to those cells, then drive
those marks with mathematical fields and motion engines to produce
animated geometric patterns.

The output is either a visual animation running in the browser, or an
exported asset — SVG, PNG, MP4, GIF, or developer-ready code.

Think of it as: **a visual creative coding environment where you never
write code, but get results that look like you did.**

---

## Who It's For

**Primary users: designers and creative developers.**

These are people who:
- Know what they want visually but don't want to write p5.js or Three.js
- Build marketing sites, portfolio pieces, and product landing pages
- Want to produce hero backgrounds, loader animations, and social assets
- Care about export quality — they need production-ready files
- Appreciate tools like Haiku, Rive, and Lottie but want something
  focused purely on geometric grid animation

**Secondary users: frontend developers** who want to drop an animated
grid component directly into a React project via the developer export.

---

## Core Use Cases

1. **Loader animations** — a 20×20 grid with a radial pulse, exported
   as a CSS loader or React component. Dropped into a product with
   zero extra code.

2. **Hero section backgrounds** — a 100×100 flow field dash pattern,
   exported as an MP4 or looping GIF. Used as a background video on
   a landing page.

3. **Social media assets** — a logo shape constructed from cells,
   animated with a sweep effect, exported as a high-res PNG or GIF.

4. **Generative art** — a large grid driven by noise fields and
   attractors, exported as a high-res SVG or PNG for print or digital.

---

## What Makes It Different

Most tools in this space are either:
- **Too code-heavy** (p5.js, Three.js, Canvas APIs) — require programming
- **Too rigid** (CSS loaders, Lottie) — limited to predefined patterns
- **Too general** (After Effects, Haiku) — not focused on grid systems

GridMotion sits in the gap: **visual, parametric, and grid-native.**

The grid is not a constraint — it is the creative system. Every visual
decision (mark type, field, motion, color) is a parameter that the user
adjusts in real time. The result always looks intentional and designed,
not accidental.

---

## The Three Systems — Always Keep These in Mind

Every feature in GridMotion feeds into one of three systems.
When making implementation decisions, identify which system you are
working in and ensure it stays clean and decoupled from the others.

### 1. The Editor
The visual workspace. Grid construction, cell selection, mark rendering,
zoom/pan, templates, presets. This is what the user interacts with
in real time. It must be fast and responsive at all times.

**Performance is non-negotiable here.** A laggy editor destroys
the creative flow. If something makes the editor feel slow, it is
a bug — treat it as one.

### 2. The Computation Engine
The mathematical brain. Field values, motion delays, size mapping,
color mapping, flow fields, attractors, formula mode. These are
pure functions that take grid state and output per-cell values.

**Correctness and reusability matter here.** These functions are
reused by the editor renderer, the performance renderer, and the
export pipeline. They must be pure and side-effect free.

### 3. The Export Pipeline
The output system. Static SVG/PNG, animated MP4/GIF, React component,
CSS loader. This system must be completely isolated from the editor.

**Isolation is non-negotiable here.** Export encoders are never
bundled with the editor. Export never touches the main canvas.
Export is always opt-in and user-initiated.

---

## The User's Mental Model

The user thinks in this order:

1. **Shape** — what cells are active? (mask construction)
2. **Mark** — what does each active cell show? (dot, dash, triangle...)
3. **Size** — how big is each mark? (fixed, field-mapped, coverage-mapped)
4. **Motion** — how does it animate? (pulse, ripple, sweep, wave...)
5. **Color** — what colors are used? (solid, gradient, field-mapped)
6. **Export** — what format do I need?

Every UI decision should respect this order. Controls higher in the
list feel more fundamental. Controls lower in the list feel like
finishing touches. The layout of the right panel should reflect this
top-to-bottom hierarchy.

---

## Visual Aesthetic

GridMotion outputs should feel:
- **Precise** — geometric, intentional, mathematically driven
- **Minimal** — no gradients on the UI itself, no drop shadows,
  no rounded corners on the canvas
- **Technical** — like a tool a creative engineer would use

The UI itself (panels, controls, labels) should be dark, minimal,
and get out of the way of the canvas. The canvas is the product.
The controls are the instrument panel.

Reference aesthetic: Linear, Vercel dashboard, Raycast.
Not: Canva, Adobe Express, Figma plugins.

---

## Key Constraints — Never Violate These

These are product decisions, not just technical ones.

- **No freehand drawing.** GridMotion is parametric. Users construct
  shapes through selection, not painting. There is no brush tool.

- **No per-cell animation logic.** Animation is driven by field values
  and delay propagation — not by individual cell timers or event handlers.

- **Export is isolated.** The editor never slows down because of export.
  Export encoders are loaded only when the user clicks export.

- **The grid is always the unit.** There are no free-floating elements,
  no bezier curves, no arbitrary shapes. Everything exists on the grid.

---

## Milestones at a Glance

| Milestone | What ships | Phases |
|---|---|---|
| M1 | Working editor: grid + marks + animation | 0–5 |
| M2 | Full field system + templates + navigation | 6–7 |
| M3 | Presets + flow fields + text/logo masks | 8–11 |
| M4 | Static and developer exports | 12–14 |
| M5 | Animated export + formula mode + sharing | 15–17 |

At M1 the tool is usable for the first time.
At M3 it becomes shareable and feels complete.
At M5 it is production-ready.

---

## Decisions Already Made — Do Not Revisit

- Stack: React 18 + Vite + TypeScript strict + Zustand + Tailwind
- Standard renderer: Canvas 2D
- Performance renderer: PixiJS (lazy loaded, > 10k cells)
- Animation: rAF loop only, transform + opacity only
- Export encoder: dynamic import, never bundled
- Mark functions: pure, shared across all renderers
- Export UI: inside the right panel, not a modal

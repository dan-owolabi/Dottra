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

### v2 UI comes from the user's Figma designs — find the design before proposing one
**What happened:** Asked why /v2 used the v1 canvas, I proposed splitting CanvasPanel and designing new v2 overlays myself. The user had already designed the v2 canvas; it just wasn't in the repo.
**Rule:** For any v2 screen or component, ask for (or locate) the Figma design first. Don't propose or build v2 visuals from scratch, and don't assume "not in the repo" means "not designed".

### Ask what a design element means before implementing it
**What happened:** The v2 Figma frame showed a grid of small grey dots. I read them as active marks, made every cell active, and coloured the marks grey. They were empty-cell placeholders: v2 replaces v1's square outlines with tiny dots, and clicking a cell turns it into the chosen mark.
**Rule:** When a design shows editor states (placeholders, empty cells, hover), map each element to the existing behaviour it replaces before changing state or defaults. Change how a state looks; don't change the state itself to fit a mockup.

### New v2 UI must reuse existing patterns, and only what was asked for
**What happened:** Asked to add Mask to v2, I built a full section (text/image masks, source/mode segments, an Apply button) with styles that didn't match the sidebar. The user only wanted All / Clear / Invert, inside the Grid section.
**Rule:** Before adding a v2 control, find the nearest existing pattern (here, the Gap slider plus mode row) and copy its structure and styling. Port only the controls the user names. Confirm before porting a whole v1 panel.

### "Create a design system" means reuse it — never build look-alikes
**What happened:** After extracting the v2 design system, I still invented new components for the templates column (chips, a search field, cards) and the canvas toolbar (a native range slider, toolbar buttons) instead of using the sidebar's own. The user said the result was inconsistent and too wordy, and pointed out that the design system existed for exactly this reason.
**Rule:**
- Build new v2 UI only by composing existing components: SidebarSection, Field rows, SliderInput, IconButton, ListDropdown, SegmentedControl.
- Make a new column mirror Sidebar.tsx exactly: same width, header padding and section structure.
- No explanatory UI copy; labels only.
- Don't keep controls the user didn't ask for (e.g. the duplicate Grid → Canvas row).

### Fixing visibility doesn't mean replacing working controls
**What happened:** To make motion easier to see, I proposed four changes, including turning the Motion Type dropdown into accent tiles. The user kept the other three but asked for the dropdown back.
**Rule:** When the problem is that something is hard to find, fix where it sits and its default state (placement, toolbar entry, playing by default). Keep the existing control type unless the user asks to change it. Offer a control swap as its own separate option, not bundled into the fix.

### "Make it prominent" isn't a reason to break the design system
**What happened:** Asked to make the Motion Play button prominent, I turned it into the black primary button. In the sidebar it looked out of place, and the user said it broke the design system. What they wanted was a placement change: Play first, then Type.
**Rule:** In the v2 sidebar, make something prominent through order and position, never by switching a control to a heavier fill or colour that no neighbouring row uses. When "prominent" is ambiguous, suggest moving it first.

### Git operations can break the running dev server's CSS
**What happened:** To merge `v2-redesign` into master I ran `git switch master` and then a fast-forward merge. The switch briefly reset the working tree to the old master, which had no `src/v2` and no `tokens.css`. Vite and Tailwind rebuilt `index.css` while those files were missing and never rebuilt after they returned. The app rendered almost unstyled until the CSS was rebuilt, and the user saw it broken.
**Rule:**
- With a dev server running, move a branch pointer without touching the working tree: `git fetch . v2-redesign:master`, or `git branch -f master <branch>` and then a switch that changes no files.
- After any git operation that rewrites files, check `/` and `/v2` in the browser before reporting done. If styles look wrong, touch `src/index.css` to force a Tailwind rebuild.

### An icon audit means fixing what the audit flags, not redoing the set
**What happened:** The user asked for an icon audit (duplicates, icons I'd added) and to "replace with icons from" four sets. I replaced every v2 icon, including the user's own Figma icons that had nothing wrong with them. They asked for a revert: keep their icons and replace only the duplicates, with icons that look like theirs.
**Rule:**
- Change only the icons the audit found a problem with (same drawing under two names, or one icon reused for unrelated controls). Leave every other icon as it is.
- When two controls share an icon, keep the original on the control it was designed for and give the other one a new icon.
- Before picking replacements, find which set the existing icons come from (v2's are MingCute filled) and pick from that set at the same weight.
- Icon set preference (user, 5 Nov 2026): for any new v2 icon, use Solar Bold first and MingCute filled only where Solar has no match. Keep the user's originals where they asked for them (Mode, Curve, Animation).

### QA in the browser pane: check the test before blaming the app
**What happened:** During the 5 Nov 2026 audit, several "control does nothing" results were really mistakes in my test, not the app:
- I hashed the WebGL canvas, which has no 2D context.
- The browser pane was hidden, which throttles rAF, so redraws and opacity checks lagged.
- I typed decimals by appending characters to a number input, which empties it at "7.".

The real bugs, sliders with no `step` and inputs that clamp mid-typing, only showed up once I tested the way a person would: dragging the range and typing one character at a time.
**Rule:**
- Before reporting a control as dead, confirm by setting the store directly and waiting longer. If the store change shows up and the UI change doesn't, the bug is in the wiring.
- Sample the 2D canvas, not the WebGL one. When the pane is hidden, wait at least 500ms per check and don't trust screenshots.
- For every slider, check the range input's `step` against the value range. A 0–1 slider with the default step of 1 can only produce 0 or 1.
- Number inputs must update live only for in-range values, then clamp and snap on commit. Clamping while typing rewrites the box under the cursor.

### A reference app sets the layout; GridMotion's design system sets the look
**What happened:** Rebuilding the account menu from Orelin screenshots, I added new gradient tokens so the avatar would look like Orelin's. The user reminded me to use the GridMotion design system.
**Rule:**
- From a reference (Orelin and others), take only structure and behaviour: what's in the menu, its order, where it opens, dividers between groups.
- Build the visuals entirely from existing GridMotion tokens and components: the `ds-*` colours, type, radii, `PopoverPanel`, `Divider`, the dropdown row style.
- Never add tokens or colours just to match a reference. If no existing token fits, ask before extending the design system.

### A landing page shows the product; pattern backgrounds are not the product
**What happened (8 Nov 2026):** For the dottra.app landing page I built a full-screen throwable pattern hero, then three cards, an export band and a closing band, each over its own live pattern. The user found it "overwhelming with too much pattern" and pointed to orelin.app for structure. Earlier the same day they had also turned down a window full of templates.
**Then (same day):** I swung the other way, to calm editor screenshots with only the shot's canvas moving. The user found it "very boring": "I never said there shouldn't be any pattern." They pointed at mindcloud.co's hero and asked for an animated pattern behind it.
**Rule:**
- Before designing a landing page, open the reference the user names and write down its structure section by section: what each section holds, how many visuals it has, and where the buttons sit. Then follow that structure, and copy its mood as well (mindcloud: a bold gradient sky).
- Patterns are Dottra's brand, so use them, but with one strong moment: a live pattern across the hero's background, kept clear of the text. Not a pattern in every section, and not none.
- Below the hero, each section gets one visual at most, ideally the product (real editor shots, real output).
- When feedback says "too much" or "boring", change the amount, not the whole direction. Ask which part to keep before swinging to the opposite.
- Templates stay off the landing page unless the user asks for them.
- A brand gradient flows within the brand colour. Mix the accent with the page colour (`color-mix(in oklab, accent N%, canvas)`), giving darker orange in dark and paler orange in light, so the sky flows. Black or white at one end reads as two bands.
- Follow the reference's gradient literally (mindcloud: a dark band at the top, the brand colour, then the page). Ask for, or take, the exact proportions the user gives (the dark band was set to 15%), and ease every blend (smoothstep stops). A straight blend meeting a flat colour shows a band.
- The user wants white text on the orange sky even where it's under 4.5:1. Say the number once, then do it their way.
- Text over a gradient needs its contrast checked at every point it covers, in both themes. The accent is mid-luminance, so greys fail on it; use the strong text colour. Simulate the gradient (oklab) against the real element positions before picking stops.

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

### A product demo in the hero plays like a video: fast, in colour, never waiting on the visitor
**What happened (9 Nov 2026):** The user asked for the hero's editor to show its controls being used, like orelin.app's hero video (a Screen Studio recording). I built the real editor with a scripted cursor and a zooming camera, but the first cut was slow (1–2.6s holds, 1s cursor moves, soft springs), it paused whenever the mouse moved over it, it played a monochrome dash pattern, and its scroll tilt barely moved. The user's feedback: "not smooth and a bit slow", "it should sell the product", "on loop, fast, engaging", "add colours to the pattern, not orange", and "the tilt is not it".
**Rule:**
- A hero demo runs at video pace. A pattern change lands every second or so, a finished look holds about 1.5s, cursor moves take 0.25–0.5s, and the camera springs settle in about 0.6s. It loops, and hover never pauses it. Only a press inside hands it over.
- Every step must visibly change the pattern. Pick looks that differ in mark, field and motion together, and keep the zoom wide enough (about 1.45×) that the canvas stays in view while the controls are used.
- Showcase patterns in colour: a palette along the field, not the brand orange and not the default monochrome. Tune it per theme.
- When JS animates an element's scale, set `will-change: transform` only while the scale moves, then drop it so the element redraws sharp.
- `animation-timeline: view()` and `scroll()` use the nearest scroll container, and `overflow: hidden` makes one. Clip with `overflow: clip` instead. Keep the same `perspective()` in both keyframes, so only the angle moves.
- "Like this image" for a tilt means matching its geometry (which edge recedes, how strong the perspective is), not just adding some rotateX.

### No eyebrows
**What happened (9 Nov 2026):** The user asked to remove every eyebrow on the site: the small capitalised labels over headings, and the hero's pill.
**Rule:** Section headings on Dottra's pages stand alone, with no label above them. Small uppercase tags inside cards (the How it works nodes) aren't eyebrows.

### Showcase colour: the user's reference palettes, each ground under its own family's marks
**What happened (15 Nov 2026):** For the hero demo I gave the pattern a four-step palette (blue, violet, pink, cyan) on the editor's grey canvas. The user called it "ugly as fuck" (hard colour bands, magenta beside teal), then asked "why do you like purple and red". They loved Klein blue with white, asked for a mix with coloured backgrounds and gradients, and said visitors shouldn't be able to use the editor from the hero. I answered with three unrelated worlds (Klein blue, forest with sky-mint-yellow, butter yellow with green-teal-navy): "you need to learn colour combinations better". I then narrowed to one Klein-blue system, and the user sent four references (the demoday deck site, Kit's milestone cards, the tutu and Mivi brand boards) with "use these colors, more colors, i need these exact colors". From my first set built on them they asked for orange to be added and turned down the navy, neon yellow and dark green grounds.
**Rule:**
- When the user sends colour references, the palette is theirs: use those colours, many hues, and pair them the way the references do. Don't narrow them to one hue because a skill or an earlier rule says so.
- Each look is one pair from a reference: a tint under its own deeper shade (light blue under sky to navy, lilac under periwinkle to violet, lime under green), or a vivid ground under its tint and white (magenta under lavender to white, orange under peach to white). The gradient on the marks stays in that family or a neighbour (orange to magenta on peach).
- For this demo: no dark grounds, no yellow and no dark green. Orange is in, and opens the loop.
- Don't reach for purple-to-pink on my own. It's the generic tech gradient.
- Reference images pasted in chat are saved as files in the session's images folder, so sample them (convert with `sips`, read the pixels) instead of reading hexes by eye.
- A dot pattern needs its own ground colour. Marks on the editor's grey look like a screenshot, not artwork. The ground is solid; gradients go on the marks.
- Colour along a field is a smooth ramp (about 16 palette steps), never a few hard bands.
- Before showing colours, draw the candidates side by side on the real looks (the export renderer, from the store). Compare shapes there too: wave stripes were rejected whatever the mark.
- Check a motion across its whole cycle before using it in a look, not at one frame. Glow fades the marks to almost nothing mid-cycle; Pulse, Wave, Ripple, Sweep and Spiral stay readable.
- A product demo on the landing page is a video: the editor is `inert`, so it takes no clicks, keys or focus. The page's own buttons lead into the editor.

### A new reference is not a licence to redo work the user already accepted
**What happened (15 Nov 2026):** With the six pastel looks in place (pass 9), the user sent three neon gradient references (the limitless texture, and the Base, Push and All-Out mesh gradients) with "the point of it is to pop out". I replaced every look's colours, grew the marks past 100% and swapped two marks (Dash for Bar, Cross for Dot), with two looks on black. The user: "don't use blue and pink please, for the gradient, and only pick 3 gradients and add it to the existing patterns". I first read that as no blue and no pink anywhere (they meant the one blue-to-pink gradient), then put three gradients over all six looks, still replacing them. The user: "you have spoilt the whole thing, let's go back to before i sent you gradient ideas". Reverted to pass 9.
**Rule:**
- "Add it to the existing patterns" means the existing looks stay as they are and the new thing goes in beside them, or onto one of them as a trial. Never replace a set the user has already accepted in one go.
- When references arrive without words, or with a one-line steer, show the idea on one look (or on a board) and ask before touching the rest. Six looks changed at once leaves nothing to compare against and nothing to keep.
- A colour change is a colour change: leave the marks, sizes, fields and motions alone unless asked.
- "Don't use A and B for the gradient" names one gradient (A to B), not two banned hues. Say which reading was taken.
- Neon multi-hue gradients on black or cyan, with marks swollen until they merge, did not land for this demo. The pass 9 pairs (a tint under its own deeper shade, a vivid ground under its tint and white) are the ones the user chose to keep.
- `editorDemo.ts` and `LiveEditor.tsx` are untracked, so git can't restore them. Before a rewrite of an untracked file, copy it to the scratchpad. This revert was only possible because the old text was in the transcript.
- Editing a file by script: anchor on text that occurs once (check with a count), and re-read the result. A `];` anchor matched inside a type and cut the list in half.

### A gradient the user sends replaces one look, and its darkest end is not its main colour
**What happened (15 Nov 2026):** After the revert, the user asked for "mindblowing patterns" (the six looks became line art and Flow-turned marks), then "use white instead of light creame", then sent a lime to mint to aqua to slate to black gradient to replace the orange opening look. I put small squares (6–94%) on a black ground, so the canvas was mostly black: "the first one, black shouldn't be the main color". The user also sent a screenshot with a peach ground after I had changed it to white (their page still held the old opening design), and asked for "the whole thing to be smoother".
**Rule:**
- When a reference gradient ends in black (or white), that end is where the gradient goes, not the look's colour. Measure it on the board: the bright stops should cover most of the canvas. Here: big tiles (70–92%), the ramp weighted to its light end (`ink, slate, aqua, aqua, mint, citron, citron`), black only along the far edge and in the gaps.
- A dark ground under small marks is a dark picture, whatever the marks' colours. If the ground must be dark, the marks must nearly fill their cells.
- Marks that nearly fill their cells can't take a full motion swing: at Amplitude 0.8 the tiles swell into flat bands (the "swollen until they merge" look already rejected). Give the look its own Amplitude (0.2) and have the cursor set it.
- "White, not cream": the ground under a warm gradient is `#FFFFFF`. Don't tint a ground toward the marks unless asked.
- The opening design is loaded once per page load, so a hot reload keeps the old one while the loop plays the new looks. After changing `load()` or `LOOKS`, reload the dev page before saying it's ready, and tell the user to reload; a screenshot showing a colour that's no longer in the code is a stale page, so say that rather than changing it again.
- "Smoother" with frame pacing already clean (p99 about 9 ms) means the cuts: every click swapped the whole pattern in one frame. Measure first, then fix what the measurement leaves (a short dissolve between designs), and say which reading was taken.
- "Show me all the patterns" is a board: every look in one image, drawn by the real renderer from the store, sent as a file. Send it as soon as it exists; the user asked twice while I was still building.

### "Pop more" is contrast and depth, not just brighter hues
**What happened (15 Nov 2026):** The gradient tiles (pass 11) used the gradient's soft stops (slate, aqua, mint, citron) at near-uniform size (70–92%). It read flat and pastel: "make the first one pop more". Then "make no 7 the first one": the user numbers looks by the board I sent.
**Rule:**
- A look pops when it has a clear light source: one near-white highlight, saturated mid stops, and a dark far end, with mark size falling away from the light (92% → 60%). Uniform size plus mid-value colours is flat however many hues it has.
- Take the saturated stops from the user's own gradient before inventing new ones; say which colours came from their image (the blue here did) when an earlier note ruled that hue out.
- When "more X" is a matter of taste, render a board of variants, pick one, and keep the board to offer the runner-up.
- Board numbers are the user's names for the looks. Label every tile with its number, and send a fresh board in the new order after reordering, so the numbers in the next message mean what the user sees.
- Reordering the loop means changing both `LOOKS` (last entry = opening) and the hard-coded mark, field and motion in `load()`; check the store after a reload.

### A reference is built at its own scale and structure, not shrunk into the dashboard's cards
**What happened (15 Nov 2026):** Danny sent miter.com's product section for How it works and a three-card image for Use cases. I rebuilt both inside the dashboard's small bordered cards (`p-[6px] bg-ds-surface border rounded`, 12 to 15px text, 32px headings). Danny: "you don't have to be very strict with the dashboard design system. i gave you things to use, use them well, the way they are, not just put them in a boundary".
**Rule:**
- On the landing page the design system gives colours, fonts and components (buttons, segmented controls). Sizes, spacing, panel heights and structure come from the reference.
- Measure the reference before building (heading size, panel height, paddings, type sizes) and build to those numbers. miter: 52px section heading, 44px panel headings, 18px paragraphs, panels about 640px tall, a 74px tab bar.
- Don't wrap a reference's layout in an extra bordered card. If the reference's picture is the card, the picture is the card.
- Compare the build with the reference side by side at the same width before showing it.

### "The way it is" means the reference's layout, unchanged; only colour, type and words move
**What happened (15 Nov 2026):** How it works was "built like miter.com's Products", but loosely: my own label row ("01 / 03"), text tabs with an underline, the subheading under the heading, no strip, no closing row, 1120px frame. Danny: "go to the reference website i gave you and recreate the way it is, just the way it is and just change the color and type". The same day he asked for the grainy backdrop to go and the editor's title bar to be dark, latest macOS.
**Rule:**
- Open the reference and inventory every element in order (bars, spacers, bands, rows, strips, closing rows) with its measured size before writing code. Build each one; leave one out only when there is no content for it, and say so.
- Keep the reference's behaviour too (sticky bar scope, sub-tabs that step on their own with a progress ring), done with transform and opacity.
- Only colour, type and the words change. When the user's content doesn't fit a slot one to one, place it where the reference puts that kind of thing (a closing line beside the button) and name the move.
- When the user says "the reference I gave you" and several were given, check which one fits the element they're pointing at before asking; ask with the candidates named.


### Landing type: Sora for headings only, smaller than the reference's
**What happened (15 Nov 2026):** Built at Miter's sizes (52px sections, 44px steps, 56px hero), with Sora on card titles and FAQ questions too. Danny: "the headings are too big, reduce them and use the dashboard font for the subheadings and body", and "work on the kerning, use -1px".
**Rule:** On the landing page, Sora is for h1/h2 and the large step titles only, at -1px letter-spacing (hero 48, sections 40, steps 32). Everything else, card titles, questions, labels, subheadings and body, is Geist. Reference scale still sets layout, not heading size.

### A scroll-scrubbed slide needs its speed measured, not just its frame times
**What happened (16 Nov 2026):** How it works' sideways slide held still for half of each step's scroll and moved 1,326px over the other ~300px, so the track went up to 6.5px for each pixel scrolled. Frame times were fine (8.3ms), but every wheel notch reached the track as a jolt (39 → 67 → 151px between frames). Danny: "horizontal animation scroll is not smooth".
**Rule:**
- For anything scroll drives, log its position per frame and check two numbers: the most it moves in one frame, and the biggest change in that from one frame to the next. Smooth frame times don't prove smooth motion.
- Keep the gain low: short holds (10% at each end) and enough runway (100vh a step), so the track moves at most about 3px per pixel scrolled.
- Give the scrubbed element its own follow (GSAP's numeric scrub, `damp` at ~10/s) after the smooth scroller, so each wheel notch is rounded off. Its velocity is then continuous.
- Measure after a real reload (`location.reload()`). Navigating to the same URL with a #hash doesn't reload, so an old script can still be running and spoil the numbers.

### Captions under product shots: smaller and lighter than wonder's
**What happened (17 Nov 2026):** How it works' captions copied wonder.design's 18px at weight 450. Danny: "adjust the text, reduce the size and weight".
**Rule:** Captions under product shots are Geist 15px / 22px at regular weight (400); 16px was still "a bit" big. Match a reference's layout, not its type sizes or weights; the design system sets those (see the Sora lesson above).

### Real work in the use cases: swap the pictures for Dottra patterns, don't redraw them
**What happened (18 Nov 2026):** Rebuilding four campaign references for the Social Media & Campaigns card, I drew each picture's shape in marks with masks (an eye, a starburst, a butterfly, a flower, mountains). Danny: "we have done the hard part, now use the patterns on them, just replace the assets there with dottra patterns, it can be anything, it doesn't have to be the same".
**Rule:** When a reference is rebuilt to show what Dottra makes, copy its layout and type, and fill each picture's place with a plain Dottra design (a mark, a field, a motion, a colour ramp) in the reference's colours. Use a mask only to keep marks clear of type. Don't imitate the reference's illustration or photograph.

### Copy inside example work is for other industries
**What happened (18 Nov 2026):** The rebuilt campaign designs in the use cases carried design copy ("Our studio", "motion designer", "Pattern Week", Dottra's own poster). Danny: "the copy should not be design related, they should be something in other industry".
**Rule:** Work shown as what people make with Dottra carries copy from other businesses (a café, a bank, an energy summit, a travel company), with made-up brands. Keep design and Dottra itself out of the example work's copy.

### Use only the marks the editor offers
**What happened (18 Nov 2026):** Two landing patterns used the `arrow` mark, which the engine draws but the editor's picker (MARK_OPTIONS, thirteen marks) doesn't offer. Danny: "the arrows are not part of the marks... remove them".
**Rule:** Landing patterns and example work use only marks in MARK_OPTIONS (Dot, Eclipse, Pixel, Dash, L-Dash, Bar, Taper, Tri, Hex, Dia, Corner, Cross, Stem), so everything shown can be made in the editor.

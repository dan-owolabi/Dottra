# GridMotion v2 design system

Extracted from the v2 sidebar as built (Figma frames 814:692 and siblings). Every v2 surface (sidebar, templates panel, canvas toolbar, popovers) uses it. Live reference: **`/v2/design-system`** (shows every token and component in both themes).

## Rules
0. **Reuse before you build.** New UI is composed from the existing components and copies the nearest existing pattern:
   - panels follow `Sidebar.tsx` (header row, then `SidebarSection` + `Field` rows)
   - selectable tiles follow the accent `SegmentedControl`
   - sliders are `SliderInput`, icon buttons are `IconButton`

   Don't make a parallel version of something that exists. Keep UI copy to labels; no explanatory sentences.
1. **Tokens only.** Use the `ds-*` utilities. Never write a hex value, `rgba()`, or a `text-[Npx]` / `rounded-[Npx]` value in a v2 component.
2. **Themes.** The app root is `<div class="v2-root" data-theme="light|dark">`, driven by the store's `uiTheme`. Semantic tokens switch automatically. Don't branch on the theme in components. A surface that's always dark (the canvas Toolbar) is its own scope: `class="v2-root" data-theme="dark"`.
3. **Popovers are inverse.** Menus, the Export panel and the Share panel are always dark. Use the `ds-popover*` tokens and `theme="dark"` on `Field`, `SegmentedControl` and `NumberInput` inside them.
4. **Use `cn`** from `design-system/cn.ts`. It knows the `ds-*` type, shadow and radius tokens, so `tailwind-merge` doesn't drop them.
5. **Motion** (CLAUDE.md): animate only `transform` and `opacity`.
   - Menus and popovers use `.t-dropdown` with `usePopover()`.
   - Content that mounts in place uses `.ds-enter`.
6. **Accessibility:**
   - Clickable things are `<button type="button">`.
   - Icon-only controls get an `aria-label`; `SegmentedOption.ariaLabel` covers icon segments.
   - Toggles are switches.
   - Hidden popovers are `inert`.

## Tokens (`tokens.css`)
| Group | Utilities |
|---|---|
| Surfaces | `bg-ds-canvas`, `bg-ds-surface`, `bg-ds-control`, `bg-ds-control-strong`, `bg-ds-control-active`, `border-ds-hairline`, `bg-ds-border-strong` |
| Text | `text-ds-fg-strong`, `text-ds-fg`, `text-ds-fg-muted`, `text-ds-fg-subtle` |
| Brand / state | `bg-ds-accent` (+ `-hover`), `text-ds-on-accent`, `bg-ds-toggle-on`, `text-ds-danger` |
| Popover | `bg-ds-popover`, `bg-ds-popover-control`, `bg-ds-popover-active`, `text-ds-popover-fg`, `text-ds-popover-fg-muted`, `text-ds-popover-danger` |
| Type | `text-ds-heading` 15, `text-ds-label` 13.5, `text-ds-field` 12.5, `text-ds-title` 12.5, `text-ds-ui` 12, `text-ds-value` 11.5, `text-ds-caption` 10 (each includes its tracking) |
| Radius | `rounded-ds-chip` 4, `-icon` 6, `-segment` 7, `-control` 8, `-card` 12, `-popover` 16 |
| Elevation | `shadow-ds-segment`, `shadow-ds-segment-inverse`, `shadow-ds-popover`, `shadow-ds-raised`, `shadow-ds-accent-ring` (Field → Mode tiles) |
| Layout | `h-(--ds-control-h)` 30px, `w-(--ds-label-w)` 92px, `w-(--ds-sidebar-w)` 340px, `w-(--ds-left-w)` 320px |

## Components (`src/v2/components/ui/`)
| Kind | Components |
|---|---|
| primitives | `Button` (accent/primary/secondary/ghost; sm/md/lg), `IconButton`, `Input`, `SearchInput` (Input + ⌘K), `TextArea`, `NumberInput`, `SliderInput`, `SegmentedControl`, `Toggle`, `ColorPicker`, `ListDropdown`, `Kbd`, `CopyButton`, `FileButton`, `Divider`, `Label` |
| layout | `SidebarSection`, `Field` (label column + control), `FieldGroup` |
| fields | `*Field` wrappers used by `sidebar/FieldRenderer.tsx` schemas |
| complex | `ChipGroup` (segment type; selected = `bg-ds-fg` fill), `ThumbnailCard` (control radius; hover = `bg-ds-control`, selected = `bg-ds-control-strong`), `PopoverPanel`, `Toolbar` (container only), `ColorPicker` popover (`SolidColorEditor`: SV square, hue, eyedropper, hex; `AnchoredPopover`), `MarkColorPicker` (Solid / Gradient / Palette), `MarkTypeDropdown`, `EasingDropdown`, `OriginPicker` |
| hooks | `usePopover()`: open/close state, close transition, outside-click and Escape |

## Icons
- **Domain icons** (marks, field modes, sidebar rows) live in `components/icons/` as 13–14px SVGs that use `currentColor`.
- **Generic glyphs** (copy, trash, zoom) come from `lucide-react` at 12–14px with `strokeWidth={1.5}` to match.

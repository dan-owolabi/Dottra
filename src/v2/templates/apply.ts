import { useStore } from '../../store';
import { TEMPLATES, type Template } from '../../store/slices/template';
import type { UiTheme } from '../../store/slices/ui';
import { HIDDEN_TEMPLATES } from './groups';
import { themeColours } from './themeColors';

/** The templates v2 offers (the shared data also feeds v1, which keeps a few more) */
export const V2_TEMPLATES: readonly Template[] = TEMPLATES.filter((t) => !HIDDEN_TEMPLATES.has(t.id));

/** A v2 template by id; undefined for unknown or hidden ones */
export const findTemplate = (id: string | null | undefined): Template | undefined =>
  id ? V2_TEMPLATES.find((t) => t.id === id) : undefined;

/**
 * Loads a template the way v2 shows it (the Templates tab and new patterns started from one):
 * in the theme's colours, playing, and never as empty dots. v2 has no mask tools beyond
 * All/Clear/Invert, so text-mask templates rasterise their text and the rest activate every cell.
 */
export async function applyTemplate(t: Template, uiTheme: UiTheme): Promise<void> {
  const { loadTemplate, activateAll, convertToGrid } = useStore.getState();
  loadTemplate(t.id);
  // Template colours follow the UI theme (the user can recolour afterwards); motion plays straight away
  useStore.setState({ ...themeColours(uiTheme, useStore.getState()), isPlaying: true });
  if (t.activateMask !== 'none') return;
  if (t.text?.mode === 'mask') await convertToGrid();
  else activateAll();
}

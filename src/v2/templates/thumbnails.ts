import { useEffect, useState } from 'react';
import { useStore, templateToState } from '../../store';
import { allActive } from '../../store/slices/grid';
import type { Template } from '../../store/slices/template';
import { renderThumbnail } from '../../components/export/thumbnail';
import type { UiTheme } from '../../store/slices/ui';
import { themeColours } from './themeColors';

// Rendered once per template and theme; templates never change at runtime.
const cache = new Map<string, string>();
const key = (theme: UiTheme, id: string) => `${theme}:${id}`;

// Dense grids turn to mush at card size; fields use normalised coordinates, so a
// coarser grid previews the same pattern legibly.
const MAX_THUMB_CELLS = 24;

function renderTemplateThumbnail(t: Template, theme: UiTheme): string | undefined {
  const loaded = { ...useStore.getInitialState(), ...templateToState(t) };
  // Preview in the colours the template will load with
  const state = { ...loaded, ...themeColours(theme, loaded) };
  const k = Math.min(1, MAX_THUMB_CELLS / Math.max(t.grid.rows, t.grid.cols));
  if (k < 1) {
    state.rows = Math.max(2, Math.round(t.grid.rows * k));
    state.cols = Math.max(2, Math.round(t.grid.cols * k));
  }
  // Every preview shows a full grid, including templates that load empty (text mask, square net)
  state.activeCells = allActive(state.rows, state.cols);
  return renderThumbnail(state, 280);
}

const idle: (cb: () => void) => number =
  typeof window !== 'undefined' && 'requestIdleCallback' in window
    ? (cb) => window.requestIdleCallback(cb)
    : (cb) => window.setTimeout(cb, 16);

/**
 * Thumbnails for the given templates, filled in a few at a time during idle
 * frames so opening the panel never blocks the canvas.
 */
export function useTemplateThumbnails(templates: readonly Template[], theme: UiTheme): Record<string, string> {
  // Cached thumbnails for this theme, keyed by template id
  const read = () => {
    const out: Record<string, string> = {};
    for (const t of templates) {
      const url = cache.get(key(theme, t.id));
      if (url) out[t.id] = url;
    }
    return out;
  };
  const [thumbs, setThumbs] = useState<Record<string, string>>(read);

  useEffect(() => {
    let cancelled = false;
    setThumbs(read());
    const queue = templates.filter((t) => !cache.has(key(theme, t.id)));
    const step = () => {
      if (cancelled) return;
      for (const t of queue.splice(0, 3)) {
        const url = renderTemplateThumbnail(t, theme);
        if (url) cache.set(key(theme, t.id), url);
      }
      setThumbs(read());
      if (queue.length) idle(step);
    };
    if (queue.length) idle(step);
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates, theme]);

  return thumbs;
}

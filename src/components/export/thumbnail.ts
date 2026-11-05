import { useStore } from '../../store';
import type { Preset } from '../../store/slices/preset';
import { renderToCanvas } from '../../renderers/export/ExportRenderer';
import { buildExportConfigFrom, triggerDownload } from './exportConfig';

// Shared by v1's PresetLibrary and v2's Templates / Presets tabs.

type EditorState = ReturnType<typeof useStore.getState>;

/** Square JPEG data URL of any editor state. Undefined if rendering fails. */
export function renderThumbnail(state: EditorState, size = 200): string | undefined {
  try {
    const canvas = renderToCanvas(buildExportConfigFrom(state, 'solid'), size, size, 1);
    return canvas.toDataURL('image/jpeg', 0.75);
  } catch {
    return undefined;
  }
}

/** Thumbnail of the live editor (saved with a preset). */
export function captureThumbnail(): string | undefined {
  return renderThumbnail(useStore.getState());
}

export function exportPresetJson(preset: Preset): void {
  const name = preset.name.replace(/[^a-z0-9]/gi, '-').toLowerCase();
  triggerDownload(
    new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' }),
    `gridmotion-${name}-${preset.createdAt}.json`,
  );
}

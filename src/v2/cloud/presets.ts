import { LOCAL_PRESETS_KEY, useStore } from '../../store';
import type { Preset, PresetStorage } from '../../store/slices/preset';
import { api, ApiError } from './api';
import { decodeDesign, designOfPreset, encodeDesign } from './designCodec';

/**
 * Presets stored in the signed-in account (worker/presets.ts).
 *
 * The design travels compressed (designCodec.ts). Name, category and thumbnail travel
 * alongside so the list renders without decoding every design.
 */

type WirePreset = { id: string; name: string; category: string; data: string; thumbnail?: string; createdAt: number };

function toWire(p: Preset) {
  return { name: p.name, category: p.category, thumbnail: p.thumbnail, data: encodeDesign(designOfPreset(p)) };
}

/** null when the stored design can't be decoded */
function fromWire(w: WirePreset): Preset | null {
  const design = decodeDesign(w.data);
  return design && { ...design, id: w.id, name: w.name, category: w.category, createdAt: w.createdAt, thumbnail: w.thumbnail };
}

export const cloudPresetStorage: PresetStorage = {
  async save(preset) {
    const { preset: stored } = await api<{ preset: WirePreset }>('/presets', { method: 'POST', body: JSON.stringify(toWire(preset)) });
    return fromWire(stored) ?? undefined;
  },
  async remove(id) {
    try {
      await api(`/presets/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch (e) {
      // Already gone (another tab or device deleted it): that's the outcome we wanted
      if (!(e instanceof ApiError && e.status === 404)) throw e;
    }
  },
};

/** Switch the store to the account's presets and fetch them */
export async function switchToCloudPresets() {
  const store = useStore.getState();
  store.setPresetStorage(cloudPresetStorage);
  // Don't show this browser's local presets as if they were the account's
  store.setPresets([]);
  await refreshCloudPresets();
}

export async function refreshCloudPresets() {
  const store = useStore.getState();
  store.setPresetsStatus({ loading: true, error: null });
  try {
    const { presets } = await api<{ presets: WirePreset[] }>('/presets');
    // The store keeps oldest first (savePreset appends); the API lists newest first
    store.setPresets(presets.map(fromWire).filter((p): p is Preset => p !== null).reverse());
    store.setPresetsStatus({ loading: false });
  } catch {
    store.setPresetsStatus({ loading: false, error: 'Presets not loaded' });
  }
}

/** Sign-out: nothing of the previous account stays in memory */
export function clearCloudPresets() {
  const store = useStore.getState();
  store.setPresets([]);
  store.setPresetsStatus({ loading: false, error: null });
}

// ── Presets saved in this browser before accounts existed ───────────────────

export function readLocalPresets(): Preset[] {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_PRESETS_KEY) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

const IMPORT_BATCH = 100; // worker/limits.ts importBatch

/** Copies this browser's presets into the account, then removes the local copy */
export async function importLocalPresets(): Promise<void> {
  const local = readLocalPresets().sort((a, b) => a.createdAt - b.createdAt);
  for (let i = 0; i < local.length; i += IMPORT_BATCH) {
    const batch = local.slice(i, i + IMPORT_BATCH).map((p) => ({ ...toWire(p), name: p.name.slice(0, 80), category: (p.category ?? '').slice(0, 40) }));
    await api('/presets/import', { method: 'POST', body: JSON.stringify({ presets: batch }) });
  }
  try { localStorage.removeItem(LOCAL_PRESETS_KEY); } catch { /* storage blocked: the local copy stays, which is harmless */ }
  await refreshCloudPresets();
}

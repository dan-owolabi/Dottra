import { decodeSharePayload, encodeSharePayload, type SharePayload } from '../../core/share';
import { useStore } from '../../store';
import { applySharePayload, isUsableSharePayload } from '../../store/shareApply';
import { api, ApiError } from '../cloud/api';

export type SharedDesign = SharePayload | 'not_found' | 'error';

/** Fetches /s/<id>'s design. Anyone can make a link, so the design is validated before use. */
export async function fetchSharedDesign(id: string): Promise<SharedDesign> {
  try {
    const { payload } = await api<{ payload: string }>(`/shares/${encodeURIComponent(id)}`);
    const design = decodeSharePayload(payload);
    return design && isUsableSharePayload(design) ? design : 'not_found';
  } catch (e) {
    return e instanceof ApiError && e.status === 404 ? 'not_found' : 'error';
  }
}

/** Loads a shared design into the editor and fits it to the view, playing */
export function openSharedDesign(design: SharePayload) {
  applySharePayload(design);
  const s = useStore.getState();
  useStore.setState({ isPlaying: true, viewportResetCount: s.viewportResetCount + 1 });
}

/** Saves the current design as a short link (needs a session); returns its id */
export async function createShareLink(): Promise<string> {
  const payload = encodeSharePayload(useStore.getState());
  const { id } = await api<{ id: string }>('/shares', { method: 'POST', body: JSON.stringify({ payload }) });
  return id;
}

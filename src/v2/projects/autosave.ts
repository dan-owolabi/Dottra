import { useStore } from '../../store';
import { captureDesign, DESIGN_KEYS } from '../../store/design';
import { captureThumbnail } from '../../components/export/thumbnail';
import { encodeDesign } from '../cloud/designCodec';
import { patchProject } from './api';
import { useProjectSession, type SaveState } from './session';

export interface AutosaveDeps {
  save: (patch: { data: string; thumbnail?: string }) => Promise<unknown>;
  /** The current design, encoded */
  data: () => string;
  thumbnail: () => string | undefined;
  setState: (state: SaveState, savedAt?: number) => void;
  now?: () => number;
}

export const AUTOSAVE_TIMING = {
  /** Save this long after the last change… */
  idleMs: 1000,
  /** …but no later than this after the first unsaved change, even mid-drag */
  maxWaitMs: 5000,
  /** Thumbnails cost a render, so at most this often (and always on leaving) */
  thumbEveryMs: 30_000,
  /** Retries after a failed save; then "Not saved" until Retry or the next change */
  retryMs: [2000, 5000, 15_000],
};

/**
 * Autosave timing, without the store or network (so it can be tested with fake timers).
 * One save at a time: changes made while a save is in flight are saved right after it.
 */
export function createAutosave(deps: AutosaveDeps, timing = AUTOSAVE_TIMING) {
  const now = deps.now ?? Date.now;
  let dirty = false;           // changes not yet sent
  let saving = false;
  let thumbStale = false;      // changes since the last thumbnail was sent
  let firstChange = 0;
  let lastThumb = -Infinity;
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  const schedule = () => {
    clearTimeout(timer);
    const t = now();
    if (!firstChange) firstChange = t;
    const wait = Math.max(0, Math.min(timing.idleMs, firstChange + timing.maxWaitMs - t));
    timer = setTimeout(() => void save(false), wait);
  };

  async function save(forceThumb: boolean) {
    clearTimeout(timer);
    if (saving || !dirty) return;
    dirty = false;
    firstChange = 0;
    saving = true;
    deps.setState('saving');

    const t = now();
    const thumbnail = thumbStale && (forceThumb || t - lastThumb >= timing.thumbEveryMs) ? deps.thumbnail() : undefined;
    try {
      await deps.save({ data: deps.data(), ...(thumbnail && { thumbnail }) });
      if (thumbnail) { lastThumb = t; thumbStale = dirty; }
      attempt = 0;
      saving = false;
      if (dirty) { deps.setState('unsaved'); schedule(); } else deps.setState('saved', now());
    } catch {
      saving = false;
      dirty = true;
      if (attempt < timing.retryMs.length) {
        deps.setState('unsaved');
        retryTimer = setTimeout(() => void save(false), timing.retryMs[attempt++]);
      } else {
        deps.setState('error');
      }
    }
  }

  return {
    /** The design changed */
    changed() {
      dirty = true;
      thumbStale = true;
      attempt = 0;
      clearTimeout(retryTimer);
      deps.setState('unsaved');
      if (!saving) schedule();
    },
    /** Leaving the editor: wait for any save in flight, then save the rest with a fresh thumbnail. True when nothing is left unsaved. */
    async flush(): Promise<boolean> {
      while (saving) await new Promise((r) => setTimeout(r, 50));
      clearTimeout(retryTimer);
      if (thumbStale) dirty = true; // a save just to bring the dashboard thumbnail up to date
      await save(true);
      return !dirty && !saving;
    },
    /** "Retry" after "Not saved" */
    retry() {
      attempt = 0;
      clearTimeout(retryTimer);
      dirty = true;
      void save(false);
    },
    pending: () => dirty || saving,
    /** For the unload request: the unsaved design, marked as sent */
    takeUnsaved(): string | null {
      if (!dirty) return null;
      dirty = false;
      clearTimeout(timer);
      return deps.data();
    },
    stop() {
      clearTimeout(timer);
      clearTimeout(retryTimer);
    },
  };
}

type Autosave = ReturnType<typeof createAutosave>;
let active: Autosave | null = null;

/** Keepalive requests are capped at 64 KB; anything bigger relies on the beforeunload warning */
const KEEPALIVE_MAX = 60_000;

/** Saves the open project as the design changes. Returns a stop function. */
export function startAutosave(projectId: string): () => void {
  const saver = createAutosave({
    save: (patch) => patchProject(projectId, patch),
    data: () => encodeDesign(captureDesign(useStore.getState())),
    thumbnail: () => captureThumbnail(),
    setState: (state, savedAt) => useProjectSession.getState().setSaveState(state, savedAt),
  });

  // Reference changes on the design keys; play/pause, zoom and theme aren't edits
  const unsubscribe = useStore.subscribe((state, prev) => {
    for (const k of DESIGN_KEYS) if (state[k] !== prev[k]) { saver.changed(); return; }
  });

  // Closing the tab or navigating away: send what's unsaved, if it fits a keepalive request
  const onPageHide = () => {
    const data = saver.takeUnsaved();
    if (!data) return;
    const body = JSON.stringify({ data });
    if (body.length > KEEPALIVE_MAX) return;
    void fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'PATCH', keepalive: true, credentials: 'same-origin',
      headers: { 'content-type': 'application/json' }, body,
    }).catch(() => {});
  };
  // Warn only when something could be lost
  const onBeforeUnload = (e: BeforeUnloadEvent) => {
    if (saver.pending() || useProjectSession.getState().saveState === 'error') e.preventDefault();
  };

  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('beforeunload', onBeforeUnload);
  active = saver;

  return () => {
    unsubscribe();
    saver.stop();
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('beforeunload', onBeforeUnload);
    if (active === saver) active = null;
  };
}

/** Before leaving the editor in-app: finish saving. False if something couldn't be saved. */
export const finishSaving = async () => (active ? active.flush() : true);

export const retrySaving = () => active?.retry();

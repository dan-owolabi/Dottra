import { create } from 'zustand';

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error';

interface ProjectSession {
  /** The project open in the editor; null elsewhere */
  id: string | null;
  name: string;
  saveState: SaveState;
  savedAt: number | null;
  open: (id: string, name: string) => void;
  setName: (name: string) => void;
  setSaveState: (saveState: SaveState, savedAt?: number) => void;
}

/** The open project's identity and save state, for the top bar. Not part of the design store. */
export const useProjectSession = create<ProjectSession>()((set) => ({
  id: null,
  name: '',
  saveState: 'saved',
  savedAt: null,
  open: (id, name) => set({ id, name, saveState: 'saved', savedAt: null }),
  setName: (name) => set({ name }),
  setSaveState: (saveState, savedAt) => set(savedAt === undefined ? { saveState } : { saveState, savedAt }),
}));

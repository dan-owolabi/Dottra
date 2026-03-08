export interface Preset {
  id: string;
  name: string;
  createdAt: number;
  // Serialised store state — typed fully in Phase 8
  data: Record<string, unknown>;
}

export interface PresetSlice {
  presets: Preset[];
  addPreset: (preset: Preset) => void;
  removePreset: (id: string) => void;
  loadPreset: (id: string) => void;
}

export const presetDefaults = {
  presets: [] as Preset[],
};

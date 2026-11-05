import { beforeEach, describe, expect, it } from 'vitest';
import { useStore } from './index';
import type { Preset, PresetStorage } from './slices/preset';

const settle = () => new Promise((r) => setTimeout(r, 0));

const failing: PresetStorage = {
  save: () => Promise.reject(new Error('offline')),
  remove: () => Promise.reject(new Error('offline')),
};

describe('preset storage adapter', () => {
  beforeEach(() => {
    useStore.getState().setPresets([]);
    useStore.getState().setPresetsStatus({ loading: false, error: null });
  });

  it('shows a save at once and swaps in the stored id', async () => {
    useStore.getState().setPresetStorage({
      save: async (p) => ({ ...p, id: 'server-id' }),
      remove: async () => {},
    });
    useStore.getState().savePreset('Rings', 'Radial');
    expect(useStore.getState().presets).toHaveLength(1);
    await settle();
    expect(useStore.getState().presets.map((p) => p.id)).toEqual(['server-id']);
  });

  it('withdraws a save the storage rejects', async () => {
    useStore.getState().setPresetStorage(failing);
    useStore.getState().savePreset('Rings', 'Radial');
    expect(useStore.getState().presets).toHaveLength(1);
    await settle();
    expect(useStore.getState().presets).toHaveLength(0);
    expect(useStore.getState().presetsError).toBe('Preset not saved');
  });

  it('restores a delete the storage rejects, in time order', async () => {
    const make = (id: string, createdAt: number) => ({ id, name: id, category: '', createdAt }) as Preset;
    useStore.getState().setPresets([make('a', 1), make('b', 2), make('c', 3)]);
    useStore.getState().setPresetStorage(failing);
    useStore.getState().removePreset('b');
    expect(useStore.getState().presets.map((p) => p.id)).toEqual(['a', 'c']);
    await settle();
    expect(useStore.getState().presets.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(useStore.getState().presetsError).toBe('Preset not deleted');
  });
});

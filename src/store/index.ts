import { create } from 'zustand';
import { type GridSlice, gridDefaults, computeRendererMode, allActive } from './slices/grid';
import { type MarksSlice, marksDefaults } from './slices/marks';
import { type FieldSlice, fieldDefaults } from './slices/field';
import { type MotionSlice, motionDefaults } from './slices/motion';
import { type ColorSlice, colorDefaults } from './slices/color';
import { type MaskSlice, maskDefaults } from './slices/mask';
import { type TemplateSlice, templateDefaults } from './slices/template';
import { type PresetSlice, presetDefaults } from './slices/preset';

type StoreState =
  & GridSlice
  & MarksSlice
  & FieldSlice
  & MotionSlice
  & ColorSlice
  & MaskSlice
  & TemplateSlice
  & PresetSlice;

export const useStore = create<StoreState>()((set, get) => ({
  // ── Grid ──────────────────────────────────────────────────────────────────
  ...gridDefaults,
  setRows: (rows) => set({ rows, activeCells: {}, rendererMode: computeRendererMode(rows, get().cols) }),
  setCols: (cols) => set({ cols, activeCells: {}, rendererMode: computeRendererMode(get().rows, cols) }),
  setCellSize: (cellSize) => set({ cellSize }),
  setRendererMode: (rendererMode) => set({ rendererMode }),

  setActive: (id) => set((s) => ({ activeCells: { ...s.activeCells, [id]: true } })),
  setInactive: (id) => set((s) => {
    const next = { ...s.activeCells };
    delete next[id];
    return { activeCells: next };
  }),
  toggleCell: (id) => set((s) => {
    const next = { ...s.activeCells };
    if (next[id]) delete next[id]; else next[id] = true;
    return { activeCells: next };
  }),
  activateCells: (ids) => set((s) => {
    const next = { ...s.activeCells };
    for (const id of ids) next[id] = true;
    return { activeCells: next };
  }),
  deactivateCells: (ids) => set((s) => {
    const next = { ...s.activeCells };
    for (const id of ids) delete next[id];
    return { activeCells: next };
  }),
  activateAll: () => set((s) => ({ activeCells: allActive(s.rows, s.cols) })),
  clearAll: () => set({ activeCells: {} }),
  invertAll: () => set((s) => {
    const next: Record<string, boolean> = {};
    for (let r = 0; r < s.rows; r++)
      for (let c = 0; c < s.cols; c++) {
        const id = `r${r}c${c}`;
        if (!s.activeCells[id]) next[id] = true;
      }
    return { activeCells: next };
  }),

  // ── Marks ─────────────────────────────────────────────────────────────────
  ...marksDefaults,
  setMarkType: (markType) => set({ markType }),
  setRotation: (rotation) => set({ rotation }),
  setOpacity: (opacity) => set({ opacity }),
  setMarkOptions: (opts) =>
    set((s) => ({ markOptions: { ...s.markOptions, ...opts } })),

  // ── Field ─────────────────────────────────────────────────────────────────
  ...fieldDefaults,
  setFieldType: (fieldType) => set({ fieldType }),
  setOrigin: (origin) => set({ origin }),
  setModifiers: (mods) =>
    set((s) => ({ modifiers: { ...s.modifiers, ...mods } })),

  // ── Motion ────────────────────────────────────────────────────────────────
  ...motionDefaults,
  setAnimationType: (animationType) => set({ animationType }),
  setDuration: (duration) => set({ duration }),
  setDelayStep: (delayStep) => set({ delayStep }),
  setEasing: (easing) => set({ easing }),
  setAmplitude: (amplitude) => set({ amplitude }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  // ── Color ─────────────────────────────────────────────────────────────────
  ...colorDefaults,
  setPrimaryColor: (primaryColor) => set({ primaryColor }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setMappingMode: (mappingMode) => set({ mappingMode }),
  setGradient: (gradient) => set({ gradient }),

  // ── Mask ──────────────────────────────────────────────────────────────────
  ...maskDefaults,
  setMaskedCells: (maskedCells) => set({ maskedCells }),
  toggleMaskedCell: (id) =>
    set((s) => ({
      maskedCells: { ...s.maskedCells, [id]: !s.maskedCells[id] },
    })),
  clearMask: () => set({ maskedCells: {} }),

  // ── Template ──────────────────────────────────────────────────────────────
  ...templateDefaults,
  setActiveTemplate: (activeTemplate) => set({ activeTemplate }),

  // ── Preset ────────────────────────────────────────────────────────────────
  ...presetDefaults,
  addPreset: (preset) => set((s) => ({ presets: [...s.presets, preset] })),
  removePreset: (id) =>
    set((s) => ({ presets: s.presets.filter((p) => p.id !== id) })),
  loadPreset: (_id) => {
    // Phase 8 will implement full preset loading
  },
}));

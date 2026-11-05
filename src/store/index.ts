import { create } from 'zustand';
import { type GridSlice, gridDefaults, computeRendererMode, allActive } from './slices/grid';
import { type MarksSlice, marksDefaults } from './slices/marks';
import { type FieldSlice, fieldDefaults, FLOW_NOISE_DEFAULTS, NOISE_DEFAULTS } from './slices/field';
import type { Attractor } from './slices/field';
import { type MotionSlice, motionDefaults } from './slices/motion';
import { type ColorSlice, colorDefaults } from './slices/color';
import { type MaskSlice, maskDefaults } from './slices/mask';
import { type TemplateSlice, type Template, templateDefaults, TEMPLATES } from './slices/template';
import { type PresetSlice, type Preset, type PresetStorage, presetDefaults } from './slices/preset';
import { type FormulaSlice, formulaDefaults } from './slices/formula';
import { type GeometrySlice, geometryDefaults } from './slices/geometry';
import { type RepeatSlice, repeatDefaults } from './slices/repeat';
import { type TransformSlice, transformDefaults } from './slices/transform';
import { type LassoSlice, lassoDefaults } from './slices/lasso';
import { type NetworkSlice, networkDefaults, canonicalEdge, parseCellId, MERGE_DEFAULTS } from './slices/network';
import { type TextSlice, textDefaults } from './slices/text';
import { type UiSlice, type UiTheme, uiDefaults, UI_THEME_STORAGE_KEY } from './slices/ui';
import { rasteriseText } from '../core/text';
import { captureDesign, designToState } from './design';

export type StoreState =
  & GridSlice
  & MarksSlice
  & FieldSlice
  & MotionSlice
  & ColorSlice
  & MaskSlice
  & TemplateSlice
  & PresetSlice
  & FormulaSlice
  & GeometrySlice
  & RepeatSlice
  & TransformSlice
  & LassoSlice
  & NetworkSlice
  & TextSlice
  & UiSlice;

/**
 * Store fields a template sets. Pure, so the v2 template gallery can render a
 * thumbnail without loading the template into the editor.
 */
export function templateToState(t: Template): Partial<StoreState> {
  return {
    // Grid
    rows: t.grid.rows,
    cols: t.grid.cols,
    rendererMode: computeRendererMode(t.grid.rows, t.grid.cols),
    activeCells: t.activateMask === 'all' ? allActive(t.grid.rows, t.grid.cols) : {},
    // Marks
    markType: t.marks.type,
    rotation: t.marks.rotation,
    opacity: t.marks.opacity,
    markOptions: t.marks.dashOptions,
    sizeMode: t.size.sizeMode,
    sizeConfig: t.size.sizeConfig,
    // Dash mapping — reset to defaults on every template load
    dashLengthMode: 'fixed',
    dashLengthConfig: marksDefaults.dashLengthConfig,
    dashThicknessMode: 'fixed',
    dashThicknessConfig: marksDefaults.dashThicknessConfig,
    // Field
    fieldType: t.field.fieldType,
    origin: t.field.origin,
    modifiers: t.field.modifiers,
    flowNoiseConfig: t.field.flowNoise ?? { ...FLOW_NOISE_DEFAULTS },
    noiseConfig: t.field.noiseConfig ?? { ...NOISE_DEFAULTS },
    attractors: t.field.attractors ?? [],
    setOriginMode: false,
    movingAttractorId: null,
    // Motion (isPlaying intentionally preserved)
    animationType: t.motion.animationType,
    duration: t.motion.duration,
    delayStep: t.motion.delayStep,
    easing: t.motion.easing,
    amplitude: t.motion.amplitude,
    jitter: t.motion.jitter,
    // Color
    primaryColor: t.color.primaryColor,
    backgroundColor: t.color.backgroundColor,
    mappingMode: t.color.mappingMode,
    gradient: t.color.gradient,
    // Mask
    maskedCells: {},
    // Repeat / Transform — use template values if present, else defaults
    repeatConfig: t.repeat ?? { ...repeatDefaults.repeatConfig },
    transformConfig: t.transform ?? { ...transformDefaults.transformConfig },
    cellColors: {},
    // Network — use template values if present, else clear
    connections:     t.network?.connections    ?? [],
    connectionStyle: t.network?.style          ?? { ...networkDefaults.connectionStyle },
    blobConfig:      t.network?.blob   ? { ...t.network.blob,   enabled: true } : { ...networkDefaults.blobConfig },
    mergeConfig:     t.network?.mergeConfig ? { ...t.network.mergeConfig, enabled: true } : { ...MERGE_DEFAULTS },
    // Text — use template values if present, else reset
    textMode:      t.text?.mode    ?? textDefaults.textMode,
    maskConfig:    t.text?.mask    ?? { ...textDefaults.maskConfig },
    overlayConfig: t.text?.overlay ?? { ...textDefaults.overlayConfig },
    // Template
    activeTemplate: t.id,
  };
}

// ── Preset persistence ──────────────────────────────────────────────────────
// Default: this browser's localStorage (v1 and local dev). v2 replaces it with the account's
// cloud storage once signed in (setPresetStorage, src/v2/cloud/presets.ts).
export const LOCAL_PRESETS_KEY = 'gridmotion-presets';

const writeLocalPresets = () => {
  try { localStorage.setItem(LOCAL_PRESETS_KEY, JSON.stringify(useStore.getState().presets)); } catch {}
};

export const localPresetStorage: PresetStorage = {
  save: async () => { writeLocalPresets(); },
  remove: async () => { writeLocalPresets(); },
};

let presetStorage: PresetStorage = localPresetStorage;

export const useStore = create<StoreState>()((set, get) => ({
  // ── UI (v2 chrome) ────────────────────────────────────────────────────────
  ...uiDefaults,
  setUiTheme: (theme) => {
    set({ uiTheme: theme });
    try { localStorage.setItem(UI_THEME_STORAGE_KEY, theme); } catch {}
  },

  // ── Lasso ─────────────────────────────────────────────────────────────────
  ...lassoDefaults,
  setToolMode: (mode) => set({ toolMode: mode }),
  setLassoSelectedCells: (cells) => set({ lassoSelectedCells: cells }),
  clearLassoSelection: () => set({ lassoSelectedCells: {} }),
  applyColorToSelection: (ids, color) =>
    set((s) => {
      const next = { ...s.cellColors };
      for (const id of ids) next[id] = color;
      return { cellColors: next, lassoSelectedCells: {} };
    }),
  clearCellColors: () => set({ cellColors: {} }),

  // ── Network ───────────────────────────────────────────────────────────────
  ...networkDefaults,
  setConnections: (c) => set({ connections: c }),
  addConnection: (a, b) =>
    set((s) => {
      const edge = canonicalEdge(a, b);
      if (s.connections.includes(edge)) return {};
      return { connections: [...s.connections, edge] };
    }),
  removeConnection: (a, b) =>
    set((s) => {
      const edge = canonicalEdge(a, b);
      return { connections: s.connections.filter((e) => e !== edge) };
    }),
  removeAllConnectionsForCell: (id) =>
    set((s) => ({
      connections: s.connections.filter((e) => !e.startsWith(id + ':') && !e.endsWith(':' + id)),
    })),
  autoConnect: (activeIds) =>
    set((s) => {
      const active = new Set(activeIds);
      const edgeSet = new Set(s.connections);
      for (const id of activeIds) {
        const [row, col] = parseCellId(id);
        const right = `r${row}c${col + 1}`;
        const down  = `r${row + 1}c${col}`;
        if (active.has(right)) edgeSet.add(canonicalEdge(id, right));
        if (active.has(down))  edgeSet.add(canonicalEdge(id, down));
      }
      return { connections: [...edgeSet] };
    }),
  clearConnections: () => set({ connections: [] }),
  setConnectionStyle: (patch) =>
    set((s) => ({ connectionStyle: { ...s.connectionStyle, ...patch } })),
  setConnectMode: (mode) => set({ connectMode: mode }),
  setPendingConnectCell: (id) => set({ pendingConnectCell: id }),
  setConnectionAwareRotation: (v) => set({ connectionAwareRotation: v }),
  setBlobConfig: (patch) =>
    set((s) => ({ blobConfig: { ...s.blobConfig, ...patch } })),
  setMergeConfig: (patch) =>
    set((s) => ({ mergeConfig: { ...s.mergeConfig, ...patch } })),

  // ── Repeat ────────────────────────────────────────────────────────────────
  ...repeatDefaults,
  setRepeatConfig: (patch) =>
    set((s) => ({ repeatConfig: { ...s.repeatConfig, ...patch } })),

  // ── Transform ─────────────────────────────────────────────────────────────
  ...transformDefaults,
  setTransformConfig: (patch) =>
    set((s) => ({ transformConfig: { ...s.transformConfig, ...patch } })),

  // ── Geometry ──────────────────────────────────────────────────────────────
  geometryByType: { ...geometryDefaults },
  setGeometryForType: (type, patch) =>
    set((s) => ({
      geometryByType: {
        ...s.geometryByType,
        [type]: { ...s.geometryByType[type], ...patch },
      },
    })),

  // ── Formula ───────────────────────────────────────────────────────────────
  ...formulaDefaults,
  setFormulaMode: (v) => set({ formulaMode: v }),
  setScaleFormula: (v) => set({ scaleFormula: v }),
  setOpacityFormula: (v) => set({ opacityFormula: v }),
  setRotationFormula: (v) => set({ rotationFormula: v }),
  setDelayFormula: (v) => set({ delayFormula: v }),
  setSlowFormulaWarning: (v) => set({ slowFormulaWarning: v }),

  // ── Text ──────────────────────────────────────────────────────────────────
  ...textDefaults,
  setTextMode: (mode) => set({ textMode: mode }),
  setMaskConfig: (patch) =>
    set((s) => ({ maskConfig: { ...s.maskConfig, ...patch } })),
  setOverlayConfig: (patch) =>
    set((s) => ({ overlayConfig: { ...s.overlayConfig, ...patch } })),
  convertToGrid: async () => {
    const s = get();
    const { text, font, weight, fontSize, alignment, fillMode } = s.maskConfig;
    if (!text.trim()) { set({ activeCells: {} }); return; }
    const systemFonts = ['sans-serif', 'serif', 'monospace'];
    if (!systemFonts.includes(font)) {
      try { await document.fonts.load(`${weight} ${fontSize}px ${font}`); } catch {}
    }
    const ids = rasteriseText(
      text, font, weight, fontSize,
      s.cols, s.rows, s.cellSize, s.rowGap, s.colGap,
      alignment, fillMode,
    );
    const activeCells: Record<string, boolean> = {};
    for (const id of ids) activeCells[id] = true;
    set({ activeCells });
  },

  // ── Grid ──────────────────────────────────────────────────────────────────
  ...gridDefaults,
  setRows: (rows) => set({ rows, activeCells: {}, rendererMode: computeRendererMode(rows, get().cols) }),
  setCols: (cols) => set({ cols, activeCells: {}, rendererMode: computeRendererMode(get().rows, cols) }),
  setCellSize: (cellSize) => set({ cellSize }),
  setRowGap: (rowGap) => set({ rowGap }),
  setColGap: (colGap) => set({ colGap }),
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

  setSizeMode: (sizeMode) => set({ sizeMode }),
  setSizeConfig: (patch) =>
    set((s) => ({ sizeConfig: { ...s.sizeConfig, ...patch } })),

  setDashLengthMode: (dashLengthMode) => set({ dashLengthMode }),
  setDashLengthConfig: (patch) =>
    set((s) => ({ dashLengthConfig: { ...s.dashLengthConfig, ...patch } })),

  setDashThicknessMode: (dashThicknessMode) => set({ dashThicknessMode }),
  setDashThicknessConfig: (patch) =>
    set((s) => ({ dashThicknessConfig: { ...s.dashThicknessConfig, ...patch } })),

  // ── Field ─────────────────────────────────────────────────────────────────
  ...fieldDefaults,
  setFieldType: (fieldType) => set({ fieldType }),
  setOrigin: (origin) => set({ origin }),
  setModifiers: (mods) =>
    set((s) => ({ modifiers: { ...s.modifiers, ...mods } })),
  setSetOriginMode: (setOriginMode) => set({ setOriginMode }),

  setFlowNoiseConfig: (patch) =>
    set((s) => ({ flowNoiseConfig: { ...s.flowNoiseConfig, ...patch } })),
  setNoiseConfig: (patch) =>
    set((s) => ({ noiseConfig: { ...s.noiseConfig, ...patch } })),
  setFieldComputeSlow: (slow) => set({ fieldComputeSlow: slow }),
  setAttractors: (attractors) => set({ attractors }),
  addAttractor: () => set((s) => ({
    attractors: [
      ...s.attractors,
      {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        x: 0.5,
        y: 0.5,
        strength: 0.3,
        radius: 0.2,
      } satisfies Attractor,
    ],
  })),
  updateAttractor: (id, patch) => set((s) => ({
    attractors: s.attractors.map((a) => a.id === id ? { ...a, ...patch } : a),
  })),
  removeAttractor: (id) => set((s) => ({
    attractors: s.attractors.filter((a) => a.id !== id),
  })),
  setMovingAttractorId: (movingAttractorId) => set({ movingAttractorId }),

  // ── Motion ────────────────────────────────────────────────────────────────
  ...motionDefaults,
  setAnimationType: (animationType) => set({ animationType }),
  setDuration: (duration) => set({ duration }),
  setDelayStep: (delayStep) => set({ delayStep }),
  setEasing: (easing) => set({ easing }),
  setAmplitude: (amplitude) => set({ amplitude }),
  setJitter: (jitter) => set({ jitter }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  // ── Color ─────────────────────────────────────────────────────────────────
  ...colorDefaults,
  setPrimaryColor: (primaryColor) => set({ primaryColor }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setMappingMode: (mappingMode) => set({ mappingMode }),
  setGradient: (gradient) => set({ gradient }),
  setPaletteStops: (paletteStops) => set({ paletteStops }),
  setGlowEnabled: (glowEnabled) => set({ glowEnabled }),
  setGlowStrength: (glowStrength) => set({ glowStrength }),
  setBlurAmount: (blurAmount) => set({ blurAmount }),
  setEffectsDisabledForPerf: (effectsDisabledForPerf) => set({ effectsDisabledForPerf }),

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
  loadTemplate: (id) => {
    const t = TEMPLATES.find((tmpl) => tmpl.id === id);
    if (!t) return;
    set({ ...templateToState(t), viewportResetCount: get().viewportResetCount + 1 });
  },

  // ── Preset ────────────────────────────────────────────────────────────────
  ...presetDefaults,

  savePreset: (name, category, thumbnail?) => {
    const s = get();
    const preset: Preset = {
      id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim() || 'Untitled',
      category: category.trim() || 'General',
      createdAt: Date.now(),
      thumbnail,
      ...captureDesign(s),
    };
    set({ presets: [...s.presets, preset], presetsError: null });
    presetStorage.save(preset).then(
      // Storage may issue its own id (the cloud does): swap it in
      (stored) => {
        if (stored) set({ presets: get().presets.map((p) => (p.id === preset.id ? stored : p)) });
      },
      () => set({ presets: get().presets.filter((p) => p.id !== preset.id), presetsError: 'Preset not saved' }),
    );
  },

  loadPreset: (id) => {
    const preset = get().presets.find((p) => p.id === id);
    if (!preset) return;
    set(designToState(preset));
  },

  removePreset: (id) => {
    const removed = get().presets.find((p) => p.id === id);
    if (!removed) return;
    set({ presets: get().presets.filter((p) => p.id !== id), presetsError: null });
    presetStorage.remove(id).catch(() => {
      // Put it back where it was in time order
      set({
        presets: [...get().presets, removed].sort((a, b) => a.createdAt - b.createdAt),
        presetsError: 'Preset not deleted',
      });
    });
  },

  setPresets: (presets) => set({ presets }),
  setPresetsStatus: ({ loading, error }) => set({
    ...(loading !== undefined && { presetsLoading: loading }),
    ...(error !== undefined && { presetsError: error }),
  }),
  setPresetStorage: (storage) => { presetStorage = storage; },
}));

// ── localStorage init ───────────────────────────────────────────────────────
// Runs once after store creation. Safe to skip in test environments.
try {
  const theme = localStorage.getItem(UI_THEME_STORAGE_KEY);
  if (theme === 'light' || theme === 'dark') useStore.setState({ uiTheme: theme as UiTheme });
} catch {}

try {
  const raw = localStorage.getItem(LOCAL_PRESETS_KEY);
  if (raw) {
    const saved = JSON.parse(raw) as Preset[];
    if (Array.isArray(saved) && saved.length > 0) {
      useStore.setState({ presets: saved });
    }
  }
} catch {}

import type { SharePayload } from '../core/share';
import type { MarkType } from '../core/marks';
import { MARK_FAMILIES } from '../core/marks';
import { useStore } from './index';
import { computeRendererMode } from './slices/grid';
import { colorDefaults } from './slices/color';
import { FLOW_NOISE_DEFAULTS } from './slices/field';
import { geometryDefaults } from './slices/geometry';

/** Loads a shared design into the editor (?share= links, /s/<id> links). */
export function applySharePayload(payload: SharePayload): void {
  const activeCells: Record<string, boolean> = {};
  for (const id of payload.activeCells) activeCells[id] = true;

  useStore.setState({
    rows: payload.grid.rows,
    cols: payload.grid.cols,
    cellSize: payload.grid.cellSize,
    rowGap: payload.grid.rowGap ?? 0,
    colGap: payload.grid.colGap ?? 0,
    rendererMode: computeRendererMode(payload.grid.rows, payload.grid.cols),
    activeCells,
    markType: payload.marks.markType,
    rotation: payload.marks.rotation,
    opacity: payload.marks.opacity,
    markOptions: payload.marks.markOptions,
    sizeMode: payload.marks.sizeMode,
    sizeConfig: payload.marks.sizeConfig,
    dashLengthMode: payload.marks.dashLengthMode,
    dashLengthConfig: payload.marks.dashLengthConfig,
    dashThicknessMode: payload.marks.dashThicknessMode,
    dashThicknessConfig: payload.marks.dashThicknessConfig,
    fieldType: payload.field.fieldType,
    origin: payload.field.origin,
    modifiers: payload.field.modifiers,
    flowNoiseConfig: payload.field.flowNoise ?? { ...FLOW_NOISE_DEFAULTS },
    attractors: payload.field.attractors ?? [],
    setOriginMode: false,
    movingAttractorId: null,
    animationType: payload.motion.animationType,
    duration: payload.motion.duration,
    delayStep: payload.motion.delayStep,
    easing: payload.motion.easing,
    amplitude: payload.motion.amplitude,
    jitter: payload.motion.jitter,
    primaryColor: payload.color.primaryColor,
    backgroundColor: payload.color.backgroundColor,
    mappingMode: payload.color.mappingMode,
    gradient: payload.color.gradient,
    paletteStops: payload.color.paletteStops ?? colorDefaults.paletteStops,
    glowEnabled: payload.color.glowEnabled ?? colorDefaults.glowEnabled,
    glowStrength: payload.color.glowStrength ?? colorDefaults.glowStrength,
    blurAmount: payload.color.blurAmount ?? colorDefaults.blurAmount,
    maskedCells: {},
    geometryByType: payload.geometry?.geometryByType ?? { ...geometryDefaults },
  });
}

const MARK_TYPES = new Set<string>(Object.values(MARK_FAMILIES).flat() satisfies MarkType[]);
const FIELD_TYPES = new Set([
  'distance-euclidean', 'distance-manhattan', 'distance-chebyshev',
  'directional-row', 'directional-col', 'directional-diagonal',
  'radial-distance', 'radial-angle', 'radial-tangent',
  'flow-noise', 'wave-noise', 'turbulence-noise',
]);
const ANIMATION_TYPES = new Set(['none', 'pulse', 'wave', 'ripple', 'sweep', 'glow', 'spiral']);
const EASINGS = new Set(['linear', 'ease-in', 'ease-out', 'ease-in-out']);
const SIZE_MODES = new Set(['fixed', 'field', 'coverage']);
const COLOR_MODES = new Set(['solid', 'field-gradient', 'palette-steps']);
const CELL_ID = /^r\d{1,3}c\d{1,3}$/;
const HEX = /^#[0-9a-f]{6}$/i;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown, min = -Infinity, max = Infinity): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/**
 * A /s/<id> link can be opened by anyone, so its design is untrusted input. Checks the parts
 * the editor and renderers depend on (types, enums, ranges) before it touches the store.
 */
export function isUsableSharePayload(p: unknown): p is SharePayload {
  if (!isObj(p) || p.v !== 1) return false;
  const { grid, marks, field, motion, color, activeCells } = p;
  if (!isObj(grid) || !isObj(marks) || !isObj(field) || !isObj(motion) || !isObj(color)) return false;
  if (!Number.isInteger(grid.rows) || !Number.isInteger(grid.cols) || !isNum(grid.rows, 2, 500) || !isNum(grid.cols, 2, 500)) return false;
  if (!isNum(grid.cellSize, 1, 256)) return false;
  if (!MARK_TYPES.has(marks.markType as string) || !SIZE_MODES.has(marks.sizeMode as string) || !isObj(marks.sizeConfig)) return false;
  if (!isNum(marks.rotation) || !isNum(marks.opacity, 0, 1)) return false;
  if (!FIELD_TYPES.has(field.fieldType as string) || !isObj(field.origin) || !isObj(field.modifiers)) return false;
  if (!ANIMATION_TYPES.has(motion.animationType as string) || !EASINGS.has(motion.easing as string)) return false;
  if (!isNum(motion.duration, 0, 120) || !isNum(motion.delayStep) || !isNum(motion.amplitude) || !isNum(motion.jitter)) return false;
  if (!COLOR_MODES.has(color.mappingMode as string) || !HEX.test(String(color.primaryColor)) || !HEX.test(String(color.backgroundColor))) return false;
  if (!Array.isArray(color.gradient) || !color.gradient.every((g) => isObj(g) && HEX.test(String(g.color)) && isNum(g.position, 0, 1))) return false;
  if (color.paletteStops !== undefined && !(Array.isArray(color.paletteStops) && color.paletteStops.every((c) => HEX.test(String(c))))) return false;
  if (!Array.isArray(activeCells) || activeCells.length > grid.rows * grid.cols) return false;
  return activeCells.every((id) => typeof id === 'string' && CELL_ID.test(id));
}

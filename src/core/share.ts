/**
 * share.ts — pure serialization helpers for URL-based and JSON sharing.
 * No React, no DOM, no store. Encode/decode only.
 * State application happens in main.tsx to avoid circular deps.
 */

import LZString from 'lz-string';
import type { MarkType, DashOptions } from './marks';
import type { SizeMode, SizeConfig, DashMode, DashMappingConfig } from './size';
import type { FieldType, FieldOrigin, FieldModifiers, FlowNoiseConfig, Attractor } from './field';
import type { AnimationType, EasingType } from './motion';
import type { ColorMappingMode, GradientStop } from '../store/slices/color';
import type { GeometryByType } from '../store/slices/geometry';

// 2000 was the old Internet Explorer limit, which even a default 20×20 design exceeded
// (every active cell is listed). Browsers take far longer URLs; ~8 KB is the common
// server request-line limit (nginx, Apache, Node), so stay under that.
export const SHARE_URL_MAX_CHARS = 8000;

// ── Payload schema ────────────────────────────────────────────────────────────

export interface SharePayload {
  v: 1;
  grid: {
    rows: number;
    cols: number;
    cellSize: number;
    rowGap: number;
    colGap: number;
  };
  marks: {
    markType: MarkType;
    rotation: number;
    opacity: number;
    markOptions: DashOptions;
    sizeMode: SizeMode;
    sizeConfig: SizeConfig;
    dashLengthMode: DashMode;
    dashLengthConfig: DashMappingConfig;
    dashThicknessMode: DashMode;
    dashThicknessConfig: DashMappingConfig;
  };
  field: {
    fieldType: FieldType;
    origin: FieldOrigin;
    modifiers: FieldModifiers;
    flowNoise?: FlowNoiseConfig;
    attractors?: Attractor[];
  };
  motion: {
    animationType: AnimationType;
    duration: number;
    delayStep: number;
    easing: EasingType;
    amplitude: number;
    jitter: number;
  };
  color: {
    primaryColor: string;
    backgroundColor: string;
    mappingMode: ColorMappingMode;
    gradient: GradientStop[];
    paletteStops: string[];
    glowEnabled: boolean;
    glowStrength: number;
    blurAmount: number;
  };
  activeCells: string[];
  geometry?: { geometryByType: GeometryByType }; // optional for backward compat
}

// ── The minimal store shape we need to read from ─────────────────────────────

export interface ShareableState {
  rows: number; cols: number; cellSize: number; rowGap: number; colGap: number;
  markType: MarkType; rotation: number; opacity: number; markOptions: DashOptions;
  sizeMode: SizeMode; sizeConfig: SizeConfig;
  dashLengthMode: DashMode; dashLengthConfig: DashMappingConfig;
  dashThicknessMode: DashMode; dashThicknessConfig: DashMappingConfig;
  fieldType: FieldType; origin: FieldOrigin; modifiers: FieldModifiers;
  flowNoiseConfig: FlowNoiseConfig; attractors: Attractor[];
  animationType: AnimationType; duration: number; delayStep: number;
  easing: EasingType; amplitude: number; jitter: number;
  primaryColor: string; backgroundColor: string; mappingMode: ColorMappingMode;
  gradient: GradientStop[]; paletteStops: string[];
  glowEnabled: boolean; glowStrength: number; blurAmount: number;
  activeCells: Record<string, boolean>;
  geometryByType: GeometryByType;
}

// ── Encode ────────────────────────────────────────────────────────────────────

export function encodeSharePayload(state: ShareableState): string {
  const payload: SharePayload = {
    v: 1,
    grid: {
      rows: state.rows,
      cols: state.cols,
      cellSize: state.cellSize,
      rowGap: state.rowGap,
      colGap: state.colGap,
    },
    marks: {
      markType: state.markType,
      rotation: state.rotation,
      opacity: state.opacity,
      markOptions: state.markOptions,
      sizeMode: state.sizeMode,
      sizeConfig: state.sizeConfig,
      dashLengthMode: state.dashLengthMode,
      dashLengthConfig: state.dashLengthConfig,
      dashThicknessMode: state.dashThicknessMode,
      dashThicknessConfig: state.dashThicknessConfig,
    },
    field: {
      fieldType: state.fieldType,
      origin: state.origin,
      modifiers: state.modifiers,
      flowNoise: state.flowNoiseConfig,
      attractors: state.attractors,
    },
    motion: {
      animationType: state.animationType,
      duration: state.duration,
      delayStep: state.delayStep,
      easing: state.easing,
      amplitude: state.amplitude,
      jitter: state.jitter,
    },
    color: {
      primaryColor: state.primaryColor,
      backgroundColor: state.backgroundColor,
      mappingMode: state.mappingMode,
      gradient: state.gradient,
      paletteStops: state.paletteStops,
      glowEnabled: state.glowEnabled,
      glowStrength: state.glowStrength,
      blurAmount: state.blurAmount,
    },
    activeCells: Object.keys(state.activeCells).sort(),
    geometry: { geometryByType: state.geometryByType },
  };

  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

// ── Decode ────────────────────────────────────────────────────────────────────

export function decodeSharePayload(encoded: string): SharePayload | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const parsed = JSON.parse(json) as SharePayload;
    if (parsed.v !== 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

// ── URL builder ───────────────────────────────────────────────────────────────

export function buildShareUrl(encoded: string): string {
  return `${window.location.origin}${window.location.pathname}?share=${encoded}`;
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import AppV2 from './v2/AppV2.tsx'
import DesignSystemPage from './v2/design-system/DesignSystemPage.tsx'
import { decodeSharePayload } from './core/share.ts'
import { useStore } from './store'
import { computeRendererMode } from './store/slices/grid'
import { colorDefaults } from './store/slices/color'
import { FLOW_NOISE_DEFAULTS } from './store/slices/field'
import { geometryDefaults } from './store/slices/geometry'

// ── Decode ?share= param before first render ──────────────────────────────────
const searchParams = new URLSearchParams(window.location.search);
const shareParam = searchParams.get('share');
if (shareParam) {
  const payload = decodeSharePayload(shareParam);
  if (payload) {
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
  // Remove ?share= from the URL so refreshing doesn't re-apply
  window.history.replaceState({}, '', window.location.pathname);
}

const isV2 = window.location.pathname === '/v2';
const isDesignSystem = window.location.pathname === '/v2/design-system';

// v2 is light mode: start from the design's colours unless a share link set them
if (isV2 && !shareParam) {
  useStore.setState({ backgroundColor: '#f6f6f6', primaryColor: '#ff4800' });
}
// Motion is what GridMotion is for: v2 opens already playing
if (isV2) useStore.setState({ isPlaying: true });

// ── Render ─────────────────────────────────────────────────────────────────────
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isDesignSystem ? <DesignSystemPage /> : isV2 ? <AppV2 /> : <App />}
  </StrictMode>,
)

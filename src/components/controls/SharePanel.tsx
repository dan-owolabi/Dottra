import { useState, useMemo } from 'react';
import { useStore } from '../../store';
import {
  encodeSharePayload,
  buildShareUrl,
  SHARE_URL_MAX_CHARS,
} from '../../core/share';

export function SharePanel() {
  const [copyLinkFeedback, setCopyLinkFeedback] = useState(false);
  const [copyJsonFeedback, setCopyJsonFeedback] = useState(false);

  const state = useStore((s) => s);

  const encoded = useMemo(() => encodeSharePayload(state), [state]);
  const shareUrl = useMemo(() => buildShareUrl(encoded), [encoded]);
  const urlTooLarge = shareUrl.length > SHARE_URL_MAX_CHARS;

  function handleCopyLink() {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopyLinkFeedback(true);
      setTimeout(() => setCopyLinkFeedback(false), 1500);
    });
  }

  function handleCopyJson() {
    const s = useStore.getState();
    const payload = {
      v: 1 as const,
      grid: { rows: s.rows, cols: s.cols, cellSize: s.cellSize, rowGap: s.rowGap, colGap: s.colGap },
      marks: {
        markType: s.markType, rotation: s.rotation, opacity: s.opacity,
        markOptions: s.markOptions, sizeMode: s.sizeMode, sizeConfig: s.sizeConfig,
        dashLengthMode: s.dashLengthMode, dashLengthConfig: s.dashLengthConfig,
        dashThicknessMode: s.dashThicknessMode, dashThicknessConfig: s.dashThicknessConfig,
      },
      field: {
        fieldType: s.fieldType, origin: s.origin, modifiers: s.modifiers,
        flowNoise: s.flowNoiseConfig, attractors: s.attractors,
      },
      motion: {
        animationType: s.animationType, duration: s.duration, delayStep: s.delayStep,
        easing: s.easing, amplitude: s.amplitude, jitter: s.jitter,
      },
      color: {
        primaryColor: s.primaryColor, backgroundColor: s.backgroundColor,
        mappingMode: s.mappingMode, gradient: s.gradient, paletteStops: s.paletteStops,
        glowEnabled: s.glowEnabled, glowStrength: s.glowStrength, blurAmount: s.blurAmount,
      },
      activeCells: Object.keys(s.activeCells).sort(),
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2)).then(() => {
      setCopyJsonFeedback(true);
      setTimeout(() => setCopyJsonFeedback(false), 1500);
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleCopyLink}
          disabled={urlTooLarge}
          className={`flex-1 px-2.5 py-1.5 rounded text-[11px] border transition-colors ${
            urlTooLarge
              ? 'bg-white/[0.02] text-white/20 border-white/[0.06] cursor-not-allowed'
              : copyLinkFeedback
                ? 'bg-green-500/20 text-green-400 border-green-500/30'
                : 'bg-white/[0.04] text-white/50 border-white/[0.08] hover:text-white/80 hover:border-white/20'
          }`}
        >
          {copyLinkFeedback ? 'Copied!' : 'Copy Link'}
        </button>

        <button
          type="button"
          onClick={handleCopyJson}
          className={`flex-1 px-2.5 py-1.5 rounded text-[11px] border transition-colors ${
            copyJsonFeedback
              ? 'bg-green-500/20 text-green-400 border-green-500/30'
              : 'bg-white/[0.04] text-white/50 border-white/[0.08] hover:text-white/80 hover:border-white/20'
          }`}
        >
          {copyJsonFeedback ? 'Copied!' : 'Copy JSON'}
        </button>
      </div>

      {urlTooLarge && (
        <p className="text-[10px] text-amber-400/80">
          Too many active cells — link exceeds {SHARE_URL_MAX_CHARS} chars. Use Copy JSON instead.
        </p>
      )}
    </div>
  );
}

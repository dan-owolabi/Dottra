interface Props {
  displayScale: number;
  onZoomChange: (scale: number) => void;
  onReset: () => void;
  onFit: () => void;
}

export function ViewportControls({ displayScale, onZoomChange, onReset, onFit }: Props) {
  const pct = `${Math.round(displayScale * 100)}%`;

  return (
    <div className="absolute bottom-3 left-3 z-10 flex flex-col gap-1 pointer-events-auto select-none">

      {/* Zoom row */}
      <div className="flex items-center gap-1.5 bg-black/60 border border-white/10 rounded px-2 py-1.5">
        <button
          onClick={() => onZoomChange(displayScale / 1.25)}
          className="text-white/50 hover:text-white/80 text-xs w-4 text-center leading-none"
          title="Zoom out"
        >
          −
        </button>

        <input
          type="range"
          min={0.1} max={10} step={0.01}
          value={displayScale}
          onChange={(e) => onZoomChange(parseFloat(e.target.value))}
          className="w-24 cursor-pointer accent-white"
        />

        <button
          onClick={() => onZoomChange(displayScale * 1.25)}
          className="text-white/50 hover:text-white/80 text-xs w-4 text-center leading-none"
          title="Zoom in"
        >
          +
        </button>

        <span className="text-[10px] text-white/40 tabular-nums w-9 text-right font-mono">
          {pct}
        </span>
      </div>

      {/* Action row */}
      <div className="flex items-center gap-1 bg-black/60 border border-white/10 rounded px-2 py-1.5">
        <button
          onClick={onFit}
          className="text-[10px] uppercase tracking-widest text-white/40 hover:text-white/70 px-1.5 py-0.5 rounded hover:bg-white/5"
          title="Fit grid to canvas"
        >
          Fit
        </button>
        <div className="w-px h-3 bg-white/10" />
        <button
          onClick={onReset}
          className="text-[10px] uppercase tracking-widest text-white/40 hover:text-white/70 px-1.5 py-0.5 rounded hover:bg-white/5"
          title="Reset to 1×"
        >
          Reset
        </button>
      </div>

    </div>
  );
}

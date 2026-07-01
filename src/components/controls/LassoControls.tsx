import { useStore } from '../../store';

export function LassoControls() {
  const lassoSelected = useStore((s) => s.lassoSelectedCells);
  const toolMode      = useStore((s) => s.toolMode);

  const {
    setToolMode, clearLassoSelection, applyColorToSelection, clearCellColors,
  } = useStore.getState();

  const lassoCount = Object.keys(lassoSelected).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-white/30 uppercase tracking-widest">Lasso</span>
        <button
          type="button"
          onClick={() => setToolMode(toolMode === 'lasso' ? 'select' : 'lasso')}
          className={`px-2.5 py-1 text-[11px] rounded transition-colors ${
            toolMode === 'lasso'
              ? 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/40'
              : 'text-white/40 hover:text-white/70'
          }`}
        >
          {toolMode === 'lasso' ? 'Drawing…' : 'Draw'}
        </button>
      </div>

      {lassoCount > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] text-white/40">{lassoCount} cells selected</p>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-white/30 flex-shrink-0">Color</span>
            <input
              type="color"
              defaultValue="#ffffff"
              onChange={(e) => {
                applyColorToSelection(Object.keys(lassoSelected), e.target.value);
              }}
              className="w-8 h-6 rounded cursor-pointer bg-transparent border border-white/[0.08]"
            />
            <button
              type="button"
              onClick={() => { applyColorToSelection(Object.keys(lassoSelected), useStore.getState().primaryColor); }}
              className="px-2 py-0.5 text-[10px] text-white/40 hover:text-white/70 transition-colors"
            >
              Use primary
            </button>
          </div>

          <div className="flex gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => { useStore.getState().activateCells(Object.keys(lassoSelected)); clearLassoSelection(); }}
              className="px-2 py-0.5 text-[10px] rounded bg-white/[0.06] text-white/50 hover:text-white/80 transition-colors"
            >
              Activate
            </button>
            <button
              type="button"
              onClick={() => { useStore.getState().deactivateCells(Object.keys(lassoSelected)); clearLassoSelection(); }}
              className="px-2 py-0.5 text-[10px] rounded bg-white/[0.06] text-white/50 hover:text-white/80 transition-colors"
            >
              Erase
            </button>
            <button
              type="button"
              onClick={() => {
                const ids = Object.keys(lassoSelected);
                const { activeCells, activateCells, deactivateCells } = useStore.getState();
                const toActivate = ids.filter((id) => !activeCells[id]);
                const toDeactivate = ids.filter((id) => activeCells[id]);
                activateCells(toActivate);
                deactivateCells(toDeactivate);
                clearLassoSelection();
              }}
              className="px-2 py-0.5 text-[10px] rounded bg-white/[0.06] text-white/50 hover:text-white/80 transition-colors"
            >
              Toggle
            </button>
            <button
              type="button"
              onClick={clearLassoSelection}
              className="px-2 py-0.5 text-[10px] rounded text-white/30 hover:text-white/60 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={clearCellColors}
        className="text-[10px] text-white/25 hover:text-white/50 transition-colors"
      >
        Clear all color overrides
      </button>
    </div>
  );
}

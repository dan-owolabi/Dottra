import { useStore } from '../../store';
import { PERFORMANCE_THRESHOLD } from '../../core/grid';

export function GridControls() {
  const rows = useStore((s) => s.rows);
  const cols = useStore((s) => s.cols);
  const setRows = useStore((s) => s.setRows);
  const setCols = useStore((s) => s.setCols);
  const activateAll = useStore((s) => s.activateAll);
  const clearAll = useStore((s) => s.clearAll);
  const invertAll = useStore((s) => s.invertAll);

  const cellCount = rows * cols;
  const overThreshold = cellCount > PERFORMANCE_THRESHOLD;

  function handleRows(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Math.max(2, Math.min(200, parseInt(e.target.value, 10) || 2));
    setRows(v);
  }

  function handleCols(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Math.max(2, Math.min(200, parseInt(e.target.value, 10) || 2));
    setCols(v);
  }

  return (
    <div className="space-y-3">
      {/* Dimensions */}
      <div className="flex gap-3">
        <label className="flex-1 flex flex-col gap-1">
          <span className="text-[10px] text-white/40 uppercase tracking-widest">Rows</span>
          <input
            type="number"
            min={2}
            max={200}
            value={rows}
            onChange={handleRows}
            className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-white/30"
          />
        </label>
        <label className="flex-1 flex flex-col gap-1">
          <span className="text-[10px] text-white/40 uppercase tracking-widest">Cols</span>
          <input
            type="number"
            min={2}
            max={200}
            value={cols}
            onChange={handleCols}
            className="w-full bg-white/5 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-white/30"
          />
        </label>
      </div>

      {/* Cell count + performance warning */}
      <div className={`text-[10px] ${overThreshold ? 'text-amber-400' : 'text-white/30'}`}>
        {cellCount.toLocaleString()} cells
        {overThreshold && (
          <span className="ml-1">
            — large grid, performance renderer will activate
          </span>
        )}
      </div>

      {/* Selection actions */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: 'Activate All', action: activateAll },
          { label: 'Clear All', action: clearAll },
          { label: 'Invert', action: invertAll },
        ].map(({ label, action }) => (
          <button
            key={label}
            onClick={action}
            className="px-2 py-1 text-[10px] text-white/60 bg-white/5 border border-white/10 rounded hover:bg-white/10 hover:text-white/90 transition-colors"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

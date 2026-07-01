import { useState } from 'react';
import { useStore } from '../../store';
import { PERFORMANCE_THRESHOLD } from '../../core/grid';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

type GapMode = 'row' | 'col' | 'both';

export function GridControls() {
  const rows = useStore((s) => s.rows);
  const cols = useStore((s) => s.cols);
  const rowGap = useStore((s) => s.rowGap);
  const colGap = useStore((s) => s.colGap);
  const setRows = useStore((s) => s.setRows);
  const setCols = useStore((s) => s.setCols);
  const setRowGap = useStore((s) => s.setRowGap);
  const setColGap = useStore((s) => s.setColGap);
  const activateAll = useStore((s) => s.activateAll);
  const clearAll = useStore((s) => s.clearAll);
  const invertAll = useStore((s) => s.invertAll);

  const [gapMode, setGapMode] = useState<GapMode>('both');

  const cellCount = rows * cols;
  const APPROACHING   = Math.round(PERFORMANCE_THRESHOLD * 0.8); // 8 000
  const WARN_VERY_LARGE = 62_500;  // 250×250 — Performance renderer required
  const WARN_EXTREME    = 160_000; // 400×400 — export may be slow

  function handleRows(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Math.max(2, Math.min(500, parseInt(e.target.value, 10) || 2));
    setRows(v);
  }

  function handleCols(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Math.max(2, Math.min(500, parseInt(e.target.value, 10) || 2));
    setCols(v);
  }

  function handleGap(raw: number) {
    const v = parseInt(String(raw), 10);
    if (gapMode === 'row' || gapMode === 'both') setRowGap(v);
    if (gapMode === 'col' || gapMode === 'both') setColGap(v);
  }

  // Slider value: use the relevant gap for the current mode
  const gapValue = gapMode === 'col' ? colGap : rowGap;

  return (
    <div className="space-y-3">
      {/* Dimensions */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
            Rows
          </Label>
          <Input
            type="number"
            min={2}
            max={500}
            value={rows}
            onChange={handleRows}
            className="h-8 text-sm bg-white/5 border-white/10 text-white placeholder:text-white/20 focus-visible:border-white/30 focus-visible:ring-1 focus-visible:ring-white/10"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
            Cols
          </Label>
          <Input
            type="number"
            min={2}
            max={500}
            value={cols}
            onChange={handleCols}
            className="h-8 text-sm bg-white/5 border-white/10 text-white placeholder:text-white/20 focus-visible:border-white/30 focus-visible:ring-1 focus-visible:ring-white/10"
          />
        </div>
      </div>

      {/* Cell Gap */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-[11px] uppercase tracking-widest text-white/40 font-medium leading-none">
            Cell Gap
          </Label>
          <span className="text-xs text-white/40 tabular-nums">{gapValue}</span>
        </div>
        {/* Mode pills */}
        <div className="flex gap-1">
          {(['row', 'col', 'both'] as GapMode[]).map((mode) => (
            <Button
              key={mode}
              size="xs"
              variant="outline"
              onClick={() => setGapMode(mode)}
              className={`capitalize ${gapMode === mode
                ? 'border-white/40 bg-white/15 text-white'
                : 'border-white/10 bg-transparent text-white/40 hover:text-white/70 hover:bg-white/5'
              }`}
            >
              {mode}
            </Button>
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={20}
          step={1}
          value={gapValue}
          onChange={(e) => handleGap(parseInt(e.target.value, 10))}
          className="w-full cursor-pointer accent-white"
        />
      </div>

      {/* Cell count + tiered performance warning */}
      <div className={`text-xs ${
        cellCount >= WARN_EXTREME      ? 'text-red-400' :
        cellCount >= WARN_VERY_LARGE   ? 'text-orange-400' :
        cellCount >= PERFORMANCE_THRESHOLD ? 'text-amber-400' :
        cellCount >= APPROACHING       ? 'text-amber-400' :
        'text-white/30'
      }`}>
        {cellCount.toLocaleString()} cells
        {cellCount >= WARN_EXTREME && (
          <span className="ml-1">— extremely large grid — export may be slow</span>
        )}
        {cellCount >= WARN_VERY_LARGE && cellCount < WARN_EXTREME && (
          <span className="ml-1">— very large grid — Performance renderer required</span>
        )}
        {cellCount >= PERFORMANCE_THRESHOLD && cellCount < WARN_VERY_LARGE && (
          <span className="ml-1">— Performance renderer active</span>
        )}
        {cellCount >= APPROACHING && cellCount < PERFORMANCE_THRESHOLD && (
          <span className="ml-1">— switching to Performance renderer soon</span>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: 'Activate All', action: activateAll },
          { label: 'Clear All', action: clearAll },
          { label: 'Invert', action: invertAll },
        ].map(({ label, action }) => (
          <Button
            key={label}
            size="sm"
            variant="outline"
            onClick={action}
            className="h-7 px-2.5 text-xs text-white/60 bg-white/5 border-white/10 hover:bg-white/10 hover:text-white/90 hover:border-white/20"
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

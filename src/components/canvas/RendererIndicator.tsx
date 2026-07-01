import { useStore } from '../../store';
import { PERFORMANCE_THRESHOLD } from '../../core/grid';
import { Badge } from '@/components/ui/badge';

export function RendererIndicator() {
  const rendererMode    = useStore((s) => s.rendererMode);
  const rows            = useStore((s) => s.rows);
  const cols            = useStore((s) => s.cols);
  const setRendererMode = useStore((s) => s.setRendererMode);

  const cellCount  = rows * cols;
  const isAuto     = rendererMode === 'performance' && cellCount > PERFORMANCE_THRESHOLD;
  const isPerf     = rendererMode === 'performance';

  function handleToggle() {
    setRendererMode(isPerf ? 'standard' : 'performance');
  }

  return (
    <button
      onClick={handleToggle}
      title={`Switch to ${isPerf ? 'Standard' : 'Performance'} renderer`}
      className="absolute top-3 right-3 z-10"
    >
      <Badge
        variant="outline"
        className={`font-mono text-[10px] border select-none cursor-pointer transition-colors ${
          isPerf
            ? 'text-amber-400 border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20'
            : 'text-white/50 border-white/15 bg-black/50 hover:bg-white/5'
        }`}
      >
        {isPerf ? '⚡ Performance' : 'Standard'}
        {isAuto && <span className="ml-1 text-white/30">(auto)</span>}
      </Badge>
    </button>
  );
}

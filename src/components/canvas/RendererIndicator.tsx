import { useStore } from '../../store';

export function RendererIndicator() {
  const rendererMode = useStore((s) => s.rendererMode);
  const label = rendererMode === 'performance' ? 'Performance' : 'Standard';

  return (
    <div className="absolute top-3 right-3 px-2 py-1 rounded text-xs font-mono bg-black/50 text-white/70 select-none">
      Renderer: {label}
    </div>
  );
}

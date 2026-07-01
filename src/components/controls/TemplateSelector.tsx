import { TEMPLATES } from '../../store/slices/template';
import { useStore } from '../../store';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function TemplateSelector({ open, onClose }: Props) {
  if (!open) return null;

  const typeB = TEMPLATES.filter((t) => t.category === 'B');
  const typeA = TEMPLATES.filter((t) => t.category === 'A');

  function handleLoad(id: string) {
    useStore.getState().loadTemplate(id);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-[#111111] border border-white/[0.06] rounded-lg w-[520px] max-h-[80vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
            Templates
          </h2>
          <button
            onClick={onClose}
            className="text-white/30 hover:text-white/60 text-xl leading-none w-6 h-6 flex items-center justify-center"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Type B — blank grids */}
        <section className="mb-6">
          <h3 className="text-[10px] uppercase tracking-widest text-white/30 mb-3">
            Start from scratch
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {typeB.map((t) => (
              <button
                key={t.id}
                onClick={() => handleLoad(t.id)}
                className="text-left border border-white/[0.06] rounded p-3 hover:bg-white/[0.04] hover:border-white/[0.12] transition-colors"
              >
                <div className="text-sm text-white/80 mb-1">{t.name}</div>
                <div className="text-[10px] uppercase tracking-widest text-white/30">Blank</div>
              </button>
            ))}
          </div>
        </section>

        {/* Type A — pre-generated patterns */}
        <section>
          <h3 className="text-[10px] uppercase tracking-widest text-white/30 mb-3">
            Start from pattern
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {typeA.map((t) => (
              <button
                key={t.id}
                onClick={() => handleLoad(t.id)}
                className="text-left border border-white/[0.06] rounded p-3 hover:bg-white/[0.04] hover:border-white/[0.12] transition-colors"
              >
                <div className="text-sm text-white/80 mb-1">{t.name}</div>
                <div className="text-[10px] uppercase tracking-widest text-white/30">Pattern</div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

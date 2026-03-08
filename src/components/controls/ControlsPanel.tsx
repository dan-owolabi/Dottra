import { ExportPanel } from '../export/ExportPanel';
import { GridControls } from './GridControls';

export function ControlsPanel() {
  return (
    <div className="flex-[35] flex flex-col bg-neutral-900 border-l border-white/10 overflow-y-auto min-w-0">
      <div className="flex-1 p-4 space-y-6">

        {/* Grid */}
        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-white/40 mb-3">
            Grid
          </h2>
          <GridControls />
        </section>

        {/* Marks — Phase 2 */}
        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-white/40 mb-3">
            Marks
          </h2>
          <div className="text-xs text-white/20 italic">Phase 2–3</div>
        </section>

        {/* Field — Phase 4 */}
        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-white/40 mb-3">
            Field
          </h2>
          <div className="text-xs text-white/20 italic">Phase 4</div>
        </section>

        {/* Motion — Phase 5 */}
        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-white/40 mb-3">
            Motion
          </h2>
          <div className="text-xs text-white/20 italic">Phase 5</div>
        </section>

        {/* Color — Phase 9 */}
        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-widest text-white/40 mb-3">
            Color
          </h2>
          <div className="text-xs text-white/20 italic">Phase 9</div>
        </section>

      </div>
      <ExportPanel />
    </div>
  );
}

import { useStore } from '../../store';
import { SECTIONS } from './sections';

/** The right column: the design's controls. Export and Share are in the top bar (TopBar.tsx). */
export function Sidebar() {
  // Field is the only section that comes and goes (Size mode: Field)
  const sizeMode = useStore((s) => s.sizeMode);

  return (
    // The boundary the colour pickers' side popovers open beside (AnchoredPopover)
    <div data-popover-boundary className="w-(--ds-sidebar-w) h-full bg-ds-surface rounded-ds-card flex flex-col shrink-0 relative">
      <div className="flex-1 min-h-0 flex flex-col items-start pl-[19px] pr-[15px] pt-[16px] pb-8 overflow-y-auto overflow-x-hidden">
        {/* Each section in a column like this one (spacing unchanged), tagged for the tour */}
        {SECTIONS.map(({ id, Controls, visible }) => (!visible || visible({ sizeMode }) ? (
          <div key={id} data-tour={id} className="w-full flex flex-col items-start">
            <Controls />
          </div>
        ) : null))}
      </div>
    </div>
  );
}

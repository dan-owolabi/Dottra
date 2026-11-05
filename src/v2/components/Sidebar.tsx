import { GridControlsV2 } from './controls/GridControlsV2';
import { MarksControlsV2 } from './controls/MarksControlsV2';
import { ColorControlsV2 } from './controls/ColorControlsV2';
import { MotionControlsV2 } from './controls/MotionControlsV2';
import { FieldControlsV2 } from './controls/FieldControlsV2';
import { useStore } from '../../store';

/** The right column: the design's controls. Export and Share are in the top bar (TopBar.tsx). */
export function Sidebar() {
  const sizeMode = useStore((s) => s.sizeMode);

  return (
    // The boundary the colour pickers' side popovers open beside (AnchoredPopover)
    <div data-popover-boundary className="w-(--ds-sidebar-w) h-full bg-ds-surface rounded-ds-card flex flex-col shrink-0 relative">
      <div className="flex-1 min-h-0 flex flex-col items-start pl-[19px] pr-[15px] pt-[16px] pb-8 overflow-y-auto overflow-x-hidden">
        <GridControlsV2 />
        <MarksControlsV2 />
        {sizeMode === 'field' && <FieldControlsV2 />}
        <ColorControlsV2 />
        <MotionControlsV2 />
      </div>
    </div>
  );
}

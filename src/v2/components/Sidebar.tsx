import { Share2 } from 'lucide-react';
import { GridControlsV2 } from './controls/GridControlsV2';
import { MarksControlsV2 } from './controls/MarksControlsV2';
import { ColorControlsV2 } from './controls/ColorControlsV2';
import { MotionControlsV2 } from './controls/MotionControlsV2';
import { FieldControlsV2 } from './controls/FieldControlsV2';
import { ModifiersControlsV2 } from './controls/ModifiersControlsV2';
import { useStore } from '../../store';
import { IconExport, IconChevronRight } from './icons';
import { ExportPanel } from './ExportPanel';
import { SharePopover } from './SharePopover';
import { PopoverPanel } from './ui/complex/Popover';
import { usePopover } from './ui/hooks/usePopover';

// Popovers open to the left of the sidebar, top-aligned with the header buttons
const POPOVER_POSITION = "absolute top-[16px] right-[352px]";

export function Sidebar() {
  const sizeMode = useStore((s) => s.sizeMode);
  const exportPopover = usePopover();
  const sharePopover = usePopover();

  return (
    <div data-popover-boundary className="w-(--ds-sidebar-w) h-full bg-ds-surface border-l border-ds-hairline flex flex-col shrink-0 relative">

      {/* Header: Export + Share. Each `contents` wrapper holds a button and its panel so clicks inside either don't close it */}
      <div className="flex gap-[6px] pl-[19px] pr-[15px] pt-[16px] pb-[17px] shrink-0">
        <div ref={exportPopover.ref} className="contents">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={exportPopover.open}
            className="flex-1 min-w-0 bg-ds-accent hover:bg-ds-accent-hover transition-colors rounded-ds-control flex items-center justify-between pl-[9px] pr-[4px] py-[7px] cursor-pointer"
            onClick={exportPopover.toggle}
          >
            <div className="flex gap-[6px] items-center">
              <IconExport className="w-[14px] h-[14px] text-ds-on-accent" />
              <span className="font-normal text-ds-ui text-ds-on-accent">
                Export
              </span>
            </div>
            <div className="flex items-center justify-center shrink-0 pr-[4px]">
              <IconChevronRight className="w-[14px] h-[14px] text-ds-on-accent" />
            </div>
          </button>

          {/* Export Panel — stays mounted so it keeps its settings and both transitions play */}
          <div
            role="dialog"
            aria-label="Export"
            inert={!exportPopover.open}
            className={`t-dropdown ${POPOVER_POSITION} z-50 ${exportPopover.stateClass}`}
            data-origin="top-right"
          >
            <ExportPanel onClose={exportPopover.close} />
          </div>
        </div>

        <div ref={sharePopover.ref} className="contents">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={sharePopover.open}
            onClick={sharePopover.toggle}
            className="flex items-center gap-[6px] px-[10px] rounded-ds-control bg-ds-control hover:bg-ds-control-strong text-ds-fg transition-colors cursor-pointer"
          >
            <Share2 className="w-[14px] h-[14px]" strokeWidth={1.5} />
            <span className="text-ds-ui">Share</span>
          </button>
          <PopoverPanel aria-label="Share" open={sharePopover.open} stateClass={sharePopover.stateClass} className={POPOVER_POSITION}>
            <SharePopover open={sharePopover.open} />
          </PopoverPanel>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-start pl-[19px] pr-[15px] pb-8 overflow-y-auto overflow-x-hidden">
        <GridControlsV2 />
        <MarksControlsV2 />
        {sizeMode === 'field' && (
          <>
            <FieldControlsV2 />
            <ModifiersControlsV2 />
          </>
        )}
        <ColorControlsV2 />
        <MotionControlsV2 />
      </div>
    </div>
  );
}

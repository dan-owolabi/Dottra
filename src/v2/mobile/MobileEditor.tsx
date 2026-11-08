import { useState } from 'react';
import { CanvasPanel } from '../../components/canvas/CanvasPanel';
import { useStore } from '../../store';
import { cn } from '../design-system/cn';
import { CanvasToolbar } from '../components/CanvasToolbar';
import { IconTemplates } from '../components/icons';
import { LeftTabs, type LeftTab } from '../components/left/LeftTabs';
import { SECTIONS, type SectionId } from '../components/sections';
import { BottomSheet } from '../components/ui/complex/BottomSheet';

type Tab = 'templates' | SectionId;

const TABS = [
  { id: 'templates' as const, label: 'Templates', icon: IconTemplates, visible: undefined },
  ...SECTIONS,
];

/**
 * The editor on phones and narrow tablets (AppV2 below 900px): the canvas fills the screen and a
 * tab bar at the bottom opens one section at a time in a sheet over the canvas. Tap the open tab
 * again, or drag the sheet's handle down, to close it. While it's open the pattern re-fits into
 * the canvas left above it.
 */
export function MobileEditor() {
  const sizeMode = useStore((s) => s.sizeMode);
  const [tab, setTab] = useState<Tab | null>(null);
  // What the sheet shows: the open tab, and the last one while it slides away
  const [shown, setShown] = useState<Tab>('templates');
  const [leftTab, setLeftTab] = useState<LeftTab>('templates');
  const [sheetHeight, setSheetHeight] = useState(0);

  const choose = (id: Tab) => {
    if (open === id) { setTab(null); return; }
    setTab(id);
    setShown(id);
  };

  const tabs = TABS.filter((t) => !t.visible || t.visible({ sizeMode }));
  // Field goes away when Size mode leaves Field, and its sheet closes with it
  const open = tab && tabs.some((t) => t.id === tab) ? tab : null;

  const section = SECTIONS.find((s) => s.id === shown);
  const label = shown === 'templates' ? 'Templates' : section?.label ?? '';

  return (
    <>
      <div className="flex-1 min-h-0 relative flex rounded-ds-card overflow-hidden">
        <CanvasPanel variant="v2" toolbar={(vp) => <CanvasToolbar vp={vp} />} fitInsetBottom={open ? sheetHeight : 0} />

        {/* Full width on phones; on tablets the controls keep the sidebar's proportions */}
        <BottomSheet open={!!open} onClose={() => setTab(null)} label={label} onResize={setSheetHeight} className="sm:mx-auto sm:max-w-[520px]">
          {shown === 'templates' ? (
            // The lists scroll inside; the sheet keeps a fixed height so they have one
            <div className="h-[calc(50dvh-24px)] flex flex-col pb-[8px]">
              <LeftTabs tab={leftTab} onTab={setLeftTab} inset="px-[16px]" headerClassName="pt-[4px] pb-[12px]" />
            </div>
          ) : section ? (
            <div className="flex flex-col items-start pl-[19px] pr-[15px] pt-[4px] pb-[8px]">
              <section.Controls />
            </div>
          ) : null}
        </BottomSheet>
      </div>

      <nav aria-label="Controls" className="shrink-0 flex gap-[2px] p-[4px] bg-ds-surface rounded-ds-card">
        {tabs.map(({ id, label: name, icon: Icon }) => (
          <button
            key={id}
            type="button"
            data-tour={id}
            aria-pressed={open === id}
            onClick={() => choose(id)}
            className={cn(
              "flex-1 min-w-0 flex flex-col items-center gap-[3px] pt-[7px] pb-[5px] rounded-ds-control text-ds-caption cursor-pointer outline-none transition-colors focus-visible:ring-1 focus-visible:ring-ds-accent",
              open === id ? "bg-ds-control text-ds-fg-strong" : "text-ds-fg-muted hover:text-ds-fg",
            )}
          >
            <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="max-w-full truncate">{name}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

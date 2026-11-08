import type { ReactNode } from 'react';
import { cn } from '../../design-system/cn';
import { SegmentedControl } from '../ui/primitives/SegmentedControl';
import { TemplatesTab } from './TemplatesTab';
import { PresetsTab } from './PresetsTab';

export type LeftTab = 'templates' | 'presets';

interface LeftTabsProps {
  tab: LeftTab;
  onTab: (tab: LeftTab) => void;
  /** Beside the switch (the desktop column's collapse button) */
  aside?: ReactNode;
  /** Padding for the header and the list, matching where it's shown */
  inset: string;
  headerClassName?: string;
}

/** Templates and Presets: the switch and the chosen list (left column on desktop, a sheet on phones) */
export function LeftTabs({ tab, onTab, aside, inset, headerClassName }: LeftTabsProps) {
  return (
    <>
      <div className={cn("flex items-center gap-[4px] shrink-0", inset, headerClassName)}>
        <SegmentedControl
          className="flex-1"
          value={tab}
          onChange={onTab}
          options={[
            { label: 'Templates', value: 'templates' },
            { label: 'Presets', value: 'presets' },
          ]}
        />
        {aside}
      </div>
      <div className={cn("flex-1 min-h-0 flex flex-col", inset)}>
        {tab === 'templates' ? <TemplatesTab /> : <PresetsTab />}
      </div>
    </>
  );
}

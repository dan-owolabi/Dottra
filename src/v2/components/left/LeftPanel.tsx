import { useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { SegmentedControl } from '../ui/primitives/SegmentedControl';
import { IconButton } from '../ui/primitives/IconButton';
import { TemplatesTab } from './TemplatesTab';
import { PresetsTab } from './PresetsTab';

type Tab = 'templates' | 'presets';

const ICON = "w-[14px] h-[14px]";

/**
 * Left column: template gallery and saved presets. Header and side padding match Sidebar.tsx.
 * Collapses to a rail (no width animation — CLAUDE.md allows only transform/opacity).
 */
export function LeftPanel() {
  const [tab, setTab] = useState<Tab>('templates');
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <aside aria-label="Templates and presets" className="h-full shrink-0 bg-ds-surface border-r border-ds-hairline flex flex-col items-center px-[8px] pt-[16px]">
        <IconButton
          variant="ghost"
          aria-label="Show templates and presets"
          aria-expanded={false}
          icon={<PanelLeftOpen className={ICON} strokeWidth={1.5} />}
          onClick={() => setCollapsed(false)}
        />
      </aside>
    );
  }

  return (
    <aside
      aria-label="Templates and presets"
      className="w-(--ds-left-w) h-full shrink-0 bg-ds-surface border-r border-ds-hairline flex flex-col"
    >
      <div className="flex items-center gap-[4px] pl-[19px] pr-[15px] pt-[16px] pb-[17px] shrink-0">
        <SegmentedControl
          className="flex-1"
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Templates', value: 'templates' },
            { label: 'Presets', value: 'presets' },
          ]}
        />
        <IconButton
          variant="ghost"
          aria-label="Hide templates and presets"
          aria-expanded={true}
          icon={<PanelLeftClose className={ICON} strokeWidth={1.5} />}
          onClick={() => setCollapsed(true)}
        />
      </div>
      <div className="flex-1 min-h-0 flex flex-col pl-[19px] pr-[15px]">
        {tab === 'templates' ? <TemplatesTab /> : <PresetsTab />}
      </div>
    </aside>
  );
}

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { SegmentedControl } from '../ui/primitives/SegmentedControl';
import { IconButton } from '../ui/primitives/IconButton';
import { TemplatesTab } from './TemplatesTab';
import { PresetsTab } from './PresetsTab';
import { IconPanelClose, IconPanelOpen } from '../icons';
import { Divider } from '../ui/primitives/Divider';
import { AccountMenu } from '../auth/AccountMenu';

type Tab = 'templates' | 'presets';

// Same height as the Templates/Presets switch beside it
const TOGGLE = "w-[34px] h-[34px]";
const ICON = "w-[18px] h-[18px]";

/**
 * Left column: template gallery and saved presets. Header and side padding match Sidebar.tsx.
 * Collapses to a rail (no width animation — CLAUDE.md allows only transform/opacity).
 */
export function LeftPanel() {
  const [tab, setTab] = useState<Tab>('templates');
  const [collapsed, setCollapsed] = useState(false);

  // The toggle swaps for its counterpart, so keep focus on it (else it falls to the page)
  const panel = useRef<HTMLElement>(null);
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    panel.current?.querySelector<HTMLButtonElement>('button[data-panel-toggle]')?.focus();
  }, [collapsed]);
  const toggle = (next: boolean) => (e: MouseEvent<HTMLButtonElement>) => {
    refocus.current = document.activeElement === e.currentTarget;
    setCollapsed(next);
  };

  if (collapsed) {
    return (
      <aside ref={panel} aria-label="Templates and presets" className="relative h-full shrink-0 bg-ds-surface rounded-ds-card flex flex-col items-center px-[8px] pt-[16px] pb-[16px]">
        <IconButton
          data-panel-toggle
          variant="ghost"
          aria-label="Show templates and presets"
          aria-expanded={false}
          className={TOGGLE}
          icon={<IconPanelOpen className={ICON} />}
          onClick={toggle(false)}
        />
        {/* Account stays reachable in the rail; its menu opens up and over the canvas */}
        <div className="mt-auto flex">
          <AccountMenu menuClassName="absolute bottom-[54px] left-[10px]" origin="bottom-left" />
        </div>
      </aside>
    );
  }

  return (
    <aside
      ref={panel}
      aria-label="Templates and presets"
      className="relative w-(--ds-left-w) h-full shrink-0 bg-ds-surface rounded-ds-card flex flex-col"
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
          data-panel-toggle
          variant="ghost"
          aria-label="Hide templates and presets"
          aria-expanded={true}
          className={TOGGLE}
          icon={<IconPanelClose className={ICON} />}
          onClick={toggle(true)}
        />
      </div>
      <div className="flex-1 min-h-0 flex flex-col pl-[19px] pr-[15px]">
        {tab === 'templates' ? <TemplatesTab /> : <PresetsTab />}
      </div>

      {/* Account: bottom of the column, menu opening upward (avatar 30px + 16px bottom + 8px gap) */}
      <Divider className="my-0" />
      <div className="shrink-0 flex pl-[19px] pr-[15px] pt-[12px] pb-[16px]">
        <AccountMenu menuClassName="absolute bottom-[54px] left-[19px]" origin="bottom-left" />
      </div>
    </aside>
  );
}

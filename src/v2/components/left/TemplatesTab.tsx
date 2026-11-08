import { useStore } from '../../../store';
import { applyTemplate } from '../../templates/apply';
import { TemplateGallery } from './TemplateGallery';

export function TemplatesTab() {
  const activeTemplate = useStore((s) => s.activeTemplate);
  const uiTheme = useStore((s) => s.uiTheme);

  return (
    <div className="flex flex-col gap-[12px] flex-1 min-h-0">
      {/* Same rhythm as SidebarSection: title, 12px, controls 8px apart */}
      <p className="text-ds-title text-ds-fg-subtle">All templates</p>
      <TemplateGallery
        onPick={(t) => void applyTemplate(t, uiTheme)}
        selectedId={activeTemplate}
        gridClassName="grid-cols-2"
      />
    </div>
  );
}

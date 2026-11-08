import { useMemo, useState } from 'react';
import { useStore } from '../../../store';
import { SearchInput } from '../ui/primitives/SearchInput';
import { ChipGroup } from '../ui/complex/ChipGroup';
import { ThumbnailCard } from '../ui/complex/ThumbnailCard';
import { GROUP_BY_TEMPLATE, TEMPLATE_GROUPS, type TemplateGroup } from '../../templates/groups';
import { applyTemplate, V2_TEMPLATES } from '../../templates/apply';
import { useTemplateThumbnails } from '../../templates/thumbnails';

export function TemplatesTab() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<TemplateGroup>('all');
  const activeTemplate = useStore((s) => s.activeTemplate);
  const uiTheme = useStore((s) => s.uiTheme);
  const thumbs = useTemplateThumbnails(V2_TEMPLATES, uiTheme);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return V2_TEMPLATES.filter((t) =>
      (group === 'all' || GROUP_BY_TEMPLATE[t.id] === group) &&
      (!q || t.name.toLowerCase().includes(q))
    );
  }, [query, group]);

  return (
    <div className="flex flex-col gap-[12px] flex-1 min-h-0">
      {/* Same rhythm as SidebarSection: title, 12px, controls 8px apart */}
      <p className="text-ds-title text-ds-fg-subtle">All templates</p>
      <div className="flex flex-col gap-[8px]">
        <SearchInput value={query} onChange={setQuery} placeholder="Search templates" shortcut />
        <ChipGroup options={TEMPLATE_GROUPS} value={group} onChange={setGroup} aria-label="Template category" />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-[16px]">
        {visible.length > 0 ? (
          <div className="grid grid-cols-2 gap-[4px] p-px">
            {visible.map((t) => (
              <ThumbnailCard
                key={t.id}
                title={t.name}
                thumbnail={thumbs[t.id] ?? <div className="w-full h-full animate-pulse" />}
                selected={activeTemplate === t.id}
                onClick={() => void applyTemplate(t, uiTheme)}
              />
            ))}
          </div>
        ) : (
          <p className="pt-[16px] text-center text-ds-field text-ds-fg-subtle">No results</p>
        )}
      </div>
    </div>
  );
}

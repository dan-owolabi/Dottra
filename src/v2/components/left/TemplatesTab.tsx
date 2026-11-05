import { useMemo, useState } from 'react';
import { useStore } from '../../../store';
import { TEMPLATES, type Template } from '../../../store/slices/template';
import { SearchInput } from '../ui/primitives/SearchInput';
import { ChipGroup } from '../ui/complex/ChipGroup';
import { ThumbnailCard } from '../ui/complex/ThumbnailCard';
import { GROUP_BY_TEMPLATE, HIDDEN_TEMPLATES, TEMPLATE_GROUPS, type TemplateGroup } from '../../templates/groups';
import { useTemplateThumbnails } from '../../templates/thumbnails';
import { themeColours } from '../../templates/themeColors';

const V2_TEMPLATES: readonly Template[] = TEMPLATES.filter((t) => !HIDDEN_TEMPLATES.has(t.id));

export function TemplatesTab() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<TemplateGroup>('all');
  const activeTemplate = useStore((s) => s.activeTemplate);
  const loadTemplate = useStore((s) => s.loadTemplate);
  const activateAll = useStore((s) => s.activateAll);
  const convertToGrid = useStore((s) => s.convertToGrid);

  // v2 has no mask tools beyond All/Clear/Invert, so a template that ships with
  // no active cells would load as empty dots. Show it straight away instead:
  // text-mask templates rasterise their text, the rest activate every cell.
  const pick = (t: Template) => {
    loadTemplate(t.id);
    // Template colours follow the UI theme (the user can recolour afterwards); motion plays straight away
    useStore.setState({ ...themeColours(uiTheme, useStore.getState()), isPlaying: true });
    if (t.activateMask !== 'none') return;
    if (t.text?.mode === 'mask') void convertToGrid();
    else activateAll();
  };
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
                onClick={() => pick(t)}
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

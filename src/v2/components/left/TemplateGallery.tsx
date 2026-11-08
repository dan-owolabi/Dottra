import { useMemo, useState } from 'react';
import { useStore } from '../../../store';
import type { Template } from '../../../store/slices/template';
import { cn } from '../../design-system/cn';
import { SearchInput } from '../ui/primitives/SearchInput';
import { ChipGroup } from '../ui/complex/ChipGroup';
import { ThumbnailCard } from '../ui/complex/ThumbnailCard';
import { GROUP_BY_TEMPLATE, TEMPLATE_GROUPS, type TemplateGroup } from '../../templates/groups';
import { V2_TEMPLATES } from '../../templates/apply';
import { useTemplateThumbnails } from '../../templates/thumbnails';

interface TemplateGalleryProps {
  onPick: (template: Template) => void;
  /** Marked as chosen (the editor's current template) */
  selectedId?: string | null;
  /** The tiles' columns, sized to where it's shown */
  gridClassName: string;
}

/**
 * Search, group chips and template tiles: the editor's Templates tab, and the dashboard's
 * template picker. The tiles scroll inside; the search and chips stay put.
 */
export function TemplateGallery({ onPick, selectedId, gridClassName }: TemplateGalleryProps) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<TemplateGroup>('all');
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
    <>
      <div className="flex flex-col gap-[8px]">
        <SearchInput value={query} onChange={setQuery} placeholder="Search templates" shortcut />
        <ChipGroup options={TEMPLATE_GROUPS} value={group} onChange={setGroup} aria-label="Template category" />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-[16px]">
        {visible.length > 0 ? (
          <div className={cn("grid gap-[4px] p-px", gridClassName)}>
            {visible.map((t) => (
              <ThumbnailCard
                key={t.id}
                title={t.name}
                thumbnail={thumbs[t.id] ?? <div className="w-full h-full animate-pulse" />}
                selected={selectedId === t.id}
                onClick={() => onPick(t)}
              />
            ))}
          </div>
        ) : (
          <p className="pt-[16px] text-center text-ds-field text-ds-fg-subtle">No results</p>
        )}
      </div>
    </>
  );
}

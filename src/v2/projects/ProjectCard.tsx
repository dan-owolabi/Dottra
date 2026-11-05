import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { MenuItem } from '../components/ui/complex/MenuItem';
import { PopoverPanel } from '../components/ui/complex/Popover';
import { ThumbnailCard } from '../components/ui/complex/ThumbnailCard';
import { usePopover } from '../components/ui/hooks/usePopover';
import { IconButton } from '../components/ui/primitives/IconButton';
import { Input } from '../components/ui/primitives/Input';
import { IconDuplicate, IconMenuDots, IconRename } from '../components/icons';
import { projectUrl, type ProjectSummary } from './api';
import { editedAgo } from './relativeTime';

const ICON = "w-[14px] h-[14px]";

interface ProjectCardProps {
  project: ProjectSummary;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

/** A project on the dashboard: opens it on click; ⋯ for Rename, Duplicate, Delete */
export function ProjectCard({ project, onRename, onDuplicate, onDelete }: ProjectCardProps) {
  const { ref, open, toggle, close, stateClass } = usePopover();
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(project.name);
  const [confirming, setConfirming] = useState(false);
  const confirmTimer = useRef<number | undefined>(undefined);
  const cancelled = useRef(false);

  useEffect(() => () => window.clearTimeout(confirmTimer.current), []);

  const commitRename = () => {
    setRenaming(false);
    const next = draft.trim();
    if (!cancelled.current && next && next !== project.name) onRename(next);
  };

  // Two clicks, like everywhere else; the confirm state expires after 3s
  const requestDelete = () => {
    window.clearTimeout(confirmTimer.current);
    if (confirming) { setConfirming(false); close(); onDelete(); return; }
    setConfirming(true);
    confirmTimer.current = window.setTimeout(() => setConfirming(false), 3000);
  };

  return (
    <div ref={ref} className="relative">
      <ThumbnailCard
        thumbnail={project.thumbnail}
        title={project.name}
        meta={editedAgo(project.updatedAt)}
        onClick={() => { window.location.href = projectUrl(project.id); }}
        actionsOpen={open}
        actions={
          <IconButton
            size="sm"
            aria-label={`More for ${project.name}`}
            tooltip="More"
            aria-haspopup="menu"
            aria-expanded={open}
            icon={<IconMenuDots className={ICON} />}
            onClick={() => { if (!open) setConfirming(false); toggle(); }}
          />
        }
      />

      {/* Rename edits in place of the card's name */}
      {renaming && (
        <div className="absolute inset-x-[4px] bottom-[4px]">
          <Input
            autoFocus
            aria-label="Project name"
            maxLength={80}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') { cancelled.current = true; e.currentTarget.blur(); }
            }}
          />
        </div>
      )}

      <PopoverPanel
        aria-label={`${project.name} actions`}
        open={open}
        stateClass={stateClass}
        className="absolute top-[38px] right-[8px]"
        bodyClassName="w-[200px] p-[4px] gap-0"
      >
        <MenuItem icon={<IconRename className={ICON} />} onClick={() => { close(); cancelled.current = false; setDraft(project.name); setRenaming(true); }}>
          Rename
        </MenuItem>
        <MenuItem icon={<IconDuplicate className={ICON} />} onClick={() => { close(); onDuplicate(); }}>
          Duplicate
        </MenuItem>
        <MenuItem tone="danger" confirming={confirming} icon={<Trash2 className={ICON} strokeWidth={1.5} />} onClick={requestDelete}>
          {confirming ? 'Confirm delete' : 'Delete'}
        </MenuItem>
      </PopoverPanel>
    </div>
  );
}

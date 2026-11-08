import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { cn } from '../design-system/cn';
import { MenuItem } from '../components/ui/complex/MenuItem';
import { PopoverPanel } from '../components/ui/complex/Popover';
import { usePopover } from '../components/ui/hooks/usePopover';
import { IconButton } from '../components/ui/primitives/IconButton';
import { Input } from '../components/ui/primitives/Input';
import { IconDuplicate, IconMenuDots, IconRename } from '../components/icons';
import { projectUrl, type ProjectSummary } from './api';
import { registerPreview, setPreviewFeatured, setPreviewHover } from './livePreview';
import { editedAgo } from './relativeTime';

const ICON = "w-[14px] h-[14px]";

interface ProjectCardProps {
  project: ProjectSummary;
  onRename: (name: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** The latest edit: plays without a hover */
  featured?: boolean;
  /** Grid placement on the wall (spans) */
  className?: string;
}

/**
 * A tile on the projects wall: the design filling the tile (a still frame at rest, playing on
 * hover or focus; the skeleton fill until it's drawn), then its name and when it was edited.
 * Opens on click; ⋯ for Rename, Duplicate, Delete.
 */
export function ProjectCard({ project, onRename, onDuplicate, onDelete, featured = false, className }: ProjectCardProps) {
  const { ref, open, toggle, close, stateClass } = usePopover();
  const pictureRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(project.name);
  const [confirming, setConfirming] = useState(false);
  const confirmTimer = useRef<number | undefined>(undefined);
  const cancelled = useRef(false);

  useEffect(() => () => window.clearTimeout(confirmTimer.current), []);

  // The live preview draws straight into the canvas; nothing here re-renders for it
  useEffect(() => {
    if (!pictureRef.current || !canvasRef.current) return;
    return registerPreview(project.id, pictureRef.current, canvasRef.current);
  }, [project.id]);

  useEffect(() => {
    if (pictureRef.current) setPreviewFeatured(pictureRef.current, featured);
  }, [featured, project.id]);

  const hover = (on: boolean) => { if (pictureRef.current) setPreviewHover(pictureRef.current, on); };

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
    <div
      ref={ref}
      className={cn("group relative min-w-0", className)}
      onPointerEnter={() => hover(true)}
      onPointerLeave={() => hover(false)}
      onFocus={() => hover(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hover(false); }}
    >
      <button
        type="button"
        onClick={() => { window.location.href = projectUrl(project.id); }}
        className="flex flex-col gap-[6px] w-full h-full text-left rounded-ds-card outline-none cursor-pointer focus-visible:ring-1 focus-visible:ring-ds-accent"
      >
        <div ref={pictureRef} className="relative flex-1 min-h-0 w-full rounded-ds-card overflow-hidden bg-ds-control">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full opacity-0 transition-opacity duration-300 data-ready:opacity-100"
          />
        </div>
        <span className={cn("flex items-baseline gap-[8px] px-[4px] h-[18px] min-w-0", renaming && "invisible")}>
          <span className="flex-1 min-w-0 truncate text-ds-field text-ds-fg group-hover:text-ds-fg-strong transition-colors">
            {project.name}
          </span>
          <span className="shrink-0 text-ds-caption text-ds-fg-subtle">{editedAgo(project.updatedAt)}</span>
        </span>
      </button>

      <div className={cn("absolute top-[8px] right-[8px] transition-opacity", open ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100")}>
        <IconButton
          size="sm"
          aria-label={`More for ${project.name}`}
          tooltip="More"
          aria-haspopup="menu"
          aria-expanded={open}
          icon={<IconMenuDots className={ICON} />}
          onClick={() => { if (!open) setConfirming(false); toggle(); }}
        />
      </div>

      {/* Rename edits in place of the caption */}
      {renaming && (
        <div className="absolute inset-x-0 bottom-[-7px]">
          <Input
            autoFocus
            aria-label="Pattern name"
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

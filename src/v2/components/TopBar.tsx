import { useRef, useState, type MouseEvent } from 'react';
import { useProjectSession } from '../projects/session';
import { finishSaving, retrySaving } from '../projects/autosave';
import { patchProject, PROJECTS_URL } from '../projects/api';
import { ExportPanel } from './ExportPanel';
import { SharePopover } from './SharePopover';
import { PopoverPanel } from './ui/complex/Popover';
import { usePopover } from './ui/hooks/usePopover';
import { Button } from './ui/primitives/Button';
import { Divider } from './ui/primitives/Divider';
import { Input } from './ui/primitives/Input';
import { IconChevronRight, IconExportButton, IconFolder, IconShare } from './icons';
import { Logo } from './brand/Logo';

const ICON = "w-[14px] h-[14px]";
// Popovers drop below their button, right edges aligned
const BELOW = "absolute top-[calc(100%+8px)] right-0";

/** Back to the dashboard, after the last changes are saved */
async function leaveToProjects(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  await finishSaving();
  window.location.href = PROJECTS_URL;
}

/** The project name; click to rename (Enter or leaving the field saves, Escape cancels) */
function ProjectName() {
  const id = useProjectSession((s) => s.id);
  const name = useProjectSession((s) => s.name);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [failed, setFailed] = useState(false);
  const cancelled = useRef(false);

  const commit = async () => {
    setEditing(false);
    const next = draft.trim();
    if (cancelled.current || !id || !next || next === name) return;
    const { setName } = useProjectSession.getState();
    setName(next);
    setFailed(false);
    try {
      await patchProject(id, { name: next });
    } catch {
      setName(name);
      setFailed(true);
    }
  };

  if (editing) {
    return (
      <Input
        autoFocus
        aria-label="Project name"
        maxLength={80}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') { cancelled.current = true; e.currentTarget.blur(); }
        }}
        className="w-[240px]"
      />
    );
  }

  return (
    <div className="flex items-center gap-[8px] min-w-0">
      <button
        type="button"
        data-tooltip="Rename"
        onClick={() => { cancelled.current = false; setDraft(name); setEditing(true); }}
        className="min-w-0 max-w-[320px] truncate rounded-ds-control px-[8px] h-(--ds-control-h) text-ds-field text-ds-fg hover:bg-ds-control transition-colors cursor-text"
      >
        {name}
      </button>
      {failed && <p role="alert" className="text-ds-value text-ds-danger shrink-0">Name not saved</p>}
    </div>
  );
}

/** Saving / Saved / Not saved, quietly; Retry only when it needs you */
function SaveStatus() {
  const saveState = useProjectSession((s) => s.saveState);
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-[6px]">
      {saveState === 'error' ? (
        <>
          <span className="text-ds-value text-ds-danger">Not saved</span>
          <Button size="sm" variant="ghost" onClick={retrySaving}>Retry</Button>
        </>
      ) : (
        <span className="text-ds-value text-ds-fg-subtle">{saveState === 'saved' ? 'Saved' : 'Saving'}</span>
      )}
    </div>
  );
}

function ShareButton() {
  const { ref, open, toggle, stateClass } = usePopover();
  return (
    <div ref={ref} className="relative">
      <Button aria-haspopup="dialog" aria-expanded={open} icon={<IconShare className={ICON} />} onClick={toggle}>
        Share
      </Button>
      <PopoverPanel aria-label="Share" open={open} stateClass={stateClass} className={BELOW}>
        <SharePopover open={open} />
      </PopoverPanel>
    </div>
  );
}

/** The long Export button from the design: fills the row beside Share, label left, chevron right */
function ExportButton() {
  const { ref, open, toggle, close, stateClass } = usePopover();
  return (
    <div ref={ref} className="relative flex-1 min-w-0">
      <Button variant="accent" aria-haspopup="dialog" aria-expanded={open} onClick={toggle} className="w-full justify-between px-[9px]">
        <span className="flex items-center gap-[6px]">
          <IconExportButton className={ICON} />
          Export
        </span>
        <IconChevronRight className={ICON} />
      </Button>
      {/* Stays mounted so it keeps its settings and both transitions play */}
      <div role="dialog" aria-label="Export" inert={!open} className={`t-dropdown ${BELOW} z-50 ${stateClass}`} data-origin="top-right">
        <ExportPanel onClose={close} />
      </div>
    </div>
  );
}

/** The editor's top row: where you are (wordmark, Projects, project name) and what you can do with it */
export function TopBar() {
  return (
    <header className="shrink-0 flex items-center gap-[10px] bg-ds-surface rounded-ds-card pl-[19px] pr-[15px] h-[48px]">
      <a href={PROJECTS_URL} onClick={leaveToProjects} className="shrink-0">
        <Logo className="h-[15px] w-auto" />
      </a>
      <Divider orientation="vertical" className="h-[16px] mx-[4px]" />
      <a
        href={PROJECTS_URL}
        onClick={leaveToProjects}
        className="flex items-center gap-[6px] shrink-0 rounded-ds-control px-[8px] h-(--ds-control-h) text-ds-field text-ds-fg-muted hover:text-ds-fg hover:bg-ds-control transition-colors"
      >
        <IconFolder className={ICON} />
        Projects
      </a>
      <Divider orientation="vertical" className="h-[16px] mx-[4px]" />
      <ProjectName />

      <div className="ml-auto flex items-center gap-[8px] shrink-0">
        <SaveStatus />

        {/* Share and Export keep the sidebar header's geometry they came from: together they span
            the sidebar's content column below them (its 19px and 15px insets), Export taking the rest */}
        <div className="flex items-center gap-[6px] w-[calc(var(--ds-sidebar-w)-34px)]">
          <ShareButton />
          <ExportButton />
        </div>
      </div>
    </header>
  );
}

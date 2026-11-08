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
import { useCompact } from '../hooks/useCompact';

const ICON = "w-[14px] h-[14px]";
// Popovers drop below their button, right edges aligned
const BELOW = "absolute top-[calc(100%+8px)] right-0";
// Phones: a popover can be taller than the screen below the bar, so it scrolls
const SCROLLS = "max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain rounded-ds-popover";

/** Back to the dashboard, after the last changes are saved */
async function leaveToProjects(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  await finishSaving();
  window.location.href = PROJECTS_URL;
}

/** The pattern name; click to rename (Enter or leaving the field saves, Escape cancels) */
function ProjectName({ compact }: { compact: boolean }) {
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
        aria-label="Pattern name"
        maxLength={80}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') { cancelled.current = true; e.currentTarget.blur(); }
        }}
        className={compact ? "w-full" : "w-[240px]"}
      />
    );
  }

  return (
    <div className="flex items-center gap-[8px] min-w-0">
      <button
        type="button"
        data-tooltip="Rename"
        onClick={() => { cancelled.current = false; setDraft(name); setEditing(true); }}
        className={`min-w-0 ${compact ? "" : "max-w-[320px] "}truncate rounded-ds-control px-[8px] h-(--ds-control-h) text-ds-field text-ds-fg hover:bg-ds-control transition-colors cursor-text`}
      >
        {name}
      </button>
      {failed && <p role="alert" className="text-ds-value text-ds-danger shrink-0">Name not saved</p>}
    </div>
  );
}

/** Saving / Saved / Not saved, quietly; Retry only when it needs you (phones: only then) */
function SaveStatus({ compact }: { compact: boolean }) {
  const saveState = useProjectSession((s) => s.saveState);
  if (compact && saveState !== 'error') return null;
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

/** Phones: icon only, and the popover lines up with the bar's right edge (not the button's) */
function ShareButton({ compact }: { compact: boolean }) {
  const { ref, open, toggle, stateClass } = usePopover();
  return (
    <div ref={ref} className={compact ? "flex" : "relative"}>
      <Button
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={compact ? "Share" : undefined}
        data-tooltip={compact ? "Share" : undefined}
        icon={<IconShare className={ICON} />}
        onClick={toggle}
        className={compact ? "px-[8px]" : undefined}
      >
        {compact ? null : 'Share'}
      </Button>
      <PopoverPanel aria-label="Share" open={open} stateClass={stateClass} className={BELOW} bodyClassName={compact ? SCROLLS : undefined}>
        <SharePopover open={open} />
      </PopoverPanel>
    </div>
  );
}

/** The long Export button from the design: fills the row beside Share, label left, chevron right (phones: just the label) */
function ExportButton({ compact }: { compact: boolean }) {
  const { ref, open, toggle, close, stateClass } = usePopover();
  return (
    <div ref={ref} className={compact ? "flex" : "relative flex-1 min-w-0"}>
      <Button data-tour="export" variant="accent" aria-haspopup="dialog" aria-expanded={open} onClick={toggle} className={compact ? "px-[10px]" : "w-full justify-between px-[9px]"}>
        <span className="flex items-center gap-[6px]">
          <IconExportButton className={ICON} />
          Export
        </span>
        {!compact && <IconChevronRight className={ICON} />}
      </Button>
      {/* Stays mounted so it keeps its settings and both transitions play */}
      <div role="dialog" aria-label="Export" inert={!open} className={`t-dropdown ${BELOW} z-50 ${stateClass}${compact ? ` ${SCROLLS}` : ''}`} data-origin="top-right">
        <ExportPanel onClose={close} />
      </div>
    </div>
  );
}

/**
 * The editor's top row: where you are (wordmark, Patterns, pattern name) and what you can do with
 * it. Phones: a Patterns icon, the name, then Share and Export; popovers open from the bar's edge.
 */
export function TopBar() {
  const compact = useCompact();

  if (compact) {
    return (
      <header className="relative shrink-0 flex items-center gap-[6px] bg-ds-surface rounded-ds-card pl-[6px] pr-[8px] h-[48px]">
        <a
          href={PROJECTS_URL}
          onClick={leaveToProjects}
          aria-label="Patterns"
          data-tooltip="Patterns"
          className="flex items-center justify-center shrink-0 w-(--ds-control-h) h-(--ds-control-h) rounded-ds-control text-ds-fg-muted hover:text-ds-fg hover:bg-ds-control transition-colors"
        >
          <IconFolder className="w-[16px] h-[16px]" />
        </a>
        <div className="flex-1 min-w-0 flex">
          <ProjectName compact />
        </div>
        <SaveStatus compact />
        <ShareButton compact />
        <ExportButton compact />
      </header>
    );
  }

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
        Patterns
      </a>
      <Divider orientation="vertical" className="h-[16px] mx-[4px]" />
      <ProjectName compact={false} />

      <div className="ml-auto flex items-center gap-[8px] shrink-0">
        <SaveStatus compact={false} />

        {/* Share and Export keep the sidebar header's geometry they came from: together they span
            the sidebar's content column below them (its 19px and 15px insets), Export taking the rest */}
        <div className="flex items-center gap-[6px] w-[calc(var(--ds-sidebar-w)-34px)]">
          <ShareButton compact={false} />
          <ExportButton compact={false} />
        </div>
      </div>
    </header>
  );
}

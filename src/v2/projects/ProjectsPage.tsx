import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../../store';
import { ApiError } from '../cloud/api';
import { TooltipLayer } from '../components/ui/complex/Tooltip';
import { Button } from '../components/ui/primitives/Button';
import { AccountMenu } from '../components/auth/AccountMenu';
import { LogoMark } from '../components/brand/Logo';
import { deleteProject, duplicateProject, listProjects, NEW_PROJECT_URL, patchProject, PROJECTS_URL, type ProjectSummary } from './api';
import { EmptyState } from './EmptyState';
import { ProjectCard } from './ProjectCard';
import { ProjectsRail } from './ProjectsRail';

type State = 'loading' | 'ready' | 'error';

const newProject = () => { window.location.href = NEW_PROJECT_URL; };
const PLUS = <Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />;

/** One tile shape, except the latest edit: a 2×2 feature (one column, no span, on narrow screens) */
const FEATURE = "min-[520px]:col-span-2 min-[520px]:row-span-2";

/**
 * /projects: every pattern you've made as a wall of live tiles, newest edit first, in a panel
 * beside a slim rail (All patterns, New pattern, Profile, Sign out, the avatar at the bottom).
 * The panel's header keeps "New pattern" in view while the wall scrolls.
 */
export function ProjectsPage() {
  const uiTheme = useStore((s) => s.uiTheme);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [state, setState] = useState<State>('loading');
  const [attempt, setAttempt] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    listProjects().then(
      (list) => { if (current) { setProjects(list); setState('ready'); } },
      () => { if (current) setState('error'); },
    );
    return () => { current = false; };
  }, [attempt]);

  const update = (id: string, change: (p: ProjectSummary) => ProjectSummary) =>
    setProjects((list) => list.map((p) => (p.id === id ? change(p) : p)));

  // Rename shows at once and is undone if it doesn't save
  const rename = async (project: ProjectSummary, name: string) => {
    setActionError(null);
    update(project.id, (p) => ({ ...p, name }));
    try {
      const saved = await patchProject(project.id, { name });
      update(project.id, () => saved);
    } catch {
      update(project.id, () => project);
      setActionError('Name not saved');
    }
  };

  const duplicate = async (project: ProjectSummary) => {
    setActionError(null);
    try {
      const copy = await duplicateProject(project.id);
      setProjects((list) => [copy, ...list]);
    } catch {
      setActionError('Pattern not duplicated');
    }
  };

  // Delete disappears at once and comes back if the server refuses
  const remove = async (project: ProjectSummary) => {
    setActionError(null);
    const index = projects.findIndex((p) => p.id === project.id);
    setProjects((list) => list.filter((p) => p.id !== project.id));
    try {
      await deleteProject(project.id);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return; // already gone
      setProjects((list) => [...list.slice(0, index), project, ...list.slice(index)]);
      setActionError('Pattern not deleted');
    }
  };

  const hasWall = state === 'ready' && projects.length > 0;

  return (
    <div data-theme={uiTheme} className="v2-root h-dvh w-full overflow-hidden p-[8px] pl-[60px] max-sm:pl-[8px] bg-ds-canvas text-ds-fg-strong">
      <ProjectsRail />

      {/* The content panel, inset from the window on every side (the rail is the left gap); it
          scrolls itself, and live previews load relative to it (data-preview-root) */}
      <div data-preview-root className="h-full overflow-y-auto flex flex-col bg-ds-surface rounded-ds-card border border-ds-hairline">
        {/* Stays at the top while the wall scrolls under it */}
        <header className="sticky top-0 z-10 flex items-center gap-[12px] shrink-0 h-[52px] pl-[16px] pr-[10px] bg-ds-surface border-b border-ds-hairline">
          {/* On phones the rail is hidden: the logo and the account menu live here */}
          <a href={PROJECTS_URL} aria-label="Dottra" className="sm:hidden flex shrink-0">
            <LogoMark className="h-[20px] w-[20px]" />
          </a>
          <h1 className="flex-1 min-w-0 truncate text-ds-heading text-ds-fg-strong">Patterns</h1>
          <Button variant="accent" icon={PLUS} onClick={newProject}>New pattern</Button>
          <div className="sm:hidden relative flex">
            <AccountMenu origin="top-right" menuClassName="absolute top-[calc(100%+8px)] right-0 z-20" />
          </div>
        </header>

        {actionError && <p role="alert" className="px-[16px] pt-[12px] text-ds-value text-ds-danger">{actionError}</p>}

        {hasWall ? (
          <main className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] auto-rows-[200px] grid-flow-dense gap-[8px] p-[8px]">
            {projects.map((p, i) => (
              <ProjectCard
                key={p.id}
                project={p}
                featured={i === 0}
              className={i === 0 ? FEATURE : undefined}
                onRename={(name) => void rename(p, name)}
                onDuplicate={() => void duplicate(p)}
                onDelete={() => void remove(p)}
              />
            ))}
          </main>
        ) : state === 'ready' ? (
          <EmptyState onNew={newProject} />
        ) : (
          <main className="flex-1 flex flex-col items-center justify-center gap-[12px] pb-[64px]">
            {state === 'loading' && <p className="text-ds-field text-ds-fg-subtle">Loading</p>}
            {state === 'error' && (
              <>
                <p className="text-ds-label text-ds-fg-muted">Patterns not loaded</p>
                <Button onClick={() => { setState('loading'); setAttempt((n) => n + 1); }}>Retry</Button>
              </>
            )}
          </main>
        )}
      </div>

      <TooltipLayer />
    </div>
  );
}

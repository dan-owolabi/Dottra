import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../../store';
import { ApiError } from '../cloud/api';
import { AccountMenu } from '../components/auth/AccountMenu';
import { TooltipLayer } from '../components/ui/complex/Tooltip';
import { Button } from '../components/ui/primitives/Button';
import { Divider } from '../components/ui/primitives/Divider';
import { IconFolder } from '../components/icons';
import { deleteProject, duplicateProject, listProjects, NEW_PROJECT_URL, patchProject, type ProjectSummary } from './api';
import { ProjectCard } from './ProjectCard';

type State = 'loading' | 'ready' | 'error';

const newProject = () => { window.location.href = NEW_PROJECT_URL; };

/** /projects: everything you've made, newest edit first. Two floating columns, like the editor. */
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
      setActionError('Project not duplicated');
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
      setActionError('Project not deleted');
    }
  };

  return (
    <div data-theme={uiTheme} className="v2-root flex gap-[8px] p-[8px] h-screen w-screen overflow-hidden bg-ds-canvas text-ds-fg-strong">
      <aside aria-label="Navigation" className="relative w-(--ds-left-w) h-full shrink-0 bg-ds-surface rounded-ds-card flex flex-col">
        <div className="flex items-center h-[34px] pl-[19px] pr-[15px] mt-[16px] mb-[17px] shrink-0">
          <p className="text-ds-label text-ds-fg-strong">GridMotion</p>
        </div>
        <nav className="flex-1 min-h-0 px-[11px]">
          <a
            href="/projects"
            aria-current="page"
            className="flex items-center gap-[8px] rounded-ds-control px-[8px] h-(--ds-control-h) text-ds-field text-ds-fg bg-ds-control-strong"
          >
            <IconFolder className="w-[14px] h-[14px] text-ds-fg-muted" />
            All projects
          </a>
        </nav>
        <Divider className="my-0" />
        <div className="shrink-0 flex pl-[19px] pr-[15px] pt-[12px] pb-[16px]">
          <AccountMenu menuClassName="absolute bottom-[54px] left-[19px]" origin="bottom-left" />
        </div>
      </aside>

      <main className="flex-1 min-w-0 h-full bg-ds-surface rounded-ds-card flex flex-col">
        <div className="flex items-center justify-between gap-[12px] px-[24px] pt-[20px] pb-[16px] shrink-0">
          <h1 className="text-ds-heading text-ds-fg-strong">All projects</h1>
          <Button variant="primary" icon={<Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />} onClick={newProject}>
            New project
          </Button>
        </div>

        {actionError && <p role="alert" className="px-[24px] pb-[8px] text-ds-value text-ds-danger">{actionError}</p>}

        <div className="flex-1 min-h-0 overflow-y-auto px-[20px] pb-[20px]">
          {state === 'ready' && projects.length > 0 && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-[8px]">
              {projects.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  onRename={(name) => void rename(p, name)}
                  onDuplicate={() => void duplicate(p)}
                  onDelete={() => void remove(p)}
                />
              ))}
            </div>
          )}

          <div className="flex flex-col items-center gap-[12px] pt-[96px]">
            {state === 'loading' && <p className="text-ds-field text-ds-fg-subtle">Loading</p>}
            {state === 'ready' && projects.length === 0 && (
              <>
                <p className="text-ds-label text-ds-fg-muted">No projects</p>
                <Button variant="primary" icon={<Plus className="w-[14px] h-[14px]" strokeWidth={1.5} />} onClick={newProject}>
                  New project
                </Button>
              </>
            )}
            {state === 'error' && (
              <>
                <p className="text-ds-label text-ds-fg-muted">Projects not loaded</p>
                <Button onClick={() => { setState('loading'); setAttempt((n) => n + 1); }}>Retry</Button>
              </>
            )}
          </div>
        </div>
      </main>

      <TooltipLayer />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { designToState } from '../../store/design';
import { ApiError } from '../cloud/api';
import { decodeDesign } from '../cloud/designCodec';
import { Button } from '../components/ui/primitives/Button';
import AppV2 from '../AppV2';
import { captureThumbnail } from '../../components/export/thumbnail';
import { getProject, patchProject, PROJECTS_URL } from './api';
import { startAutosave } from './autosave';
import { useProjectSession } from './session';

type State = 'loading' | 'ready' | 'not_found' | 'error';

/** /p/<id>: loads the project into the editor, then saves it as it changes. */
export function ProjectEditor({ id }: { id: string }) {
  const uiTheme = useStore((s) => s.uiTheme);
  const [state, setState] = useState<State>('loading');
  const [attempt, setAttempt] = useState(0);
  const [hasThumbnail, setHasThumbnail] = useState(true);

  useEffect(() => {
    let current = true;
    getProject(id).then(
      (project) => {
        if (!current) return;
        const design = decodeDesign(project.data);
        if (!design) { setState('error'); return; }
        // Projects open playing, whatever they were saved as
        useStore.setState({ ...designToState(design), isPlaying: true });
        useProjectSession.getState().open(project.id, project.name);
        setHasThumbnail(!!project.thumbnail);
        setState('ready');
      },
      (e) => { if (current) setState(e instanceof ApiError && e.status === 404 ? 'not_found' : 'error'); },
    );
    return () => { current = false; };
  }, [id, attempt]);

  // The editor is mounted now: fit the design to the view (the canvas only fits on requests
  // made after it starts listening; child effects run first), then start saving changes
  useEffect(() => {
    if (state !== 'ready') return;
    useStore.setState({ viewportResetCount: useStore.getState().viewportResetCount + 1 });
    return startAutosave(id);
  }, [state, id]);

  // A new project (or one from a share link) has no thumbnail until its first save; a project
  // you only look at would never get one, so the dashboard card would stay blank. Send one now.
  useEffect(() => {
    if (state !== 'ready' || hasThumbnail) return;
    const thumbnail = captureThumbnail();
    if (thumbnail) void patchProject(id, { thumbnail }).then(() => setHasThumbnail(true), () => {});
  }, [state, hasThumbnail, id]);

  if (state === 'ready') return <AppV2 />;

  return (
    <div data-theme={uiTheme} className="v2-root h-screen w-screen bg-ds-canvas flex flex-col items-center justify-center gap-[12px]">
      {state === 'not_found' && (
        <>
          <p className="text-ds-label text-ds-fg-muted">Project not found</p>
          <Button onClick={() => { window.location.href = PROJECTS_URL; }}>Projects</Button>
        </>
      )}
      {state === 'error' && (
        <>
          <p className="text-ds-label text-ds-fg-muted">Project not loaded</p>
          <Button onClick={() => { setState('loading'); setAttempt((n) => n + 1); }}>Retry</Button>
        </>
      )}
    </div>
  );
}

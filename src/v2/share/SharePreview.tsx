import { useEffect, useState } from 'react';
import { CanvasPanel } from '../../components/canvas/CanvasPanel';
import { authClient } from '../../auth/client';
import { useStore } from '../../store';
import { CanvasToolbar } from '../components/CanvasToolbar';
import { TooltipLayer } from '../components/ui/complex/Tooltip';
import { Button } from '../components/ui/primitives/Button';
import { Logo } from '../components/brand/Logo';
import { fetchSharedDesign, openSharedDesign } from './sharedDesign';
import { editorUrlFor } from './paths';
import { PROJECTS_URL } from '../projects/api';

type State = 'loading' | 'ready' | 'not_found' | 'error';

/**
 * /s/<id>: a shared design, playing, for anyone with the link. Read-only: "Sign in to edit" /
 * "Open in editor" makes the viewer their own project from it (/new?s=<id>).
 */
export function SharePreview({ id }: { id: string }) {
  const uiTheme = useStore((s) => s.uiTheme);
  const { data: session, isPending } = authClient.useSession();
  const [state, setState] = useState<State>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void fetchSharedDesign(id).then((design) => {
      if (!current) return;
      if (typeof design === 'object') {
        openSharedDesign(design);
        setState('ready');
      } else {
        setState(design);
      }
    });
    return () => { current = false; };
  }, [id, attempt]);

  const retry = () => { setState('loading'); setAttempt((n) => n + 1); };

  // The canvas mounts in the same commit as 'ready' and only fits on requests made after it
  // starts listening; child effects run first, so asking here fits the design to the view.
  useEffect(() => {
    if (state !== 'ready') return;
    const { viewportResetCount } = useStore.getState();
    useStore.setState({ viewportResetCount: viewportResetCount + 1 });
  }, [state]);

  return (
    <div data-theme={uiTheme} className="v2-root flex flex-col gap-[8px] p-[8px] h-screen w-screen overflow-hidden bg-ds-canvas text-ds-fg-strong">
      <header className="shrink-0 flex items-center justify-between gap-[12px] bg-ds-surface rounded-ds-card pl-[19px] pr-[8px] py-[8px]">
        <Logo className="h-[15px] w-auto" />
        {state === 'ready' && !isPending && (
          <Button variant="accent" onClick={() => { window.location.href = editorUrlFor(id); }}>
            {session ? 'Open in editor' : 'Sign in to edit'}
          </Button>
        )}
      </header>

      <div className="flex-1 min-h-0 relative flex rounded-ds-card overflow-hidden">
        {state === 'ready' ? (
          <CanvasPanel variant="v2" readOnly toolbar={(vp) => <CanvasToolbar vp={vp} />} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-[12px]">
            {state === 'not_found' && (
              <>
                <p className="text-ds-label text-ds-fg-muted">Link not found</p>
                <Button onClick={() => { window.location.href = PROJECTS_URL; }}>Open Dottra</Button>
              </>
            )}
            {state === 'error' && (
              <>
                <p className="text-ds-label text-ds-fg-muted">Couldn't load this design</p>
                <Button onClick={retry}>Retry</Button>
              </>
            )}
          </div>
        )}
      </div>

      <TooltipLayer />
    </div>
  );
}

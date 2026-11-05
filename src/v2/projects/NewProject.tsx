import { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { captureDesign, type Design } from '../../store/design';
import { applySharePayload, isUsableSharePayload } from '../../store/shareApply';
import { decodeSharePayload } from '../../core/share';
import { encodeDesign } from '../cloud/designCodec';
import { fetchSharedDesign } from '../share/sharedDesign';
import { Button } from '../components/ui/primitives/Button';
import { createProject, projectUrl, PROJECTS_URL } from './api';
import { defaultDesign } from './defaultDesign';

/** The design a new project starts from: a share link's (?s=<id>), a legacy ?share= link's, or the default */
async function startingDesign(): Promise<Design> {
  const params = new URLSearchParams(window.location.search);
  const shareId = params.get('s');
  const legacy = params.get('share');
  const shared = shareId ? await fetchSharedDesign(shareId) : legacy ? decodeSharePayload(legacy) : null;
  if (shared && typeof shared === 'object' && isUsableSharePayload(shared)) {
    // A share holds only part of the editor state; the rest comes from the store's defaults
    applySharePayload(shared);
    return captureDesign(useStore.getState());
  }
  return defaultDesign();
}

// StrictMode runs effects twice in dev: one creation per page load, not two projects
let creating: Promise<string> | null = null;

/** /new: makes a project and opens it. Replaces itself in history, so Back skips it. */
export function NewProject() {
  const uiTheme = useStore((s) => s.uiTheme);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    creating ??= startingDesign().then((design) => createProject({ data: encodeDesign(design) })).then((p) => p.id);
    creating.then(
      (id) => window.location.replace(projectUrl(id)),
      () => { creating = null; setFailed(true); },
    );
  }, []);

  return (
    <div data-theme={uiTheme} className="v2-root h-screen w-screen bg-ds-canvas flex flex-col items-center justify-center gap-[12px]">
      {failed && (
        <>
          <p className="text-ds-label text-ds-fg-muted">Project not created</p>
          <div className="flex gap-[8px]">
            <Button onClick={() => window.location.reload()}>Retry</Button>
            <Button variant="ghost" onClick={() => { window.location.href = PROJECTS_URL; }}>Projects</Button>
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { captureDesign, type Design } from '../../store/design';
import { applySharePayload, isUsableSharePayload } from '../../store/shareApply';
import { decodeSharePayload } from '../../core/share';
import { encodeDesign } from '../cloud/designCodec';
import { fetchSharedDesign } from '../share/sharedDesign';
import { Button } from '../components/ui/primitives/Button';
import { applyTemplate, findTemplate } from '../templates/apply';
import { createProject, projectUrl, PROJECTS_URL } from './api';
import { defaultDesign } from './defaultDesign';

/**
 * What a new pattern starts from: a share link's design (?s=<id>, or a legacy ?share=), a
 * template's (?template=<id>, named after it), or the default
 */
async function startingDesign(): Promise<{ design: Design; name?: string }> {
  const params = new URLSearchParams(window.location.search);
  const shareId = params.get('s');
  const legacy = params.get('share');
  const shared = shareId ? await fetchSharedDesign(shareId) : legacy ? decodeSharePayload(legacy) : null;
  if (shared && typeof shared === 'object' && isUsableSharePayload(shared)) {
    // A share holds only part of the editor state; the rest comes from the store's defaults
    applySharePayload(shared);
    return { design: captureDesign(useStore.getState()) };
  }
  const template = findTemplate(params.get('template'));
  if (template) {
    await applyTemplate(template, useStore.getState().uiTheme);
    return { design: captureDesign(useStore.getState()), name: template.name };
  }
  return { design: defaultDesign() };
}

// StrictMode runs effects twice in dev: one creation per page load, not two projects
let creating: Promise<string> | null = null;

/** /new: makes a pattern and opens it. Replaces itself in history, so Back skips it. */
export function NewProject() {
  const uiTheme = useStore((s) => s.uiTheme);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    creating ??= startingDesign()
      .then(({ design, name }) => createProject({ name, data: encodeDesign(design) }))
      .then((p) => p.id);
    creating.then(
      (id) => window.location.replace(projectUrl(id)),
      () => { creating = null; setFailed(true); },
    );
  }, []);

  return (
    <div data-theme={uiTheme} className="v2-root h-screen w-screen bg-ds-canvas flex flex-col items-center justify-center gap-[12px]">
      {failed && (
        <>
          <p className="text-ds-label text-ds-fg-muted">Pattern not created</p>
          <div className="flex gap-[8px]">
            <Button onClick={() => window.location.reload()}>Retry</Button>
            <Button variant="ghost" onClick={() => { window.location.href = PROJECTS_URL; }}>Patterns</Button>
          </div>
        </>
      )}
    </div>
  );
}

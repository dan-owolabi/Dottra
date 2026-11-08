import { useState } from 'react';
import { useStore } from '../../store';
import { decodeSharePayload, encodeSharePayload } from '../../core/share';
import { createShareLink } from '../share/sharedDesign';
import { shareUrl } from '../share/paths';
import { Button } from './ui/primitives/Button';
import { CopyButton } from './ui/primitives/CopyButton';

type LinkState = { kind: 'idle' } | { kind: 'creating' } | { kind: 'ready'; url: string } | { kind: 'failed' };

/**
 * Contents of the Share popover. "Create link" saves a snapshot of the design under a short
 * /s/<id> link that anyone can open. Each opening starts fresh, since the design may have
 * changed since the last link.
 */
export function SharePopover({ open }: { open: boolean }) {
  const [link, setLink] = useState<LinkState>({ kind: 'idle' });

  // Reset on each opening, during render (React's pattern for state that follows a prop)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setLink({ kind: 'idle' });
  }

  const create = async () => {
    setLink({ kind: 'creating' });
    try {
      setLink({ kind: 'ready', url: shareUrl(await createShareLink()) });
    } catch {
      setLink({ kind: 'failed' });
    }
  };

  const currentJson = () => JSON.stringify(decodeSharePayload(encodeSharePayload(useStore.getState())), null, 2);

  return (
    <>
      <div className="flex flex-col gap-[2px] px-[2px]">
        <p className="text-ds-label text-ds-popover-fg">Share Pattern</p>
        <p className="text-ds-value text-ds-popover-fg-muted">Anyone with the link can view this version.</p>
      </div>

      {link.kind === 'ready' && (
        <div className="rounded-ds-control bg-ds-popover-control px-[8px] py-[7px]">
          <p className="text-ds-value text-ds-popover-fg-muted truncate" title={link.url}>{link.url}</p>
        </div>
      )}

      {link.kind === 'failed' && <p role="alert" className="text-ds-value text-ds-popover-danger px-[2px]">Link not created</p>}

      <div className="flex gap-[6px]">
        {link.kind === 'ready' ? (
          <CopyButton variant="accent" className="flex-1" getText={() => link.url}>Copy Link</CopyButton>
        ) : (
          <Button variant="accent" className="flex-1" disabled={link.kind === 'creating'} onClick={create}>
            {link.kind === 'creating' ? 'Creating Link' : 'Create Link'}
          </Button>
        )}
        <CopyButton className="flex-1" getText={currentJson}>Copy JSON</CopyButton>
      </div>
    </>
  );
}

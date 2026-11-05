import { useMemo } from 'react';
import { useStore } from '../../store';
import { buildShareUrl, decodeSharePayload, encodeSharePayload, SHARE_URL_MAX_CHARS } from '../../core/share';
import { CopyButton } from './ui/primitives/CopyButton';

/** Contents of the Share popover. Encodes the design when the popover opens. */
export function SharePopover({ open }: { open: boolean }) {
  // Snapshot on open; the copy buttons re-encode at click time so they're never stale
  const url = useMemo(() => (open ? buildShareUrl(encodeSharePayload(useStore.getState())) : ''), [open]);
  const tooLong = url.length > SHARE_URL_MAX_CHARS;

  const currentUrl = () => buildShareUrl(encodeSharePayload(useStore.getState()));
  const currentJson = () => JSON.stringify(decodeSharePayload(encodeSharePayload(useStore.getState())), null, 2);

  return (
    <>
      <div className="rounded-ds-control bg-ds-popover-control px-[8px] py-[7px]">
        <p className="text-ds-value text-ds-popover-fg-muted truncate" title={url}>{url}</p>
      </div>

      {tooLong && <p className="text-ds-value text-ds-popover-danger px-[2px]">Link too long. Copy JSON.</p>}

      <div className="flex gap-[6px]">
        <CopyButton variant="accent" className="flex-1" disabled={tooLong} getText={currentUrl}>Copy link</CopyButton>
        <CopyButton className="flex-1" getText={currentJson}>Copy JSON</CopyButton>
      </div>
    </>
  );
}

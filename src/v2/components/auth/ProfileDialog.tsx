import { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { authClient, type SessionUser } from '../../../auth/client';
import { cn } from '../../design-system/cn';
import { Field } from '../ui/layout/Field';
import { Avatar } from '../ui/primitives/Avatar';
import { Button } from '../ui/primitives/Button';
import { Divider } from '../ui/primitives/Divider';
import { IconButton } from '../ui/primitives/IconButton';
import { Input } from '../ui/primitives/Input';

const PROVIDERS: Record<string, string> = { google: 'Google', credential: 'Email' };

/**
 * The signed-in person: who they are, how they sign in, and deleting the account.
 * A dialog over the editor rather than a page: designs aren't saved automatically, so leaving
 * the editor would lose unsaved work. Native <dialog>: focus stays inside, Escape closes.
 */
export function ProfileDialog({ user, open, onClose }: { user: SessionUser; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [signIn, setSignIn] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const confirmTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(confirmTimer.current), []);

  // Open and close the native dialog with the prop; fetch how they sign in on opening
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      void authClient.listAccounts().then(({ data }) => {
        setSignIn((data ?? []).map((a) => PROVIDERS[a.providerId] ?? a.providerId).join(', '));
      });
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  const close = () => {
    window.clearTimeout(confirmTimer.current);
    setConfirming(false);
    setFailed(false);
    onClose();
  };

  // Two clicks, like deleting a preset; the confirm state expires after 3s
  const deleteAccount = async () => {
    window.clearTimeout(confirmTimer.current);
    if (!confirming) {
      setConfirming(true);
      confirmTimer.current = window.setTimeout(() => setConfirming(false), 3000);
      return;
    }
    setBusy(true);
    const { error } = await authClient.deleteUser();
    setBusy(false);
    setConfirming(false);
    // Success ends the session, and the sign-in page replaces the editor
    if (error) setFailed(true);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="profile-title"
      // Escape closes the native dialog; keep React's state in step
      onClose={close}
      className="fixed inset-0 m-0 p-0 w-screen h-screen max-w-none max-h-none border-0 bg-transparent backdrop:bg-transparent"
    >
      {/* The scrim is drawn here rather than with ::backdrop so it can use a ds token */}
      <div className="absolute inset-0 bg-ds-popover/40" onClick={close} />

      {open && (
        <div className="ds-enter relative mx-auto mt-[12vh] w-[400px] max-w-[calc(100vw-32px)] bg-ds-surface rounded-ds-card p-[24px] flex flex-col gap-[20px]">
          <div className="flex items-center justify-between">
            <h2 id="profile-title" className="text-ds-heading text-ds-fg-strong">Profile</h2>
            <IconButton variant="ghost" aria-label="Close" icon={<X className="w-[14px] h-[14px]" strokeWidth={1.5} />} onClick={close} />
          </div>

          <div className="flex items-center gap-[12px] min-w-0">
            <Avatar size="lg" seed={user.id} />
            <div className="flex flex-col gap-[2px] min-w-0">
              {user.name && <p className="text-ds-label text-ds-fg-strong truncate">{user.name}</p>}
              <p className="text-ds-value text-ds-fg-muted truncate">{user.email}</p>
            </div>
          </div>

          <Field label="Sign-in">
            <Input readOnly aria-label="Sign-in" value={signIn} />
          </Field>

          <Divider className="my-0" />

          <div className="flex flex-col gap-[8px]">
            <Button
              disabled={busy}
              onClick={deleteAccount}
              icon={<Trash2 className="w-[14px] h-[14px]" strokeWidth={1.5} />}
              className={cn("self-start", confirming && "bg-ds-danger text-ds-on-accent hover:bg-ds-danger")}
            >
              {confirming ? 'Confirm delete account' : 'Delete account'}
            </Button>
            {failed && <p role="alert" className="text-ds-value text-ds-danger">Account not deleted. Sign in again, then retry.</p>}
          </div>
        </div>
      )}
    </dialog>
  );
}

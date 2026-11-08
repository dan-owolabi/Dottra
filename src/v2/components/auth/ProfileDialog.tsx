import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import { authClient, type SessionUser } from '../../../auth/client';
import { useEmailSignIn } from '../../../auth/emailSignIn';
import { cn } from '../../design-system/cn';
import { Field } from '../ui/layout/Field';
import { FieldGroup } from '../ui/layout/FieldGroup';
import { Avatar } from '../ui/primitives/Avatar';
import { Button } from '../ui/primitives/Button';
import { Divider } from '../ui/primitives/Divider';
import { IconButton } from '../ui/primitives/IconButton';
import { Input } from '../ui/primitives/Input';
import { MIN_PASSWORD } from './passwordStrength';
import { PasswordInput } from './PasswordInput';
import { StrengthMeter } from './StrengthMeter';

const PROVIDERS: Record<string, string> = { google: 'Google', credential: 'Email' };

/** Better Auth's errors for profile changes, in a few words */
function accountError(failure: { code?: string; status?: number }): string {
  if (failure.status === 429) return 'Too many tries. Wait a minute.';
  switch (failure.code) {
    case 'INVALID_PASSWORD': return 'Wrong current password.';
    case 'SESSION_EXPIRED': return 'Sign in again, then retry.';
    case 'PASSWORD_TOO_SHORT': return 'Use at least 8 characters.';
    case 'PASSWORD_TOO_LONG': return 'That password is too long.';
    case 'INVALID_EMAIL': return 'Enter a valid email.';
    default: return 'That didn’t work. Try again.';
  }
}

/** A caption under a field: what happened, or what went wrong */
function Status({ text, error }: { text: string | null; error?: boolean }) {
  if (!text) return null;
  return (
    <p role={error ? 'alert' : 'status'} className={cn("text-ds-caption px-[2px]", error ? "text-ds-danger" : "text-ds-fg-muted")}>
      {text}
    </p>
  );
}

/** Saves on Enter or when the field loses focus */
function NameField({ user }: { user: SessionUser }) {
  const [name, setName] = useState(user.name);
  const [failed, setFailed] = useState(false);

  const save = async () => {
    const next = name.trim();
    if (!next || next === user.name) { setName(user.name); return; }
    setFailed(false);
    const { error } = await authClient.updateUser({ name: next });
    if (error) { setFailed(true); setName(user.name); }
  };

  return (
    <Field label="Name">
      <FieldGroup orientation="vertical">
        <Input
          aria-label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
          onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
        <Status text={failed ? 'Name not saved.' : null} error />
      </FieldGroup>
    </Field>
  );
}

/** The link goes to the new address; the email changes when it's opened. Read-only while email is off. */
function EmailField({ user, canChange }: { user: SessionUser; canChange: boolean }) {
  const [editing, setEditing] = useState(false);
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const newEmail = next.trim();
    const { error: failure } = await authClient.changeEmail({ newEmail, callbackURL: window.location.pathname });
    setBusy(false);
    if (failure) { setError(accountError(failure)); return; }
    setSentTo(newEmail);
    setEditing(false);
    setNext('');
  };

  return (
    <Field label="Email">
      {editing ? (
        <form className="w-full" onSubmit={send}>
          <FieldGroup orientation="vertical">
            <Input aria-label="New email" placeholder="New email" type="email" required autoFocus autoComplete="email" value={next} onChange={(e) => setNext(e.target.value)} />
            <FieldGroup>
              <Button type="submit" className="flex-1" disabled={busy || next.trim().toLowerCase() === user.email}>Send link</Button>
              <Button type="button" variant="ghost" onClick={() => { setEditing(false); setError(null); setNext(''); }}>Cancel</Button>
            </FieldGroup>
            <Status text={error} error />
          </FieldGroup>
        </form>
      ) : (
        <FieldGroup orientation="vertical">
          <FieldGroup>
            <Input readOnly aria-label="Email" value={user.email} className="flex-1" />
            {canChange && <Button onClick={() => { setEditing(true); setSentTo(null); }}>Change</Button>}
          </FieldGroup>
          <Status text={sentTo && `Link sent to ${sentTo}`} />
        </FieldGroup>
      )}
    </Field>
  );
}

/**
 * Email accounts change their password here (other devices are signed out). Google-only
 * accounts add one through a reset link sent to their own address.
 */
function PasswordField({ user, hasPassword }: { user: SessionUser; hasPassword: boolean }) {
  const [editing, setEditing] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mismatch = confirm.length > 0 && confirm !== next;
  const canSave = !busy && current.length > 0 && next.length >= MIN_PASSWORD && confirm === next;

  const reset = () => { setEditing(false); setCurrent(''); setNext(''); setConfirm(''); setError(null); };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: failure } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
    setBusy(false);
    if (failure) { setError(accountError(failure)); return; }
    reset();
    setDone('Password changed. Other devices are signed out.');
  };

  const addPassword = async () => {
    setBusy(true);
    setError(null);
    const { error: failure } = await authClient.requestPasswordReset({ email: user.email, redirectTo: '/reset-password' });
    setBusy(false);
    if (failure) setError(accountError(failure));
    else setDone(`Link sent to ${user.email}`);
  };

  if (!hasPassword) {
    return (
      <Field label="Password">
        <FieldGroup orientation="vertical">
          <Button className="self-start" disabled={busy} onClick={addPassword}>Add password</Button>
          <Status text={done} />
          <Status text={error} error />
        </FieldGroup>
      </Field>
    );
  }

  return (
    <Field label="Password">
      {editing ? (
        <form className="w-full" onSubmit={save}>
          <FieldGroup orientation="vertical">
            <PasswordInput aria-label="Current password" placeholder="Current password" required autoFocus autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
            <PasswordInput aria-label="New password" placeholder="New password" required minLength={MIN_PASSWORD} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
            <StrengthMeter password={next} />
            <PasswordInput aria-label="Confirm password" placeholder="Confirm password" required autoComplete="new-password" error={mismatch} aria-invalid={mismatch} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            {mismatch && <Status text="Passwords don’t match" error />}
            <FieldGroup>
              <Button type="submit" className="flex-1" disabled={!canSave}>Save</Button>
              <Button type="button" variant="ghost" onClick={reset}>Cancel</Button>
            </FieldGroup>
            <Status text={error} error />
          </FieldGroup>
        </form>
      ) : (
        <FieldGroup orientation="vertical">
          <Button className="self-start" onClick={() => { setEditing(true); setDone(null); }}>Change password</Button>
          <Status text={done} />
        </FieldGroup>
      )}
    </Field>
  );
}

/**
 * The signed-in person: name, email, password, how they sign in, and deleting the account.
 * A dialog over the editor rather than a page, so open work stays put.
 * Native <dialog>: focus stays inside, Escape closes.
 */
export function ProfileDialog({ user, open, onClose }: { user: SessionUser; open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Changing email and adding or changing a password all send email
  const emailOn = useEmailSignIn() === true;
  const [providers, setProviders] = useState<string[] | null>(null);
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
      void authClient.listAccounts().then(({ data }) => setProviders((data ?? []).map((a) => a.providerId)));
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
        <div className="ds-enter relative mx-auto mt-[12vh] w-[400px] max-w-[calc(100vw-32px)] max-h-[76vh] overflow-y-auto bg-ds-surface rounded-ds-card p-[24px] flex flex-col gap-[20px]">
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

          <div className="flex flex-col gap-[12px]">
            <NameField user={user} />
            <EmailField user={user} canChange={emailOn} />
            {/* Waits for the accounts list: it decides between Change and Add */}
            {emailOn && providers && <PasswordField user={user} hasPassword={providers.includes('credential')} />}
            <Field label="Sign-in">
              <Input readOnly aria-label="Sign-in" value={(providers ?? []).map((p) => PROVIDERS[p] ?? p).join(', ')} />
            </Field>
          </div>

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

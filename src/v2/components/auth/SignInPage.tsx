import { useState } from 'react';
import { authClient } from '../../../auth/client';
import { useStore } from '../../../store';
import { Button } from '../ui/primitives/Button';
import { IconGoogle } from '../icons';

/** Where to land after sign-in: this page, minus any error from a failed attempt */
function returnUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete('error');
  return url.pathname + url.search;
}

/** Signed-out view of the editor. Google only for now (email + password needs Email Sending). */
export function SignInPage() {
  const uiTheme = useStore((s) => s.uiTheme);
  const [busy, setBusy] = useState(false);
  // Better Auth sends a failed Google sign-in back here with ?error=
  const [failed, setFailed] = useState(() => new URLSearchParams(window.location.search).has('error'));

  const google = async () => {
    setBusy(true);
    setFailed(false);
    const back = returnUrl();
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: back,
      errorCallbackURL: back + (back.includes('?') ? '&' : '?') + 'error=1',
    });
    // On success the browser is already on its way to Google
    if (error) { setBusy(false); setFailed(true); }
  };

  // Local dev only (the route 404s in production): a test account, no Google needed
  const testAccount = async () => {
    setBusy(true);
    const res = await fetch('/api/dev/test-sign-in', { method: 'POST' });
    if (res.ok) window.location.reload();
    else { setBusy(false); setFailed(true); }
  };

  return (
    <div data-theme={uiTheme} className="v2-root h-screen w-screen bg-ds-canvas flex items-center justify-center p-[16px]">
      <main className="w-full max-w-[320px] bg-ds-surface rounded-ds-card p-[24px] flex flex-col gap-[20px]">
        <h1 className="text-ds-heading text-ds-fg-strong">GridMotion</h1>
        <div className="flex flex-col gap-[8px]">
          <Button size="lg" variant="primary" icon={<IconGoogle className="w-[14px] h-[14px]" />} disabled={busy} onClick={google}>
            Continue with Google
          </Button>
          {import.meta.env.DEV && (
            <Button size="lg" variant="ghost" disabled={busy} onClick={testAccount}>
              Test account
            </Button>
          )}
        </div>
        {failed && <p role="alert" className="text-ds-value text-ds-danger">Sign-in failed</p>}
      </main>
    </div>
  );
}

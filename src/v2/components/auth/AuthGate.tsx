import { useEffect, useState, type ReactNode } from 'react';
import { authClient } from '../../../auth/client';
import { useStore } from '../../../store';
import { clearCloudPresets, switchToCloudPresets } from '../../cloud/presets';
import { SignInPage } from './SignInPage';

/**
 * The editor needs an account. While the session is checked this shows only the canvas
 * colour (no spinner: it's usually instant); signed out it shows the sign-in page.
 * Signing in moves presets to the account; signing out clears them from memory.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const uiTheme = useStore((s) => s.uiTheme);
  const userId = session?.user.id;
  // Better Auth re-checks the session after every sign-in or sign-up attempt, pending again
  // while signed out. Only the first check blanks the screen; later ones keep the sign-in page
  // mounted, so it keeps what it's showing ("Check your email", an error).
  const [checked, setChecked] = useState(false);
  if (!isPending && !checked) setChecked(true);

  useEffect(() => {
    if (userId) void switchToCloudPresets();
    else if (!isPending) clearCloudPresets();
  }, [userId, isPending]);

  if (isPending && !checked) return <div data-theme={uiTheme} className="v2-root h-screen w-screen bg-ds-canvas" />;
  if (!session) return <SignInPage />;
  return <>{children}</>;
}

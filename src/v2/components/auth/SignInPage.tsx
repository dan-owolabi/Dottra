import { useEffect, useRef, useState, type FormEvent } from 'react';
import { authClient } from '../../../auth/client';
import { useEmailSignIn } from '../../../auth/emailSignIn';
import { useStore } from '../../../store';
import { Button } from '../ui/primitives/Button';
import { Divider } from '../ui/primitives/Divider';
import { Input } from '../ui/primitives/Input';
import { IconGoogle, IconLetter, IconLockKeyhole, IconLockPassword, IconUser } from '../icons';
import { CodeInput, type CodeStatus } from './CodeInput';
import { GridBackdrop } from './GridBackdrop';
import { LogoMark } from '../brand/Logo';
import { MIN_PASSWORD } from './passwordStrength';
import { PasswordInput } from './PasswordInput';
import { StrengthMeter } from './StrengthMeter';

/** 'code': type the emailed code (new accounts). 'sent': a reset link is on its way. */
type Mode = 'signin' | 'signup' | 'forgot' | 'reset' | 'code' | 'sent';

const HEADING: Record<Mode, string> = {
  signin: 'Sign in to Dottra',
  signup: 'Create your account',
  forgot: 'Reset your password',
  reset: 'Choose a new password',
  code: 'Check your email',
  sent: 'Check your email',
};
const SUBMIT: Record<Exclude<Mode, 'code' | 'sent'>, string> = {
  signin: 'Sign in',
  signup: 'Create account',
  forgot: 'Send reset link',
  reset: 'Save password',
};

/** Seconds before a code or link can be sent again (the server allows 3 a minute) */
const RESEND_AFTER = 30;
const CODE_LENGTH = 6;
/** How long a wrong code stays in the boxes (shaking) before they clear for the next try */
const WRONG_CODE_MS = 600;
const EXPIRED = 'That link has expired. Send a new one.';

/** Where to land after sign-in: this page, minus any error from a failed attempt and the ?signup that opened it */
function returnUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete('error');
  url.searchParams.delete('signup');
  return url.pathname + url.search;
}

/** ?error= on arrival: an email link that expired or was used, or a failed Google sign-in */
function arrivalError(): string | null {
  const code = new URLSearchParams(window.location.search).get('error');
  if (!code) return null;
  if (['TOKEN_EXPIRED', 'INVALID_TOKEN', 'INVALID_USER', 'USER_NOT_FOUND'].includes(code)) {
    return 'That link has expired. Sign in to get a new one.';
  }
  return 'Google sign-in failed. Try again.';
}

/** Better Auth's errors, in a few words */
function emailError(failure: { code?: string; status?: number }): string {
  if (failure.status === 429) return 'Too many tries. Wait a minute, then try again.';
  switch (failure.code) {
    case 'EMAIL_PASSWORD_DISABLED':
    case 'EMAIL_PASSWORD_SIGN_UP_DISABLED':
      return 'Email sign-in isn’t available yet. Use Google.';
    case 'INVALID_EMAIL_OR_PASSWORD': return 'Wrong email or password.';
    case 'INVALID_EMAIL': return 'Enter a valid email.';
    case 'PASSWORD_TOO_SHORT': return 'Use at least 8 characters.';
    case 'PASSWORD_TOO_LONG': return 'That password is too long.';
    case 'INVALID_TOKEN': return EXPIRED;
    case 'INVALID_OTP': return 'Wrong code. Try again.';
    case 'OTP_EXPIRED': return 'That code has expired. Send a new one.';
    case 'TOO_MANY_ATTEMPTS': return 'Too many tries. Send a new code.';
    default: return 'That didn’t work. Try again.';
  }
}

/**
 * Signed-out view of the app: a card over a live Dottra field. Google, or email + password
 * sign-in and sign-up (switch at the bottom). Sign-up and unverified sign-ins end on "Check
 * your email" with a 6-digit code to type in; the right code confirms the address and signs in.
 * "Forgot password?" emails a reset link, which opens this page at /reset-password
 * (initialMode "reset").
 */
export function SignInPage({ initialMode = 'signin' }: { initialMode?: 'signin' | 'reset' }) {
  const uiTheme = useStore((s) => s.uiTheme);
  // Off in production until account emails can reach anyone: then the card is Google only
  const emailOn = useEmailSignIn();
  // A reset link arrives as /reset-password?token=…, or ?error=INVALID_TOKEN once used or expired
  const [token] = useState(() => initialMode === 'reset' ? new URLSearchParams(window.location.search).get('token') : null);
  // /projects?signup (the landing page's "Create account") opens on sign-up
  const [mode, setMode] = useState<Mode>(() => {
    if (initialMode === 'reset') return token ? 'reset' : 'forgot';
    return new URLSearchParams(window.location.search).has('signup') ? 'signup' : 'signin';
  });
  const [code, setCode] = useState('');
  const [codeStatus, setCodeStatus] = useState<CodeStatus>('idle');
  const clearCode = useRef<number | undefined>(undefined);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(() => initialMode === 'reset' ? (token ? null : EXPIRED) : arrivalError());
  const [notice, setNotice] = useState<string | null>(null);
  // Seconds until "Resend" works again
  const [wait, setWait] = useState(0);

  // The reset page's address holds the token: swap it for /projects, where signing in lands
  useEffect(() => {
    if (initialMode === 'reset') window.history.replaceState(null, '', '/projects');
  }, [initialMode]);

  useEffect(() => () => window.clearTimeout(clearCode.current), []);

  useEffect(() => {
    if (wait <= 0) return;
    const tick = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(tick);
  }, [wait]);

  // A new password is chosen with the meter and typed twice (sign-up and reset)
  const choosing = mode === 'signup' || mode === 'reset';
  const mismatch = choosing && confirm.length > 0 && confirm !== password;
  const canSubmit = !busy && (!choosing || (password.length >= MIN_PASSWORD && confirm === password));

  const goTo = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setConfirm('');
  };

  /** After a code or reset link goes out: its step, with Resend waiting a little */
  const resetCode = () => {
    window.clearTimeout(clearCode.current);
    setCode('');
    setCodeStatus('idle');
  };

  const showStep = (next: 'code' | 'sent') => {
    goTo(next);
    setPassword('');
    resetCode();
    setWait(RESEND_AFTER);
  };

  const sendCode = () => authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' });
  const sendReset = () => authClient.requestPasswordReset({ email, redirectTo: '/reset-password' });

  // The right code confirms the address and signs in; land where this sign-in was for.
  // A wrong one shakes, stays a moment, then clears for the next try.
  const verify = async (otp: string) => {
    if (busy || otp.length !== CODE_LENGTH) return;
    window.clearTimeout(clearCode.current);
    setBusy(true);
    setError(null);
    setCodeStatus('loading');
    const { error: failure } = await authClient.emailOtp.verifyEmail({ email, otp });
    if (!failure) {
      setCodeStatus('success');
      return window.location.replace(returnUrl());
    }
    setBusy(false);
    setCodeStatus('error');
    setError(emailError(failure));
    clearCode.current = window.setTimeout(() => { setCode(''); setCodeStatus('idle'); }, WRONG_CODE_MS);
  };

  // Typing again starts a fresh try
  const typeCode = (next: string) => {
    if (codeStatus === 'error') { window.clearTimeout(clearCode.current); setCodeStatus('idle'); }
    if (error) setError(null);
    setCode(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const callbackURL = returnUrl();

    if (mode === 'signin') {
      const { error: failure } = await authClient.signIn.email({ email, password, callbackURL });
      // Signed in: the gate shows the page this sign-in was for (without an old ?error=)
      if (!failure) return window.location.replace(callbackURL);
      // Not confirmed yet: send a code and ask for it
      if (failure.code === 'EMAIL_NOT_VERIFIED') {
        const { error: sendFailure } = await sendCode();
        setBusy(false);
        showStep('code');
        if (sendFailure) setError(emailError(sendFailure));
        return;
      }
      setBusy(false);
      setError(emailError(failure));
      return;
    }

    if (mode === 'signup') {
      const name = `${firstName.trim()} ${lastName.trim()}`.trim() || email.split('@')[0]!;
      const { error: failure } = await authClient.signUp.email({ name, email, password, callbackURL });
      setBusy(false);
      // The code is already on its way. A taken email answers the same (its owner gets an
      // email instead), so this can't be used to find out who has an account.
      if (failure) setError(emailError(failure));
      else showStep('code');
      return;
    }

    if (mode === 'forgot') {
      const { error: failure } = await sendReset();
      setBusy(false);
      if (failure) setError(emailError(failure));
      else showStep('sent');
      return;
    }

    if (mode === 'reset' && token) {
      const { error: failure } = await authClient.resetPassword({ newPassword: password, token });
      setBusy(false);
      if (failure?.code === 'INVALID_TOKEN') { goTo('forgot'); setError(EXPIRED); return; }
      if (failure) { setError(emailError(failure)); return; }
      goTo('signin');
      setPassword('');
      setNotice('Password changed. Sign in.');
    }
  };

  // A fresh code, or a fresh reset link
  const resend = async () => {
    setBusy(true);
    setError(null);
    const { error: failure } = await (mode === 'code' ? sendCode() : sendReset());
    setBusy(false);
    resetCode();
    if (failure) setError(emailError(failure));
    else setWait(RESEND_AFTER);
  };

  const google = async () => {
    setBusy(true);
    setError(null);
    const back = returnUrl();
    const { error: failure } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: back,
      errorCallbackURL: back + (back.includes('?') ? '&' : '?') + 'error=1',
    });
    // On success the browser is already on its way to Google
    if (failure) { setBusy(false); setError('Google sign-in failed. Try again.'); }
  };


  // Usually answered during the session check; until then, the same blank canvas as AuthGate
  if (emailOn === undefined) return <div data-theme={uiTheme} className="v2-root h-screen w-screen bg-ds-canvas" />;

  return (
    <div data-theme={uiTheme} className="v2-root relative min-h-screen w-screen overflow-hidden bg-ds-canvas flex items-center justify-center p-[16px]">
      {/* The app's own marks, moving through every background, fading out toward the edges */}
      <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_85%)]">
        <GridBackdrop theme={uiTheme} />
      </div>

      <main className="relative w-full max-w-[400px] bg-ds-surface rounded-ds-popover border border-ds-hairline px-[32px] pt-[32px] pb-[28px] flex flex-col items-center gap-[20px]">
        {mode === 'code' || mode === 'sent' ? (
          <div className="flex items-center justify-center w-[44px] h-[44px] rounded-ds-control bg-ds-control text-ds-fg-strong">
            <IconLetter className="w-[20px] h-[20px]" />
          </div>
        ) : (
          // The app icon: white mark on the accent, as in the brand files
          <div className="flex items-center justify-center w-[44px] h-[44px] rounded-ds-control bg-ds-accent">
            <LogoMark className="w-[26px] h-[26px] text-ds-on-accent" />
          </div>
        )}

        <div className="flex flex-col items-center gap-[6px] w-full">
          <h1 className="text-ds-heading text-ds-fg-strong text-center">{HEADING[mode]}</h1>
          {(mode === 'code' || mode === 'sent') && (
            <p className="text-ds-value text-ds-fg-muted text-center break-words max-w-full">
              {mode === 'code' ? 'Code sent to ' : 'Link sent to '}<span className="text-ds-fg-strong">{email}</span>
            </p>
          )}
        </div>

        {/* Google first, then the email form below it */}
        {(mode === 'signin' || mode === 'signup') && (
          <>
            <Button size="lg" className="w-full" icon={<IconGoogle className="w-[14px] h-[14px]" />} disabled={busy} onClick={google}>
              Continue with Google
            </Button>

            {emailOn && (
              <div className="w-full flex items-center gap-[10px]">
                <Divider className="my-0 flex-1 w-auto" />
                <span className="text-ds-caption text-ds-fg-subtle">or</span>
                <Divider className="my-0 flex-1 w-auto" />
              </div>
            )}
          </>
        )}

        {mode === 'code' && (
          <form className="w-full flex flex-col gap-[12px]" onSubmit={(e) => { e.preventDefault(); void verify(code); }}>
            {/* Six boxes; the sixth digit sends it, so Verify is only for an unchanged retry */}
            <CodeInput
              aria-label="6-digit code" length={CODE_LENGTH} autoFocus
              value={code} onChange={typeCode} onComplete={(otp) => void verify(otp)} status={codeStatus}
            />
            <Button type="submit" size="lg" variant="accent" className="w-full" disabled={busy || code.length !== CODE_LENGTH}>
              Verify
            </Button>
          </form>
        )}

        {mode === 'code' || mode === 'sent' ? (
          <Button size="lg" className="w-full" disabled={busy || wait > 0} onClick={resend}>
            {wait > 0 ? `Resend in ${wait}s` : 'Resend'}
          </Button>
        ) : emailOn && (
          <form className="w-full flex flex-col gap-[8px]" onSubmit={submit}>
            {mode === 'signup' && (
              <div className="grid grid-cols-2 gap-[8px]">
                <Input icon={<IconUser />} aria-label="First name" placeholder="First name" required autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="h-[36px]" />
                <Input icon={<IconUser />} aria-label="Last name" placeholder="Last name" required autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className="h-[36px]" />
              </div>
            )}
            {mode !== 'reset' && (
              <Input
                icon={<IconLetter />} aria-label="Email" placeholder="Email" type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} className="h-[36px]"
              />
            )}
            {mode !== 'forgot' && (
              <PasswordInput
                icon={<IconLockPassword />} aria-label={mode === 'reset' ? 'New password' : 'Password'}
                placeholder={mode === 'reset' ? 'New password' : 'Password'} required minLength={8}
                autoComplete={choosing ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)} className="h-[36px]"
              />
            )}
            {mode === 'signin' && (
              <button type="button" onClick={() => goTo('forgot')} className="self-end px-[2px] text-ds-caption text-ds-fg-muted hover:text-ds-fg-strong hover:underline cursor-pointer">
                Forgot password?
              </button>
            )}
            {choosing && <StrengthMeter password={password} />}
            {choosing && (
              <PasswordInput
                icon={<IconLockKeyhole />} aria-label="Confirm password" placeholder="Confirm password" required
                autoComplete="new-password" error={mismatch} aria-invalid={mismatch}
                value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-[36px]"
              />
            )}
            {mismatch && <p className="text-ds-caption text-ds-danger px-[2px]">Passwords don’t match</p>}
            <Button type="submit" size="lg" variant="accent" className="w-full mt-[4px]" disabled={!canSubmit}>
              {SUBMIT[mode]}
            </Button>
          </form>
        )}

        {error && <p role="alert" className="text-ds-value text-ds-danger text-center -mt-[4px]">{error}</p>}
        {notice && <p role="status" className="text-ds-value text-ds-fg-muted text-center -mt-[4px]">{notice}</p>}

        {!emailOn ? null : mode === 'signin' || mode === 'signup' ? (
          <p className="text-ds-value text-ds-fg-muted">
            {mode === 'signup' ? 'Have an account? ' : 'New to Dottra? '}
            <button type="button" onClick={() => goTo(mode === 'signup' ? 'signin' : 'signup')} className="text-ds-fg-strong font-medium hover:underline cursor-pointer">
              {mode === 'signup' ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        ) : (
          <button type="button" onClick={() => goTo('signin')} className="text-ds-value text-ds-fg-strong font-medium hover:underline cursor-pointer">
            Back to sign in
          </button>
        )}
      </main>
    </div>
  );
}

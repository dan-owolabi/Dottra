import { useEffect, useState } from 'react';

/**
 * Whether email + password sign-in is on (worker/email.ts emailSignIn). Production is Google-only
 * until account emails can reach anyone. Asked once as the app loads, alongside the session check,
 * so the answer is usually in before the sign-in page shows. If asking fails, assume on: the
 * server still refuses, and the page shows its message.
 */
let known: boolean | undefined;
const answer: Promise<boolean> = fetch('/api/config')
  .then((res) => res.json() as Promise<{ emailSignIn?: boolean }>)
  .then((config) => config.emailSignIn !== false)
  .catch(() => true)
  .then((on) => (known = on));

/** undefined until the answer arrives */
export function useEmailSignIn(): boolean | undefined {
  const [on, setOn] = useState(known);
  useEffect(() => {
    if (on !== undefined) return;
    let live = true;
    void answer.then((value) => { if (live) setOn(value); });
    return () => { live = false; };
  }, [on]);
  return on;
}

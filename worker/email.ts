import type { Env } from './env';
import type { Email } from './emails';

/**
 * Whether email + password sign-in (and every account email) is on. Production needs a Resend
 * key and a sender on a domain verified in Resend: Resend's test sender (@resend.dev) only
 * reaches the Resend account's owner, so anyone else signing up would never get their link.
 * Always on in local dev, where links print in the terminal without a key.
 */
export function emailSignIn(env: Env): boolean {
  if (env.ENVIRONMENT === 'development') return true;
  return !!env.RESEND_API_KEY && !/@resend\.dev>?$/i.test(env.EMAIL_FROM.trim());
}

/**
 * Sends one email through Resend's API (a single fetch, no SDK in the Worker bundle).
 *
 * Local dev without RESEND_API_KEY: nothing is sent; the recipient, subject and link are
 * printed in the dev server terminal instead, so every account flow works without Resend.
 * Failures are logged (status and Resend's message, never the key) and thrown, so Better Auth
 * logs them as a failed background task.
 */
export async function sendEmail(env: Env, to: string, email: Email): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (env.ENVIRONMENT === 'development') {
      console.log(`[email] to ${to}: ${email.subject}\n[email] link: ${email.link}`);
      return;
    }
    throw new Error('RESEND_API_KEY is not set');
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [to],
      ...(env.EMAIL_REPLY_TO && { reply_to: env.EMAIL_REPLY_TO }),
      subject: email.subject,
      html: email.html,
      text: email.text,
    }),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => null) as { message?: string } | null;
    console.error(`[email] Resend ${res.status}: ${detail?.message ?? res.statusText}`);
    throw new Error(`Resend responded ${res.status}`);
  }
}

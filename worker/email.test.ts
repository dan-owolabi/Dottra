import { afterEach, describe, expect, it, vi } from 'vitest';
import { emailSignIn, sendEmail } from './email';
import type { Env } from './env';

const EMAIL = { subject: 'Verify your email', html: '<p>hi</p>', text: 'hi', secret: 'https://dottra.app/x' };

/** Sends once with a stubbed fetch and returns the JSON body that went to Resend */
async function sentBody(env: Partial<Env>): Promise<Record<string, unknown>> {
  const fetch = vi.fn(async () => new Response('{"id":"1"}', { status: 200 }));
  vi.stubGlobal('fetch', fetch);
  await sendEmail({ ENVIRONMENT: 'production', RESEND_API_KEY: 'key', EMAIL_FROM: 'Dottra <hello@dottra.app>', ...env } as Env, 'ada@example.com', EMAIL);
  const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  return JSON.parse(init.body as string);
}

describe('sendEmail', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('replies go to EMAIL_REPLY_TO', async () => {
    const body = await sentBody({ EMAIL_REPLY_TO: 'getdottra@gmail.com' });
    expect(body.from).toBe('Dottra <hello@dottra.app>');
    expect(body.reply_to).toBe('getdottra@gmail.com');
    expect(body.to).toEqual(['ada@example.com']);
  });

  it('leaves reply_to out when it is not set', async () => {
    expect(await sentBody({})).not.toHaveProperty('reply_to');
  });
});

describe('emailSignIn', () => {
  const env = (vars: Partial<Env>) => ({ ENVIRONMENT: 'production', EMAIL_FROM: 'Dottra <onboarding@resend.dev>', ...vars }) as Env;

  it('is always on in local dev', () => {
    expect(emailSignIn(env({ ENVIRONMENT: 'development' }))).toBe(true);
  });

  it.each([
    ['no key', {}, false],
    ["Resend's test sender", { RESEND_API_KEY: 'key' }, false],
    ['test sender, bare address', { RESEND_API_KEY: 'key', EMAIL_FROM: 'onboarding@resend.dev' }, false],
    ['own domain, no key', { EMAIL_FROM: 'Dottra <hello@dottra.app>' }, false],
    ['key and own domain', { RESEND_API_KEY: 'key', EMAIL_FROM: 'Dottra <hello@dottra.app>' }, true],
  ])('production, %s', (_, vars, on) => {
    expect(emailSignIn(env(vars))).toBe(on);
  });
});

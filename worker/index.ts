import { Hono } from 'hono';
import { getAuth } from './auth';
import { emailSignIn } from './email';
import { withExecution } from './execution';
import { presets } from './presets';
import { shares } from './shares';
import { projects } from './projects';
import type { AppEnv } from './session';

/**
 * One Worker for the whole app. Static assets (the SPA) are served by Cloudflare directly;
 * only /api/* reaches this code (run_worker_first in wrangler.jsonc). Same origin, so no CORS.
 */
const app = new Hono<AppEnv>().basePath('/api');

app.get('/health', (c) => c.json({ ok: true }));

// What the signed-out page offers: Google always, email + password only once mail reaches anyone
app.get('/config', (c) => c.json({ emailSignIn: emailSignIn(c.env) }));

// Google and email sign-in, verification, resets, profile changes, sign-out, delete account.
// Run with the request's context so emails can finish after the response (worker/execution.ts).
app.on(['GET', 'POST'], '/auth/*', (c) => withExecution(c.executionCtx, () => getAuth(c.env).handler(c.req.raw)));

app.route('/presets', presets);
app.route('/shares', shares);
app.route('/projects', projects);

/**
 * Local dev only: sign in as a test account, so the signed-in flows can be checked without a
 * Google account. Off unless ENVIRONMENT is "development" (.dev.vars); production sets
 * "production" in wrangler.jsonc and has email + password disabled as well.
 * ?user=b signs in a second account, for checks across two users.
 */
app.post('/dev/test-sign-in', async (c) => {
  const { ENVIRONMENT, DEV_TEST_EMAIL, DEV_TEST_PASSWORD } = c.env;
  if (ENVIRONMENT !== 'development' || !DEV_TEST_EMAIL || !DEV_TEST_PASSWORD) return c.json({ error: 'not_found' }, 404);

  const second = c.req.query('user') === 'b';
  const email = second ? DEV_TEST_EMAIL.replace('@', '+b@') : DEV_TEST_EMAIL;
  const auth = getAuth(c.env);
  const headers = c.req.raw.headers;
  // Sign-in needs a verified email; the test accounts skip the link
  const markVerified = () => c.env.DB.prepare('UPDATE "user" SET "emailVerified" = 1 WHERE "email" = ?').bind(email).run();

  await markVerified();
  const signIn = await auth.api.signInEmail({ body: { email, password: DEV_TEST_PASSWORD }, headers, asResponse: true });
  if (signIn.ok) return signIn;
  // First time: create it, verify it, then sign in
  await auth.api.signUpEmail({ body: { email, password: DEV_TEST_PASSWORD, name: second ? 'Second Tester' : 'Test User' }, headers });
  await markVerified();
  return auth.api.signInEmail({ body: { email, password: DEV_TEST_PASSWORD }, headers, asResponse: true });
});

app.notFound((c) => c.json({ error: 'not_found' }, 404));

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'server_error' }, 500);
});

export default app;

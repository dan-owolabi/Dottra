import { Hono } from 'hono';
import { getAuth } from './auth';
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

// Google sign-in, session, sign-out, delete account
app.on(['GET', 'POST'], '/auth/*', (c) => getAuth(c.env).handler(c.req.raw));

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

  const signIn = await auth.api.signInEmail({ body: { email, password: DEV_TEST_PASSWORD }, headers, asResponse: true });
  if (signIn.ok) return signIn;
  return auth.api.signUpEmail({
    body: { email, password: DEV_TEST_PASSWORD, name: second ? 'Second Tester' : 'Test User' },
    headers,
    asResponse: true,
  });
});

app.notFound((c) => c.json({ error: 'not_found' }, 404));

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: 'server_error' }, 500);
});

export default app;

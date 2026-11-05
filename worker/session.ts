import { createMiddleware } from 'hono/factory';
import type { Env } from './env';
import { getAuth } from './auth';

export type AppEnv = {
  Bindings: Env;
  Variables: { userId: string };
};

/** 401 unless the request carries a valid session; sets c.var.userId */
export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const session = await getAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: 'unauthorized' }, 401);
  c.set('userId', session.user.id);
  await next();
});

/** 429 once a signed-in user exceeds the write budget (WRITE_LIMIT in wrangler.jsonc) */
export const limitWrites = createMiddleware<AppEnv>(async (c, next) => {
  const { success } = await c.env.WRITE_LIMIT.limit({ key: `write:${c.var.userId}` });
  if (!success) return c.json({ error: 'rate_limited' }, 429);
  await next();
});

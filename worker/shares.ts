import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { LIMITS, newShareId, SHARE_ID, shareInput } from './limits';
import { limitWrites, requireUser, type AppEnv } from './session';

export const shares = new Hono<AppEnv>()
  // Public: anyone with the link sees the design (read-only preview)
  .get('/:id', async (c) => {
    const id = c.req.param('id');
    if (!SHARE_ID.test(id)) return c.json({ error: 'not_found' }, 404);

    const client = c.req.header('cf-connecting-ip') ?? 'unknown';
    const { success } = await c.env.READ_LIMIT.limit({ key: `share-read:${client}` });
    if (!success) return c.json({ error: 'rate_limited' }, 429);

    const row = await c.env.DB.prepare('SELECT payload, created_at FROM share WHERE id = ?').bind(id).first<{ payload: string; created_at: number }>();
    if (!row) return c.json({ error: 'not_found' }, 404);
    // Shares never change, so browsers and Cloudflare's edge may cache them
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({ payload: row.payload, createdAt: row.created_at });
  })

  // Creating a link needs an account
  .post('/', requireUser, limitWrites,
    bodyLimit({ maxSize: LIMITS.bodyMax, onError: (c) => c.json({ error: 'too_large' }, 413) }),
    async (c) => {
      const parsed = shareInput.safeParse(await c.req.json().catch(() => null));
      if (!parsed.success) return c.json({ error: 'invalid', issues: parsed.error.issues.slice(0, 5) }, 400);

      const id = newShareId();
      await c.env.DB
        .prepare('INSERT INTO share (id, user_id, payload, created_at) VALUES (?, ?, ?, ?)')
        .bind(id, c.var.userId, parsed.data.payload, Date.now())
        .run();
      return c.json({ id }, 201);
    });

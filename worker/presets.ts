import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { LIMITS, presetImport, presetInput, type PresetInput } from './limits';
import { limitWrites, requireUser, type AppEnv } from './session';

type PresetRow = {
  id: string;
  name: string;
  category: string;
  data: string;
  thumbnail: string | null;
  created_at: number;
};

const toJson = (r: PresetRow) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  data: r.data,
  thumbnail: r.thumbnail ?? undefined,
  createdAt: r.created_at,
});

const tooLarge = bodyLimit({ maxSize: LIMITS.bodyMax, onError: (c) => c.json({ error: 'too_large' }, 413) });

/** Every query is scoped to the signed-in user: there is no way to name someone else's row */
export const presets = new Hono<AppEnv>()
  .use(requireUser)

  .get('/', async (c) => {
    const { results } = await c.env.DB
      .prepare('SELECT id, name, category, data, thumbnail, created_at FROM preset WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
      .bind(c.var.userId, LIMITS.presetsPerUser)
      .all<PresetRow>();
    return c.json({ presets: results.map(toJson) });
  })

  .post('/', limitWrites, tooLarge, async (c) => {
    const parsed = presetInput.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: 'invalid', issues: parsed.error.issues.slice(0, 5) }, 400);
    if (await countFor(c.env.DB, c.var.userId) >= LIMITS.presetsPerUser) return c.json({ error: 'preset_limit' }, 409);

    const row = rowFor(c.var.userId, parsed.data, Date.now());
    await insert(c.env.DB, [row]);
    return c.json({ preset: toJson(row) }, 201);
  })

  // First sign-in: move the presets saved in this browser into the account
  .post('/import', limitWrites, bodyLimit({ maxSize: LIMITS.importBodyMax, onError: (c) => c.json({ error: 'too_large' }, 413) }), async (c) => {
    const parsed = presetImport.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: 'invalid', issues: parsed.error.issues.slice(0, 5) }, 400);
    const room = LIMITS.presetsPerUser - await countFor(c.env.DB, c.var.userId);
    if (parsed.data.presets.length > room) return c.json({ error: 'preset_limit' }, 409);

    // Keep their order: older first, so newest-first listing matches what they saw
    const now = Date.now();
    const rows = parsed.data.presets.map((p, i) => rowFor(c.var.userId, p, now + i));
    await insert(c.env.DB, rows);
    return c.json({ presets: rows.map(toJson).reverse() }, 201);
  })

  .delete('/:id', limitWrites, async (c) => {
    const { meta } = await c.env.DB
      .prepare('DELETE FROM preset WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), c.var.userId)
      .run();
    // Someone else's id looks exactly like a missing one
    if (meta.changes === 0) return c.json({ error: 'not_found' }, 404);
    return c.body(null, 204);
  });

const rowFor = (userId: string, p: PresetInput, createdAt: number): PresetRow & { user_id: string } => ({
  id: crypto.randomUUID(),
  user_id: userId,
  name: p.name,
  category: p.category,
  data: p.data,
  thumbnail: p.thumbnail ?? null,
  created_at: createdAt,
});

async function countFor(db: D1Database, userId: string): Promise<number> {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM preset WHERE user_id = ?').bind(userId).first<{ n: number }>();
  return row?.n ?? 0;
}

async function insert(db: D1Database, rows: (PresetRow & { user_id: string })[]) {
  const stmt = db.prepare('INSERT INTO preset (id, user_id, name, category, data, thumbnail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  await db.batch(rows.map((r) => stmt.bind(r.id, r.user_id, r.name, r.category, r.data, r.thumbnail, r.created_at)));
}

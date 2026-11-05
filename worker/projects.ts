import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { createMiddleware } from 'hono/factory';
import { LIMITS, projectCreate, projectPatch } from './limits';
import { limitWrites, requireUser, type AppEnv } from './session';

type ProjectRow = {
  id: string;
  name: string;
  data?: string;
  thumbnail: string | null;
  created_at: number;
  updated_at: number;
};

const toJson = (r: ProjectRow) => ({
  id: r.id,
  name: r.name,
  ...(r.data !== undefined && { data: r.data }),
  thumbnail: r.thumbnail ?? undefined,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const tooLarge = bodyLimit({ maxSize: LIMITS.bodyMax, onError: (c) => c.json({ error: 'too_large' }, 413) });

/** Autosaves come more often than other writes, so they have their own budget */
const limitAutosaves = createMiddleware<AppEnv>(async (c, next) => {
  const { success } = await c.env.AUTOSAVE_LIMIT.limit({ key: `autosave:${c.var.userId}` });
  if (!success) return c.json({ error: 'rate_limited' }, 429);
  await next();
});

const LIST_COLUMNS = 'id, name, thumbnail, created_at, updated_at';

/**
 * A user's projects. Every query is scoped to the signed-in user, so someone else's id
 * behaves exactly like a missing one (404).
 */
export const projects = new Hono<AppEnv>()
  .use(requireUser)

  // The dashboard list: no designs, so it stays light
  .get('/', async (c) => {
    const { results } = await c.env.DB
      .prepare(`SELECT ${LIST_COLUMNS} FROM project WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?`)
      .bind(c.var.userId, LIMITS.projectsPerUser)
      .all<ProjectRow>();
    return c.json({ projects: results.map(toJson) });
  })

  .post('/', limitWrites, tooLarge, async (c) => {
    const parsed = projectCreate.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: 'invalid', issues: parsed.error.issues.slice(0, 5) }, 400);
    if (await countFor(c.env.DB, c.var.userId) >= LIMITS.projectsPerUser) return c.json({ error: 'project_limit' }, 409);

    const now = Date.now();
    const row: ProjectRow = { id: crypto.randomUUID(), name: parsed.data.name, data: parsed.data.data, thumbnail: parsed.data.thumbnail ?? null, created_at: now, updated_at: now };
    await c.env.DB
      .prepare('INSERT INTO project (id, user_id, name, data, thumbnail, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(row.id, c.var.userId, row.name, row.data, row.thumbnail, row.created_at, row.updated_at)
      .run();
    return c.json({ project: toJson(row) }, 201);
  })

  .get('/:id', async (c) => {
    const row = await c.env.DB
      .prepare(`SELECT ${LIST_COLUMNS}, data FROM project WHERE id = ? AND user_id = ?`)
      .bind(c.req.param('id'), c.var.userId)
      .first<ProjectRow>();
    if (!row) return c.json({ error: 'not_found' }, 404);
    return c.json({ project: toJson(row) });
  })

  // Autosave and rename
  .patch('/:id', limitAutosaves, tooLarge, async (c) => {
    const parsed = projectPatch.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: 'invalid', issues: parsed.error.issues.slice(0, 5) }, 400);
    const { name, data, thumbnail } = parsed.data;

    // COALESCE keeps any column that wasn't sent. "Edited" moves only for edits (name or
    // design): a thumbnail on its own, sent when a project is first opened, isn't one.
    const edited = name !== undefined || data !== undefined;
    const row = await c.env.DB
      .prepare(`UPDATE project SET name = COALESCE(?, name), data = COALESCE(?, data), thumbnail = COALESCE(?, thumbnail),
                updated_at = CASE WHEN ? THEN ? ELSE updated_at END
                WHERE id = ? AND user_id = ? RETURNING ${LIST_COLUMNS}`)
      .bind(name ?? null, data ?? null, thumbnail ?? null, edited ? 1 : 0, Date.now(), c.req.param('id'), c.var.userId)
      .first<ProjectRow>();
    if (!row) return c.json({ error: 'not_found' }, 404);
    return c.json({ project: toJson(row) });
  })

  .post('/:id/duplicate', limitWrites, async (c) => {
    if (await countFor(c.env.DB, c.var.userId) >= LIMITS.projectsPerUser) return c.json({ error: 'project_limit' }, 409);
    const source = await c.env.DB
      .prepare('SELECT name, data, thumbnail FROM project WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), c.var.userId)
      .first<{ name: string; data: string; thumbnail: string | null }>();
    if (!source) return c.json({ error: 'not_found' }, 404);

    const now = Date.now();
    const row: ProjectRow = {
      id: crypto.randomUUID(),
      name: `${source.name} copy`.slice(0, LIMITS.nameMax),
      thumbnail: source.thumbnail,
      created_at: now,
      updated_at: now,
    };
    await c.env.DB
      .prepare('INSERT INTO project (id, user_id, name, data, thumbnail, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(row.id, c.var.userId, row.name, source.data, row.thumbnail, row.created_at, row.updated_at)
      .run();
    return c.json({ project: toJson(row) }, 201);
  })

  .delete('/:id', limitWrites, async (c) => {
    const { meta } = await c.env.DB
      .prepare('DELETE FROM project WHERE id = ? AND user_id = ?')
      .bind(c.req.param('id'), c.var.userId)
      .run();
    if (meta.changes === 0) return c.json({ error: 'not_found' }, 404);
    return c.body(null, 204);
  });

async function countFor(db: D1Database, userId: string): Promise<number> {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM project WHERE user_id = ?').bind(userId).first<{ n: number }>();
  return row?.n ?? 0;
}

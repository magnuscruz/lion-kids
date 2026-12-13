import { PagesContext, json } from '../types';
import { requireAuth } from '../_lib/security';

export async function ensureChildChurchesTable(env: PagesContext['env']) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS child_churches (
      child_id TEXT NOT NULL,
      church_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (child_id, church_id)
    )`
  ).run();
}

export const onRequestGet = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin', 'voluntario']);
  if (auth.error) return auth.error;

  await ensureChildChurchesTable(env);

  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim();
  const churchId = auth.session.churchId;

  if (!q || q.length < 2) {
    return json({ children: [] });
  }

  const res = await env.DB.prepare(
    `SELECT c.id, c.family_id, c.nome, c.data_nascimento, c.alergias, c.observacoes_medicas, c.foto_url,
            ch.nome AS home_church_name
     FROM children c
     JOIN families f ON f.id = c.family_id
     JOIN churches ch ON ch.id = f.church_id
     WHERE LOWER(c.nome) LIKE LOWER(?)
       AND f.church_id != ?
       AND c.id NOT IN (SELECT child_id FROM child_churches WHERE church_id = ?)
     LIMIT 20`
  )
    .bind(`%${q}%`, churchId, churchId)
    .all();

  return json({ children: res.results });
};

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin', 'voluntario']);
  if (auth.error) return auth.error;

  await ensureChildChurchesTable(env);

  const body = (await request.json()) as { child_id: string };
  if (!body.child_id) {
    return json({ error: 'Missing child_id' }, 400);
  }

  await env.DB.prepare(
    'INSERT OR IGNORE INTO child_churches (child_id, church_id) VALUES (?, ?)'
  )
    .bind(body.child_id, auth.session.churchId)
    .run();

  return json({ ok: true }, 201);
};

export const onRequestDelete = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin']);
  if (auth.error) return auth.error;

  await ensureChildChurchesTable(env);

  const url = new URL(request.url);
  const childId = url.searchParams.get('child_id');
  if (!childId) {
    return json({ error: 'Missing child_id' }, 400);
  }

  await env.DB.prepare('DELETE FROM child_churches WHERE child_id = ? AND church_id = ?')
    .bind(childId, auth.session.churchId)
    .run();

  return json({ ok: true });
};

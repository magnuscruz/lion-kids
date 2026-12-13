import { PagesContext, json } from '../types';
import { requireAuth } from '../_lib/security';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  const body = (await request.json()) as {
    id: string;
    sobrenome: string;
    is_visitante?: boolean;
  };

  await env.DB.prepare(
    'INSERT OR IGNORE INTO families (id, church_id, sobrenome, is_visitante) VALUES (?, ?, ?, ?)'
  )
    .bind(body.id, auth.session.churchId, body.sobrenome, body.is_visitante ? 1 : 0)
    .run();

  return json({ ok: true, id: body.id }, 201);
};

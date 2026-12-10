import { PagesContext, json } from '../types';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const body = (await request.json()) as {
    id: string;
    church_id: string;
    sobrenome: string;
    is_visitante?: boolean;
  };

  await env.DB.prepare(
    'INSERT OR IGNORE INTO families (id, church_id, sobrenome, is_visitante) VALUES (?, ?, ?, ?)'
  )
    .bind(body.id, body.church_id, body.sobrenome, body.is_visitante ? 1 : 0)
    .run();

  return json({ ok: true, id: body.id }, 201);
};

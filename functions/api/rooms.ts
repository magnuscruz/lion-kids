import { PagesContext, json } from '../types';
import { requireAuth } from '../_lib/security';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin']);
  if (auth.error) return auth.error;

  const body = (await request.json()) as {
    id: string;
    nome: string;
    idade_min_meses: number;
    idade_max_meses: number;
    capacidade: number;
    cor: string;
  };

  await env.DB.prepare(
    'INSERT INTO rooms (id, church_id, nome, idade_min_meses, idade_max_meses, capacidade, cor) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(
      body.id,
      auth.session.churchId,
      body.nome,
      body.idade_min_meses,
      body.idade_max_meses,
      body.capacidade,
      body.cor
    )
    .run();

  return json({ ok: true, id: body.id }, 201);
};

export const onRequestDelete = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin']);
  if (auth.error) return auth.error;

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'Missing id' }, 400);
  await env.DB.prepare('DELETE FROM rooms WHERE id = ? AND church_id = ?')
    .bind(id, auth.session.churchId)
    .run();
  return json({ ok: true });
};

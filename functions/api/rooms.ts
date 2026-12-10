import { PagesContext, json } from '../types';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const body = (await request.json()) as {
    id: string;
    church_id: string;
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
      body.church_id,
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
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'Missing id' }, 400);
  await env.DB.prepare('DELETE FROM rooms WHERE id = ?').bind(id).run();
  return json({ ok: true });
};

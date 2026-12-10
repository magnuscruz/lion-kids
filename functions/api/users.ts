import { PagesContext, json } from '../types';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const body = (await request.json()) as {
    id: string;
    church_id: string;
    family_id?: string | null;
    nome: string;
    telefone: string;
    documento?: string;
    foto_url?: string;
    papel: string;
  };

  await env.DB.prepare(
    'INSERT INTO users (id, church_id, family_id, nome, telefone, documento, foto_url, papel) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(
      body.id,
      body.church_id,
      body.family_id || null,
      body.nome,
      body.telefone,
      body.documento || '',
      body.foto_url || null,
      body.papel
    )
    .run();

  return json({ ok: true, id: body.id }, 201);
};

export const onRequestDelete = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'Missing id' }, 400);

  await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id).run();
  return json({ ok: true });
};

import { PagesContext, json } from '../types';
import { ensureChildChurchesTable } from './child-churches';
import { requireAuth } from '../_lib/security';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  await ensureChildChurchesTable(env);
  const body = (await request.json()) as {
    id: string;
    family_id: string;
    nome: string;
    data_nascimento: string;
    alergias?: string;
    observacoes_medicas?: string;
    foto_url?: string;
  };

  await env.DB.prepare(
    'INSERT INTO children (id, family_id, nome, data_nascimento, alergias, observacoes_medicas, foto_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(
      body.id,
      body.family_id,
      body.nome,
      body.data_nascimento,
      body.alergias || '',
      body.observacoes_medicas || '',
      body.foto_url || null
    )
    .run();

  await env.DB.prepare(
    'INSERT OR IGNORE INTO child_churches (child_id, church_id) VALUES (?, ?)'
  )
    .bind(body.id, auth.session.churchId)
    .run();

  return json({ ok: true, id: body.id }, 201);
};

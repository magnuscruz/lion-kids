import { PagesContext, json } from '../types';

export const onRequestPatch = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const body = (await request.json()) as {
    id: string;
    nome?: string;
    admin_email?: string;
    culto_atual?: string;
  };

  await env.DB.prepare(
    'UPDATE churches SET nome = COALESCE(?, nome), admin_email = COALESCE(?, admin_email), culto_atual = COALESCE(?, culto_atual) WHERE id = ?'
  )
    .bind(body.nome ?? null, body.admin_email ?? null, body.culto_atual ?? null, body.id)
    .run();

  return json({ ok: true });
};

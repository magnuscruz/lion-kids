import { PagesContext, json } from '../types';
import { requireAuth } from '../_lib/security';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin', 'voluntario']);
  if (auth.error) return auth.error;

  const body = (await request.json()) as {
    id: string;
    checkin_id: string;
    child_id: string;
    room_id: string;
    tipo: string;
    mensagem: string;
    enviado_por: string;
    created_at: string;
  };

  await env.DB.prepare(
    'INSERT INTO alerts (id, checkin_id, child_id, room_id, tipo, mensagem, enviado_por, lido, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)'
  )
    .bind(
      body.id,
      body.checkin_id,
      body.child_id,
      body.room_id,
      body.tipo,
      body.mensagem,
      body.enviado_por,
      body.created_at
    )
    .run();

  return json({ ok: true, id: body.id }, 201);
};

export const onRequestPatch = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  const body = (await request.json()) as { id: string; lido: boolean };
  await env.DB.prepare(
    `UPDATE alerts SET lido = ?
     WHERE id = ?
       AND checkin_id IN (SELECT id FROM checkins WHERE church_id = ?)`
  )
    .bind(body.lido ? 1 : 0, body.id, auth.session.churchId)
    .run();
  return json({ ok: true });
};

import { PagesContext, json } from '../types';
import { requireAuth } from '../_lib/security';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  const churchId = auth.session.churchId;
  const body = (await request.json()) as {
    family?: { id: string; sobrenome: string; is_visitante: boolean };
    guardian?: {
      id: string;
      family_id: string;
      nome: string;
      telefone: string;
      documento: string;
      foto_url?: string;
      papel: string;
    };
    child?: {
      id: string;
      family_id: string;
      nome: string;
      data_nascimento: string;
      alergias: string;
      observacoes_medicas: string;
      foto_url?: string;
    };
    checkin: {
      id: string;
      child_id: string;
      room_id: string;
      codigo_seguranca: string;
      status: string;
      checkin_por: string;
      data_hora_entrada: string;
    };
  };

  if (body.family) {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO families (id, church_id, sobrenome, is_visitante) VALUES (?, ?, ?, ?)'
    )
      .bind(body.family.id, churchId, body.family.sobrenome, body.family.is_visitante ? 1 : 0)
      .run();
  }
  if (body.guardian) {
    const safeRole = body.guardian.papel === 'voluntario' || body.guardian.papel === 'admin' ? 'responsavel' : body.guardian.papel;
    await env.DB.prepare(
      'INSERT OR IGNORE INTO users (id, church_id, family_id, nome, telefone, documento, foto_url, papel) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        body.guardian.id,
        churchId,
        body.guardian.family_id,
        body.guardian.nome,
        body.guardian.telefone,
        body.guardian.documento || '',
        body.guardian.foto_url || null,
        safeRole
      )
      .run();
  }
  if (body.child) {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO children (id, family_id, nome, data_nascimento, alergias, observacoes_medicas, foto_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        body.child.id,
        body.child.family_id,
        body.child.nome,
        body.child.data_nascimento,
        body.child.alergias || '',
        body.child.observacoes_medicas || '',
        body.child.foto_url || null
      )
      .run();
  }

  const c = body.checkin;
  await env.DB.prepare(
    'INSERT INTO checkins (id, church_id, child_id, room_id, codigo_seguranca, status, checkin_por, data_hora_entrada) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(
      c.id,
      churchId,
      c.child_id,
      c.room_id,
      c.codigo_seguranca,
      c.status,
      c.checkin_por,
      c.data_hora_entrada
    )
    .run();

  return json({ ok: true, id: c.id }, 201);
};

export const onRequestPatch = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin', 'voluntario']);
  if (auth.error) return auth.error;

  const body = (await request.json()) as {
    id: string;
    status: string;
    checkin_por?: string;
    checkout_por?: string;
    data_hora_saida?: string;
  };

  if (body.status === 'em_sala') {
    await env.DB.prepare('UPDATE checkins SET status = ?, checkin_por = ? WHERE id = ? AND church_id = ?')
      .bind(body.status, body.checkin_por || '', body.id, auth.session.churchId)
      .run();
  } else {
    await env.DB.prepare(
      'UPDATE checkins SET status = ?, checkout_por = ?, data_hora_saida = ? WHERE id = ? AND church_id = ?'
    )
      .bind(
        body.status,
        body.checkout_por || '',
        body.data_hora_saida || new Date().toISOString(),
        body.id,
        auth.session.churchId
      )
      .run();
  }

  return json({ ok: true });
};

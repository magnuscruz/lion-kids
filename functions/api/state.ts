import { PagesContext, json } from '../types';
import { ensureChildChurchesTable } from './child-churches';
import { requireAuth } from '../_lib/security';

export const onRequestGet = async ({ request, env }: PagesContext) => {
  if (!env.DB) {
    return json({ error: 'D1 binding DB not configured' }, 503);
  }

  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  await ensureChildChurchesTable(env);

  // Strictly scope to the authenticated user's church (prevent cross-tenant BOLA)
  const churchId = auth.session.churchId;
  const isAdmin = auth.session.role === 'admin';

  const church = (await env.DB.prepare(
    `SELECT id, nome, admin_email, plano, culto_atual,
            badge_color_child, badge_color_parent, badge_color_volunteer
     FROM churches WHERE id = ?`
  )
    .bind(churchId)
    .first()) as Record<string, unknown> | null;

  if (!church) {
    return json({ error: 'Church not found' }, 404);
  }

  const safeChurch = isAdmin ? church : { ...church, admin_email: '' };

  const [familiesRes, usersRes, childrenRes, roomsRes, checkinsRes, alertsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT DISTINCT f.id, f.church_id, f.sobrenome, f.is_visitante, f.created_at
       FROM families f
       LEFT JOIN children c ON c.family_id = f.id
       LEFT JOIN child_churches cc ON cc.child_id = c.id
       WHERE f.church_id = ? OR cc.church_id = ?
       ORDER BY f.created_at DESC
       LIMIT 500`
    )
      .bind(churchId, churchId)
      .all(),
    env.DB.prepare(
      `SELECT DISTINCT u.id, u.church_id, u.family_id, u.nome, u.telefone, u.documento, u.foto_url, u.papel, u.created_at
       FROM users u
       WHERE u.church_id = ?
          OR u.family_id IN (
            SELECT c.family_id FROM children c
            JOIN child_churches cc ON cc.child_id = c.id
            WHERE cc.church_id = ?
          )
       ORDER BY u.created_at DESC
       LIMIT 500`
    )
      .bind(churchId, churchId)
      .all(),
    env.DB.prepare(
      `SELECT DISTINCT c.id, c.family_id, c.nome, c.data_nascimento, c.alergias, c.observacoes_medicas, c.foto_url, c.created_at
       FROM children c
       JOIN families f ON f.id = c.family_id
       LEFT JOIN child_churches cc ON cc.child_id = c.id
       WHERE f.church_id = ? OR cc.church_id = ?
       ORDER BY c.created_at DESC
       LIMIT 500`
    )
      .bind(churchId, churchId)
      .all(),
    env.DB.prepare(
      'SELECT id, church_id, nome, idade_min_meses, idade_max_meses, capacidade, cor FROM rooms WHERE church_id = ? ORDER BY idade_min_meses ASC LIMIT 100'
    )
      .bind(churchId)
      .all(),
    env.DB.prepare(
      'SELECT id, church_id, child_id, room_id, codigo_seguranca, status, checkin_por, checkout_por, data_hora_entrada, data_hora_saida FROM checkins WHERE church_id = ? ORDER BY data_hora_entrada DESC LIMIT 200'
    )
      .bind(churchId)
      .all(),
    env.DB.prepare(
      'SELECT a.id, a.checkin_id, a.child_id, a.room_id, a.tipo, a.mensagem, a.enviado_por, a.lido, a.created_at FROM alerts a JOIN checkins c ON c.id = a.checkin_id WHERE c.church_id = ? ORDER BY a.created_at DESC LIMIT 100'
    )
      .bind(churchId)
      .all(),
  ]);

  const allUsers = usersRes.results as Array<Record<string, unknown>>;
  const guardians = allUsers.filter((u) => u.papel !== 'voluntario' && u.papel !== 'admin');
  const volunteers = allUsers.filter((u) => u.papel === 'voluntario' || u.papel === 'admin');

  return json({
    church: safeChurch,
    families: familiesRes.results.map((f) => ({ ...f, is_visitante: Boolean(f.is_visitante) })),
    guardians,
    volunteers,
    children: childrenRes.results,
    rooms: roomsRes.results,
    checkins: checkinsRes.results,
    alerts: alertsRes.results.map((a) => ({ ...a, lido: Boolean(a.lido) })),
  });
};

import { PagesContext, json } from '../types';

export const onRequestGet = async ({ request, env }: PagesContext) => {
  if (!env.DB) {
    return json({ error: 'D1 binding DB not configured' }, 503);
  }

  const url = new URL(request.url);
  const churchId = url.searchParams.get('church_id') || 'ch-1';

  const church = await env.DB.prepare('SELECT * FROM churches WHERE id = ?')
    .bind(churchId)
    .first();

  if (!church) {
    return json({ error: 'Church not found' }, 404);
  }

  const [familiesRes, usersRes, childrenRes, roomsRes, checkinsRes, alertsRes] = await Promise.all([
    env.DB.prepare('SELECT * FROM families WHERE church_id = ? ORDER BY created_at DESC')
      .bind(churchId)
      .all(),
    env.DB.prepare('SELECT * FROM users WHERE church_id = ? ORDER BY created_at DESC')
      .bind(churchId)
      .all(),
    env.DB.prepare(
      'SELECT c.* FROM children c JOIN families f ON f.id = c.family_id WHERE f.church_id = ? ORDER BY c.created_at DESC'
    )
      .bind(churchId)
      .all(),
    env.DB.prepare('SELECT * FROM rooms WHERE church_id = ? ORDER BY idade_min_meses ASC')
      .bind(churchId)
      .all(),
    env.DB.prepare('SELECT * FROM checkins WHERE church_id = ? ORDER BY data_hora_entrada DESC LIMIT 200')
      .bind(churchId)
      .all(),
    env.DB.prepare(
      'SELECT a.* FROM alerts a JOIN checkins c ON c.id = a.checkin_id WHERE c.church_id = ? ORDER BY a.created_at DESC LIMIT 100'
    )
      .bind(churchId)
      .all(),
  ]);

  const allUsers = usersRes.results as Array<Record<string, unknown>>;
  const guardians = allUsers.filter((u) => u.papel !== 'voluntario' && u.papel !== 'admin');
  const volunteers = allUsers.filter((u) => u.papel === 'voluntario' || u.papel === 'admin');

  return json({
    church,
    families: familiesRes.results.map((f) => ({ ...f, is_visitante: Boolean(f.is_visitante) })),
    guardians,
    volunteers,
    children: childrenRes.results,
    rooms: roomsRes.results,
    checkins: checkinsRes.results,
    alerts: alertsRes.results.map((a) => ({ ...a, lido: Boolean(a.lido) })),
  });
};

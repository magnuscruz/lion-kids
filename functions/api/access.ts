import { PagesContext, json } from '../types';
import { ensureCredentialsTable } from './profile';
import { hashPassword, requireAuth } from '../_lib/security';

export async function ensureAccessTable(env: PagesContext['env']) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS access_requests (
      id TEXT PRIMARY KEY,
      church_id TEXT NOT NULL,
      nome TEXT NOT NULL,
      email TEXT NOT NULL,
      telefone TEXT DEFAULT '',
      pin TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'pendente',
      status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'recusado')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  ).run();
}

export const onRequestGet = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin']);
  if (auth.error) return auth.error;

  await ensureAccessTable(env);
  await ensureCredentialsTable(env);
  const churchId = auth.session.churchId;
  const res = await env.DB.prepare(
    'SELECT id, church_id, nome, email, telefone, role, status, created_at FROM access_requests WHERE church_id = ? ORDER BY created_at DESC LIMIT 200'
  )
    .bind(churchId)
    .all();
  return json({ requests: res.results });
};

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  await ensureAccessTable(env);
  await ensureCredentialsTable(env);

  const body = (await request.json()) as {
    church_id: string;
    nome: string;
    email: string;
    telefone?: string;
    pin: string;
  };

  const churchId = body.church_id || 'ch-1';
  const email = (body.email || '').trim().toLowerCase();
  const nome = (body.nome || '').trim();
  const pin = (body.pin || '').trim();

  if (!nome || !email.includes('@') || pin.length < 4) {
    return json({ error: 'Preencha nome, e-mail válido e PIN (mín. 4 dígitos).' }, 400);
  }

  // Prevent overwriting primary admin or existing user credentials
  const church = (await env.DB.prepare('SELECT admin_email FROM churches WHERE id = ?')
    .bind(churchId)
    .first()) as { admin_email: string } | null;

  if (!church) {
    return json({ error: 'Igreja não encontrada.' }, 404);
  }

  if (church.admin_email.toLowerCase() === email) {
    return json({ error: 'Este e-mail já pertence ao administrador desta igreja.' }, 409);
  }

  const existing = await env.DB.prepare(
    'SELECT id, status FROM access_requests WHERE church_id = ? AND LOWER(email) = ?'
  )
    .bind(churchId, email)
    .first();

  if (existing) {
    return json({ error: 'Já existe uma solicitação para este e-mail nesta igreja.' }, 409);
  }

  const id = `acc-${crypto.randomUUID()}`;
  const passwordHash = await hashPassword(pin);
  await env.DB.prepare(
    'INSERT INTO access_requests (id, church_id, nome, email, telefone, pin, role, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(id, churchId, nome, email, body.telefone || '', passwordHash, 'pendente', 'pendente')
    .run();

  // Never overwrite existing credentials (INSERT OR IGNORE)
  await env.DB.prepare(
    'INSERT OR IGNORE INTO user_credentials (email, password_hash, two_factor_enabled) VALUES (?, ?, 0)'
  )
    .bind(email, passwordHash)
    .run();

  return json(
    {
      ok: true,
      id,
      message: 'Solicitação enviada! Aguarde o administrador autorizar e definir seu perfil.',
    },
    201
  );
};

export const onRequestPatch = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin']);
  if (auth.error) return auth.error;

  await ensureAccessTable(env);
  await ensureCredentialsTable(env);

  const body = (await request.json()) as {
    id: string;
    status: 'aprovado' | 'recusado';
    role?: 'pais' | 'voluntario' | 'admin';
  };

  if (!body.id || !['aprovado', 'recusado'].includes(body.status)) {
    return json({ error: 'Parâmetros inválidos.' }, 400);
  }

  const allowedRoles = ['pais', 'voluntario', 'admin'];
  const safeRole = body.role && allowedRoles.includes(body.role) ? body.role : null;

  await env.DB.prepare(
    'UPDATE access_requests SET status = ?, role = COALESCE(?, role) WHERE id = ? AND church_id = ?'
  )
    .bind(body.status, safeRole, body.id, auth.session.churchId)
    .run();

  return json({ ok: true });
};

import { PagesContext, json } from '../types';
import { hashPassword, requireAuth, verifyPassword } from '../_lib/security';

export async function ensureCredentialsTable(env: PagesContext['env']) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS user_credentials (
      email TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      two_factor_enabled INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  ).run();
}

export const onRequestGet = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  await ensureCredentialsTable(env);
  const email = auth.session.emailOrPhone.toLowerCase();

  const cred = (await env.DB.prepare(
    'SELECT email, two_factor_enabled FROM user_credentials WHERE LOWER(email) = ?'
  )
    .bind(email)
    .first()) as { email: string; two_factor_enabled: number } | null;

  return json({
    email,
    two_factor_enabled: Boolean(cred?.two_factor_enabled),
  });
};

export const onRequestPatch = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  await ensureCredentialsTable(env);

  const body = (await request.json()) as {
    two_factor_enabled?: boolean;
    current_password?: string;
    new_password?: string;
  };

  // Always derive identity from the verified session (never from request body)
  const email = auth.session.emailOrPhone.toLowerCase();

  const cred = (await env.DB.prepare(
    'SELECT password_hash FROM user_credentials WHERE LOWER(email) = ?'
  )
    .bind(email)
    .first()) as { password_hash: string } | null;

  // Update 2FA toggle
  if (typeof body.two_factor_enabled === 'boolean') {
    if (!cred) {
      return json({ error: 'Credenciais não encontradas.' }, 404);
    }
    await env.DB.prepare(
      "UPDATE user_credentials SET two_factor_enabled = ?, updated_at = datetime('now') WHERE LOWER(email) = ?"
    )
      .bind(body.two_factor_enabled ? 1 : 0, email)
      .run();
  }

  // Update password (strictly requires current_password whenever a credential exists)
  if (body.new_password) {
    if (body.new_password.trim().length < 6) {
      return json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' }, 400);
    }

    if (cred) {
      if (!body.current_password) {
        return json({ error: 'Informe a senha atual para alterar sua senha.' }, 400);
      }
      const check = await verifyPassword(body.current_password.trim(), cred.password_hash);
      if (!check.valid) {
        return json({ error: 'Senha atual incorreta.' }, 401);
      }
    }

    const newHash = await hashPassword(body.new_password.trim());
    if (cred) {
      await env.DB.prepare(
        "UPDATE user_credentials SET password_hash = ?, updated_at = datetime('now') WHERE LOWER(email) = ?"
      )
        .bind(newHash, email)
        .run();
    } else {
      await env.DB.prepare(
        'INSERT INTO user_credentials (email, password_hash, two_factor_enabled) VALUES (?, ?, 0)'
      )
        .bind(email, newHash)
        .run();
    }
  }

  return json({ ok: true });
};

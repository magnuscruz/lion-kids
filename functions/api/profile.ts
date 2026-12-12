import { PagesContext, json } from '../types';

export async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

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
  await ensureCredentialsTable(env);

  const email = (new URL(request.url).searchParams.get('email') || '').trim().toLowerCase();
  if (!email) return json({ error: 'Missing email' }, 400);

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
  await ensureCredentialsTable(env);

  const body = (await request.json()) as {
    email: string;
    two_factor_enabled?: boolean;
    current_password?: string;
    new_password?: string;
  };

  const email = (body.email || '').trim().toLowerCase();
  if (!email) return json({ error: 'Missing email' }, 400);

  // Update 2FA toggle
  if (typeof body.two_factor_enabled === 'boolean') {
    const existing = await env.DB.prepare('SELECT email FROM user_credentials WHERE LOWER(email) = ?')
      .bind(email)
      .first();

    if (existing) {
      await env.DB.prepare(
        "UPDATE user_credentials SET two_factor_enabled = ?, updated_at = datetime('now') WHERE LOWER(email) = ?"
      )
        .bind(body.two_factor_enabled ? 1 : 0, email)
        .run();
    } else {
      const defaultHash = await sha256('lionkids2026');
      await env.DB.prepare(
        'INSERT INTO user_credentials (email, password_hash, two_factor_enabled) VALUES (?, ?, ?)'
      )
        .bind(email, defaultHash, body.two_factor_enabled ? 1 : 0)
        .run();
    }
  }

  // Update password
  if (body.new_password) {
    if (body.new_password.trim().length < 4) {
      return json({ error: 'A nova senha deve ter pelo menos 4 caracteres.' }, 400);
    }

    const cred = (await env.DB.prepare(
      'SELECT password_hash FROM user_credentials WHERE LOWER(email) = ?'
    )
      .bind(email)
      .first()) as { password_hash: string } | null;

    if (cred && body.current_password) {
      const curHash = await sha256(body.current_password.trim());
      if (curHash !== cred.password_hash) {
        return json({ error: 'Senha atual incorreta.' }, 401);
      }
    }

    const newHash = await sha256(body.new_password.trim());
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

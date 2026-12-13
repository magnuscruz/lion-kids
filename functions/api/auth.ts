import { PagesContext, json } from '../types';
import { ensureAccessTable } from './access';
import { ensureCredentialsTable } from './profile';
import {
  clearSessionCookie,
  createSessionCookie,
  hashPassword,
  verifyPassword,
} from '../_lib/security';

async function ensureAuthCodesTable(env: PagesContext['env']) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS auth_codes (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      church_id TEXT NOT NULL,
      role TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  ).run();
}

export const onRequestDelete = async ({ request }: PagesContext) => {
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie(request) });
};

export const onRequestPost = async ({ request, env }: PagesContext) => {
  const body = (await request.json()) as {
    church_id: string;
    identifier: string; // email
    pin: string; // password
  };

  const churchId = body.church_id || 'ch-1';
  const email = (body.identifier || '').trim().toLowerCase();
  const password = (body.pin || '').trim();

  if (!email || !password) {
    return json({ error: 'Preencha seu e-mail e senha.' }, 400);
  }

  if (!env.DB) {
    return json({ error: 'D1 binding DB not configured' }, 503);
  }

  await ensureAccessTable(env);
  await ensureCredentialsTable(env);

  const church = (await env.DB.prepare('SELECT id, nome, admin_email FROM churches WHERE id = ?')
    .bind(churchId)
    .first()) as { id: string; nome: string; admin_email: string } | null;

  if (!church) {
    return json({ error: 'Igreja não encontrada.' }, 404);
  }

  let resolvedRole: 'admin' | 'voluntario' | 'pais' | null = null;
  let resolvedName = email;
  const isPrimaryAdmin = church.admin_email.toLowerCase() === email;

  if (isPrimaryAdmin) {
    resolvedRole = 'admin';
    resolvedName = 'Administrador';

    // Ensure primary admin has a credential record (from env secret or local dev default)
    const existingCred = await env.DB.prepare(
      'SELECT email FROM user_credentials WHERE LOWER(email) = ?'
    )
      .bind(email)
      .first();
    if (!existingCred) {
      const initialPassword =
        env.ADMIN_INITIAL_PASSWORD || (env.ENVIRONMENT === 'local' ? 'lionkids2026' : null);
      if (!initialPassword) {
        return json({ error: 'Senha inicial do administrador não configurada no servidor.' }, 503);
      }
      const defaultHash = await hashPassword(initialPassword);
      await env.DB.prepare(
        'INSERT INTO user_credentials (email, password_hash, two_factor_enabled) VALUES (?, ?, 0)'
      )
        .bind(email, defaultHash)
        .run();
    }
  } else {
    const account = (await env.DB.prepare(
      'SELECT id, nome, email, pin, role, status FROM access_requests WHERE church_id = ? AND LOWER(email) = ?'
    )
      .bind(churchId, email)
      .first()) as {
      id: string;
      nome: string;
      email: string;
      pin: string;
      role: 'pais' | 'voluntario' | 'admin' | 'pendente';
      status: 'pendente' | 'aprovado' | 'recusado';
    } | null;

    if (!account) {
      return json(
        { error: 'Utilizador não cadastrado. Clique em "Solicitar Acesso" primeiro.' },
        401
      );
    }

    if (account.status === 'pendente' || account.role === 'pendente') {
      return json(
        { error: 'Sua conta aguarda autorização e definição de perfil pelo administrador.' },
        403
      );
    }

    if (account.status === 'recusado') {
      return json({ error: 'Acesso recusado pelo administrador.' }, 403);
    }

    resolvedRole = account.role;
    resolvedName = account.nome;
  }

  // Strictly validate password against user_credentials (PBKDF2 with transparent upgrade)
  const cred = (await env.DB.prepare(
    'SELECT password_hash, two_factor_enabled FROM user_credentials WHERE LOWER(email) = ?'
  )
    .bind(email)
    .first()) as { password_hash: string; two_factor_enabled: number } | null;

  if (!cred) {
    return json({ error: 'Senha incorreta.' }, 401);
  }
  const verification = await verifyPassword(password, cred.password_hash);
  if (!verification.valid) {
    return json({ error: 'Senha incorreta.' }, 401);
  }
  if (verification.needsUpgrade) {
    const upgradedHash = await hashPassword(password);
    await env.DB.prepare(
      "UPDATE user_credentials SET password_hash = ?, updated_at = datetime('now') WHERE LOWER(email) = ?"
    )
      .bind(upgradedHash, email)
      .run();
  }

  // Step 2: if user enabled optional 2FA in their Profile, send 6-digit email code
  if (cred.two_factor_enabled === 1) {
    await ensureAuthCodesTable(env);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const id = `otp-${crypto.randomUUID()}`;

    await env.DB.prepare(
      'INSERT INTO auth_codes (id, email, code, church_id, role, expires_at, used) VALUES (?, ?, ?, ?, ?, ?, 0)'
    )
      .bind(id, email, code, churchId, resolvedRole, expiresAt)
      .run();

    if (env.RESEND_API_KEY) {
      const from = env.EMAIL_FROM || 'Lion Kids <onboarding@resend.dev>';
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: `${code} — Código 2FA Lion Kids (${church.nome})`,
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
              <h2 style="margin:0 0 8px;color:#0f172a">Lion Kids — ${church.nome}</h2>
              <p style="color:#475569;font-size:14px">Sua senha foi validada. Use o código abaixo para concluir o login (válido por 10 minutos):</p>
              <div style="margin:20px 0;padding:16px;background:#fef3c7;border-radius:12px;text-align:center;font-size:32px;font-weight:900;letter-spacing:8px;color:#92400e">
                ${code}
              </div>
            </div>
          `,
        }),
      });

      if (!emailRes.ok) {
        return json({ error: 'Falha ao enviar código 2FA por e-mail.' }, 502);
      }

      return json({ requires2FA: true, delivery: 'email' });
    }

    if (env.ENVIRONMENT === 'local') {
      return json({ requires2FA: true, delivery: 'preview', previewCode: code });
    }
    return json({ error: 'Serviço de e-mail 2FA não configurado no servidor.' }, 503);
  }

  const session = {
    churchId: church.id,
    churchName: church.nome,
    emailOrPhone: email,
    name: resolvedName,
    role: resolvedRole!,
  };
  const cookie = await createSessionCookie(session, env, request);
  return json({ session }, 200, { 'Set-Cookie': cookie });
};

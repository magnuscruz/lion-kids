import { PagesContext, json } from '../types';
import { ensureAccessTable } from './access';
import { createSessionCookie } from '../_lib/security';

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

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) {
    return json({ error: 'D1 binding DB not configured' }, 503);
  }

  await ensureAuthCodesTable(env);
  await ensureAccessTable(env);

  const body = (await request.json()) as {
    action: 'send' | 'verify';
    church_id: string;
    role: 'admin' | 'voluntario' | 'pais';
    email: string;
    code?: string;
  };

  const churchId = body.church_id || 'ch-1';
  const email = (body.email || '').trim().toLowerCase();

  if (!email || !email.includes('@')) {
    return json({ error: 'Informe um e-mail válido para receber o código 2FA.' }, 400);
  }

  const church = (await env.DB.prepare('SELECT id, nome, admin_email FROM churches WHERE id = ?')
    .bind(churchId)
    .first()) as { id: string; nome: string; admin_email: string } | null;

  if (!church) {
    return json({ error: 'Igreja não encontrada.' }, 404);
  }

  // Check authorization: either primary admin_email or approved user in access_requests
  let resolvedRole: 'admin' | 'voluntario' | 'pais' | null = null;
  let resolvedName = email;

  if (church.admin_email.toLowerCase() === email) {
    resolvedRole = 'admin';
    resolvedName = 'Administrador';
  } else {
    const account = (await env.DB.prepare(
      'SELECT nome, role, status FROM access_requests WHERE church_id = ? AND LOWER(email) = ?'
    )
      .bind(churchId, email)
      .first()) as { nome: string; role: string; status: string } | null;

    if (!account) {
      return json({ error: 'Utilizador não cadastrado. Solicite acesso primeiro.' }, 401);
    }
    if (account.status !== 'aprovado' || account.role === 'pendente') {
      return json(
        { error: 'Sua conta aguarda autorização e definição de perfil pelo administrador.' },
        403
      );
    }
    resolvedRole = account.role as 'admin' | 'voluntario' | 'pais';
    resolvedName = account.nome;
  }

  if (body.action === 'send') {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const id = `otp-${crypto.randomUUID()}`;

    await env.DB.prepare(
      'INSERT INTO auth_codes (id, email, code, church_id, role, expires_at, used) VALUES (?, ?, ?, ?, ?, ?, 0)'
    )
      .bind(id, email, code, churchId, resolvedRole, expiresAt)
      .run();

    // Send real email via Resend if RESEND_API_KEY secret is configured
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
          subject: `${code} — Código de acesso Lion Kids (${church.nome})`,
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
              <h2 style="margin:0 0 8px;color:#0f172a">Lion Kids — ${church.nome}</h2>
              <p style="color:#475569;font-size:14px">Use o código abaixo para concluir seu login com duplo fator (válido por 10 minutos):</p>
              <div style="margin:20px 0;padding:16px;background:#fef3c7;border-radius:12px;text-align:center;font-size:32px;font-weight:900;letter-spacing:8px;color:#92400e">
                ${code}
              </div>
              <p style="color:#94a3b8;font-size:12px">Se você não solicitou este código, ignore este e-mail.</p>
            </div>
          `,
        }),
      });

      if (!emailRes.ok) {
        return json({ error: 'Falha ao enviar e-mail via Resend. Verifique RESEND_API_KEY.' }, 502);
      }

      return json({ sent: true, delivery: 'email' });
    }

    // Preview mode strictly restricted to local dev
    if (env.ENVIRONMENT === 'local') {
      return json({ sent: true, delivery: 'preview', previewCode: code });
    }
    return json({ error: 'Serviço de e-mail 2FA não configurado no servidor.' }, 503);
  }

  if (body.action === 'verify') {
    const inputCode = (body.code || '').trim();
    const record = (await env.DB.prepare(
      'SELECT id, expires_at FROM auth_codes WHERE email = ? AND church_id = ? AND code = ? AND used = 0 ORDER BY created_at DESC LIMIT 1'
    )
      .bind(email, churchId, inputCode)
      .first()) as { id: string; expires_at: string } | null;

    if (!record) {
      return json({ error: 'Código 2FA inválido ou já utilizado.' }, 401);
    }
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return json({ error: 'Código 2FA expirado. Solicite um novo código.' }, 401);
    }

    await env.DB.prepare('UPDATE auth_codes SET used = 1 WHERE id = ?').bind(record.id).run();

    const session = {
      churchId: church.id,
      churchName: church.nome,
      emailOrPhone: email,
      name: resolvedName,
      role: resolvedRole!,
    };
    const cookie = await createSessionCookie(session, env, request);
    return json({ session }, 200, { 'Set-Cookie': cookie });
  }

  return json({ error: 'Invalid action' }, 400);
};

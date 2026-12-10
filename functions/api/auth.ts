import { PagesContext, json } from '../types';
import { ensureAccessTable } from './access';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  const body = (await request.json()) as {
    church_id: string;
    identifier: string; // email
    pin: string;
  };

  const churchId = body.church_id || 'ch-1';
  const email = (body.identifier || '').trim().toLowerCase();
  const pin = (body.pin || '').trim();

  if (!email || !pin) {
    return json({ error: 'Preencha seu e-mail e PIN.' }, 400);
  }

  if (!env.DB) {
    return json({ error: 'D1 binding DB not configured' }, 503);
  }

  await ensureAccessTable(env);

  const church = (await env.DB.prepare('SELECT id, nome, admin_email FROM churches WHERE id = ?')
    .bind(churchId)
    .first()) as { id: string; nome: string; admin_email: string } | null;

  if (!church) {
    return json({ error: 'Igreja não encontrada.' }, 404);
  }

  // Primary church admin always authorized
  if (church.admin_email.toLowerCase() === email && pin.length >= 4) {
    return json({
      session: {
        churchId: church.id,
        churchName: church.nome,
        emailOrPhone: church.admin_email,
        name: 'Administrador',
        role: 'admin',
      },
    });
  }

  // Any other user MUST be approved by admin in access_requests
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
    return json({ error: 'Utilizador não cadastrado. Clique em "Solicitar Acesso" primeiro.' }, 401);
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

  if (account.pin !== pin) {
    return json({ error: 'PIN incorreto.' }, 401);
  }

  return json({
    session: {
      churchId: church.id,
      churchName: church.nome,
      emailOrPhone: account.email,
      name: account.nome,
      role: account.role,
    },
  });
};

import { PagesContext, json } from '../types';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  const body = (await request.json()) as {
    church_id: string;
    role: 'admin' | 'voluntario' | 'pais';
    identifier: string; // email or phone
    pin: string;
  };

  const churchId = body.church_id || 'ch-1';
  const identifier = (body.identifier || '').trim().toLowerCase();

  if (!identifier || !body.pin) {
    return json({ error: 'Preencha suas credenciais.' }, 400);
  }

  // If D1 is bound, validate against D1
  if (env.DB) {
    const church = (await env.DB.prepare('SELECT id, nome, admin_email FROM churches WHERE id = ?')
      .bind(churchId)
      .first()) as { id: string; nome: string; admin_email: string } | null;

    if (!church) {
      return json({ error: 'Igreja não encontrada.' }, 404);
    }

    if (body.role === 'admin') {
      if (church.admin_email.toLowerCase() === identifier && body.pin.length >= 4) {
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
      return json({ error: 'E-mail de administrador não autorizado para esta igreja.' }, 401);
    }

    const cleanPhone = identifier.replace(/\D/g, '');
    const user = (await env.DB.prepare(
      'SELECT id, nome, telefone, papel, family_id FROM users WHERE church_id = ? AND (LOWER(telefone) = ? OR REPLACE(REPLACE(telefone, "+", ""), " ", "") = ? OR LOWER(nome) = ?)'
    )
      .bind(churchId, identifier, cleanPhone, identifier)
      .first()) as {
      id: string;
      nome: string;
      telefone: string;
      papel: string;
      family_id: string | null;
    } | null;

    if (user) {
      const isVol = user.papel === 'voluntario' || user.papel === 'admin';
      if (body.role === 'voluntario' && !isVol) {
        return json({ error: 'Usuário não possui perfil de voluntário.' }, 403);
      }
      return json({
        session: {
          churchId: church.id,
          churchName: church.nome,
          emailOrPhone: user.telefone,
          name: user.nome,
          role: body.role,
          familyId: user.family_id || undefined,
        },
      });
    }

    // Allow parent self-service access with valid PIN for MVP
    if (body.role === 'pais' && body.pin.length >= 4) {
      return json({
        session: {
          churchId: church.id,
          churchName: church.nome,
          emailOrPhone: identifier,
          name: 'Responsável',
          role: 'pais',
        },
      });
    }

    return json({ error: 'Credenciais não encontradas nesta igreja.' }, 401);
  }

  return json({ error: 'D1 not bound' }, 503);
};

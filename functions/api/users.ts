import { PagesContext, json } from '../types';
import { requireAuth } from '../_lib/security';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  const body = (await request.json()) as {
    id: string;
    family_id?: string | null;
    nome: string;
    telefone: string;
    documento?: string;
    foto_url?: string;
    papel: string;
  };

  // Only admins can create volunteers or admins
  const isPrivilegedRole = body.papel === 'voluntario' || body.papel === 'admin';
  if (isPrivilegedRole && auth.session.role !== 'admin') {
    return json({ error: 'Apenas administradores podem cadastrar voluntários ou admins.' }, 403);
  }

  await env.DB.prepare(
    'INSERT INTO users (id, church_id, family_id, nome, telefone, documento, foto_url, papel) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(
      body.id,
      auth.session.churchId,
      body.family_id || null,
      body.nome,
      body.telefone,
      body.documento || '',
      body.foto_url || null,
      body.papel
    )
    .run();

  return json({ ok: true, id: body.id }, 201);
};

export const onRequestDelete = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin']);
  if (auth.error) return auth.error;

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return json({ error: 'Missing id' }, 400);

  await env.DB.prepare('DELETE FROM users WHERE id = ? AND church_id = ?')
    .bind(id, auth.session.churchId)
    .run();
  return json({ ok: true });
};

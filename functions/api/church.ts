import { PagesContext, json } from '../types';
import { requireAuth } from '../_lib/security';

async function ensureBadgeColorColumns(env: PagesContext['env']) {
  const cols = [
    "ALTER TABLE churches ADD COLUMN badge_color_child TEXT DEFAULT '#f59e0b'",
    "ALTER TABLE churches ADD COLUMN badge_color_parent TEXT DEFAULT '#2563eb'",
    "ALTER TABLE churches ADD COLUMN badge_color_volunteer TEXT DEFAULT '#059669'",
  ];
  for (const sql of cols) {
    try {
      await env.DB.prepare(sql).run();
    } catch {
      // Column already exists
    }
  }
}

export const onRequestPatch = async ({ request, env }: PagesContext) => {
  if (!env.DB) return json({ error: 'DB not configured' }, 503);
  const auth = await requireAuth(request, env, ['admin']);
  if (auth.error) return auth.error;

  await ensureBadgeColorColumns(env);

  const body = (await request.json()) as {
    nome?: string;
    admin_email?: string;
    culto_atual?: string;
    badge_color_child?: string;
    badge_color_parent?: string;
    badge_color_volunteer?: string;
  };

  await env.DB.prepare(
    `UPDATE churches SET
      nome = COALESCE(?, nome),
      admin_email = COALESCE(?, admin_email),
      culto_atual = COALESCE(?, culto_atual),
      badge_color_child = COALESCE(?, badge_color_child),
      badge_color_parent = COALESCE(?, badge_color_parent),
      badge_color_volunteer = COALESCE(?, badge_color_volunteer)
     WHERE id = ?`
  )
    .bind(
      body.nome ?? null,
      body.admin_email ?? null,
      body.culto_atual ?? null,
      body.badge_color_child ?? null,
      body.badge_color_parent ?? null,
      body.badge_color_volunteer ?? null,
      auth.session.churchId
    )
    .run();

  return json({ ok: true });
};

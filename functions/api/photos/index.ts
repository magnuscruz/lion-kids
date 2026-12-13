import { PagesContext, json } from '../../types';
import { requireAuth } from '../../_lib/security';

const ALLOWED_TYPES: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.PHOTOS) {
    return json({ error: 'R2 binding PHOTOS not configured' }, 503);
  }

  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  const rawContentType = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = ALLOWED_TYPES[rawContentType];
  if (!ext) {
    return json({ error: 'Tipo de imagem não permitido (use WebP, JPEG ou PNG).' }, 400);
  }

  // Strictly scope R2 prefix to the authenticated user's church
  const churchId = auth.session.churchId;
  const key = `${churchId}/${crypto.randomUUID()}.${ext}`;

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > 2 * 1024 * 1024) {
    return json({ error: 'Invalid image size (max 2MB)' }, 400);
  }

  await env.PHOTOS.put(key, buffer, {
    httpMetadata: { contentType: rawContentType },
  });

  return json({ key, url: `/api/photos/${key}` }, 201);
};

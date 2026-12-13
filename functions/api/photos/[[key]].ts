import { PagesContext } from '../../types';
import { requireAuth } from '../../_lib/security';

export const onRequestGet = async ({ request, env, params }: PagesContext) => {
  if (!env.PHOTOS) {
    return new Response('R2 binding PHOTOS not configured', { status: 503 });
  }

  const auth = await requireAuth(request, env);
  if (auth.error) return auth.error;

  const rawKey = params.key;
  const key = Array.isArray(rawKey) ? rawKey.join('/') : rawKey;
  if (!key || key.includes('..')) {
    return new Response('Missing or invalid photo key', { status: 400 });
  }

  const obj = await env.PHOTOS.get(key);
  if (!obj) {
    return new Response('Photo not found', { status: 404 });
  }

  return new Response(obj.body, {
    headers: {
      'Content-Type': obj.httpMetadata?.contentType || 'image/webp',
      'Cache-Control': 'private, max-age=86400',
    },
  });
};

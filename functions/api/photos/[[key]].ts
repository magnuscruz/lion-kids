import { PagesContext } from '../../types';

export const onRequestGet = async ({ env, params }: PagesContext) => {
  if (!env.PHOTOS) {
    return new Response('R2 binding PHOTOS not configured', { status: 503 });
  }

  const rawKey = params.key;
  const key = Array.isArray(rawKey) ? rawKey.join('/') : rawKey;
  if (!key) {
    return new Response('Missing photo key', { status: 400 });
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

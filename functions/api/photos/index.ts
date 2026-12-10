import { PagesContext, json } from '../../types';

export const onRequestPost = async ({ request, env }: PagesContext) => {
  if (!env.PHOTOS) {
    return json({ error: 'R2 binding PHOTOS not configured' }, 503);
  }

  const contentType = request.headers.get('content-type') || 'image/webp';
  const churchId = request.headers.get('x-church-id') || 'ch-1';
  const ext = contentType.includes('png') ? 'png' : contentType.includes('jpeg') ? 'jpg' : 'webp';
  const key = `${churchId}/${crypto.randomUUID()}.${ext}`;

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > 2 * 1024 * 1024) {
    return json({ error: 'Invalid image size (max 2MB)' }, 400);
  }

  await env.PHOTOS.put(key, buffer, {
    httpMetadata: { contentType },
  });

  return json({ key, url: `/api/photos/${key}` }, 201);
};

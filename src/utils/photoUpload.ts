/**
 * Comprime qualquer imagem no navegador para 400x400px WebP (~35-50 KB)
 * e envia para o Cloudflare R2 via /api/photos.
 * Em modo local (sem Pages Functions), retorna um Data URL comprimido como fallback.
 */
export async function compressAndUploadPhoto(file: File, churchId = 'ch-1'): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 400;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Center-crop square
  const minSide = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minSide) / 2;
  const sy = (bitmap.height - minSide) / 2;
  ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode WebP'))),
      'image/webp',
      0.8
    );
  });

  try {
    const res = await fetch('/api/photos', {
      method: 'POST',
      headers: {
        'Content-Type': 'image/webp',
        'X-Church-Id': churchId,
      },
      body: blob,
    });
    if (res.ok) {
      const data = (await res.json()) as { url: string };
      return data.url;
    }
  } catch {
    // Fallback to local compressed Data URL when running outside Cloudflare Pages
  }

  return await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(blob);
  });
}

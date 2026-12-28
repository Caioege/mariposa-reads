const ALLOWED_COVER_HOSTS = new Set([
  'books.google.com',
  'books.googleusercontent.com',
  'lh3.googleusercontent.com',
  'covers.openlibrary.org',
  'archive.org',
  'm.media-amazon.com',
  'images-na.ssl-images-amazon.com',
  'brasilapi.com.br',
  'cdn.cbl.org.br',
  'images.isbndb.com',
]);

export function isAllowedCoverUrl(rawUrl: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_COVER_HOSTS.has(host)) {
    return null;
  }

  return parsed;
}

export async function fetchProxiedCover(
  rawUrl: string,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const url = isAllowedCoverUrl(rawUrl);
  if (!url) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MariposaReads/0.1 (cover-proxy)',
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
      },
    });
    if (!response.ok) return null;

    const contentType = response.headers.get('content-type') ?? 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;

    const arrayBuf = await response.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 8 * 1024 * 1024) {
      return null;
    }

    return {
      buffer: Buffer.from(arrayBuf),
      contentType,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

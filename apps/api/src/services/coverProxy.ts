import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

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

const CACHE_DIR = path.resolve(process.cwd(), '.cache', 'covers');
const MAX_MEMORY_ENTRIES = 120;
const DISK_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 dias

interface CachedCoverEntry {
  buffer: Buffer;
  contentType: string;
  etag: string;
}

interface DiskCoverMeta {
  contentType: string;
  url: string;
  etag: string;
  cachedAt: number;
  size: number;
}

export type CoverCacheStatus = 'HIT-MEM' | 'HIT-DISK' | 'MISS';

export interface ProxiedCoverResult extends CachedCoverEntry {
  cacheStatus: CoverCacheStatus;
}

const memoryCache = new Map<string, CachedCoverEntry>();
const inFlight = new Map<string, Promise<ProxiedCoverResult | null>>();

function keyForUrl(rawUrl: string): string {
  return crypto.createHash('sha256').update(rawUrl).digest('hex');
}

function makeEtag(buffer: Buffer): string {
  const hash = crypto.createHash('sha1').update(buffer).digest('hex').slice(0, 16);
  return `"${hash}"`;
}

function setMemoryEntry(key: string, entry: CachedCoverEntry) {
  if (memoryCache.has(key)) {
    memoryCache.delete(key);
  }
  memoryCache.set(key, entry);
  if (memoryCache.size > MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
}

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
  const isAppleCdn = /^is\d+-ssl\.mzstatic\.com$/.test(host) || host.endsWith('.mzstatic.com');
  if (!ALLOWED_COVER_HOSTS.has(host) && !isAppleCdn) {
    return null;
  }

  return parsed;
}

async function readFromDisk(key: string): Promise<CachedCoverEntry | null> {
  const binPath = path.join(CACHE_DIR, `${key}.bin`);
  const metaPath = path.join(CACHE_DIR, `${key}.json`);
  try {
    const metaRaw = await fs.readFile(metaPath, 'utf8');
    const meta = JSON.parse(metaRaw) as DiskCoverMeta;
    if (Date.now() - meta.cachedAt > DISK_TTL_MS) {
      return null;
    }
    const buffer = await fs.readFile(binPath);
    if (buffer.byteLength < 1024) return null;
    return {
      buffer,
      contentType: meta.contentType || 'image/jpeg',
      etag: meta.etag || makeEtag(buffer),
    };
  } catch {
    return null;
  }
}

async function writeToDisk(
  key: string,
  url: string,
  entry: CachedCoverEntry,
): Promise<void> {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    const binPath = path.join(CACHE_DIR, `${key}.bin`);
    const metaPath = path.join(CACHE_DIR, `${key}.json`);
    const meta: DiskCoverMeta = {
      contentType: entry.contentType,
      url,
      etag: entry.etag,
      cachedAt: Date.now(),
      size: entry.buffer.byteLength,
    };
    await Promise.all([
      fs.writeFile(binPath, entry.buffer),
      fs.writeFile(metaPath, JSON.stringify(meta)),
    ]);
  } catch {
    // Cache em disco é best-effort
  }
}

async function fetchImageBytes(targetUrl: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MariposaReads/0.2 (cover-proxy-cache)',
        Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
      },
    });
    if (!response.ok) return null;

    const contentType = response.headers.get('content-type') ?? 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;

    const arrayBuf = await response.arrayBuffer();
    // Rejeita pixels transparentes 1x1 (ex.: Open Library sem capa retorna GIF de 43 bytes)
    if (arrayBuf.byteLength < 1024 || arrayBuf.byteLength > 8 * 1024 * 1024) {
      return null;
    }

    return { buffer: Buffer.from(arrayBuf), contentType };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function downloadAndCache(
  key: string,
  url: URL,
): Promise<ProxiedCoverResult | null> {
  const rawUrl = url.toString();
  let downloaded = await fetchImageBytes(rawUrl);

  // Google Books às vezes não possui zoom=2 e retorna placeholder ou 404; faz fallback para zoom=1
  if (!downloaded && rawUrl.includes('books.google.com') && rawUrl.includes('zoom=2')) {
    const fallbackUrl = rawUrl.replace('zoom=2', 'zoom=1');
    downloaded = await fetchImageBytes(fallbackUrl);
  }

  if (!downloaded) return null;

  const entry: CachedCoverEntry = {
    buffer: downloaded.buffer,
    contentType: downloaded.contentType,
    etag: makeEtag(downloaded.buffer),
  };

  setMemoryEntry(key, entry);
  await writeToDisk(key, rawUrl, entry);

  return {
    ...entry,
    cacheStatus: 'MISS',
  };
}

export async function fetchProxiedCover(
  rawUrl: string,
): Promise<ProxiedCoverResult | null> {
  const url = isAllowedCoverUrl(rawUrl);
  if (!url) return null;

  const key = keyForUrl(url.toString());

  // L1: Memória LRU
  const memHit = memoryCache.get(key);
  if (memHit) {
    setMemoryEntry(key, memHit); // move para o topo (LRU)
    return { ...memHit, cacheStatus: 'HIT-MEM' };
  }

  // L2: Disco persistente
  const diskHit = await readFromDisk(key);
  if (diskHit) {
    setMemoryEntry(key, diskHit);
    return { ...diskHit, cacheStatus: 'HIT-DISK' };
  }

  // Deduplica downloads concorrentes para a mesma capa
  const pending = inFlight.get(key);
  if (pending) return pending;

  const task = downloadAndCache(key, url).finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, task);
  return task;
}

/**
 * Pré-aquece o cache de uma capa em background sem bloquear a resposta da busca.
 */
export function warmCoverCache(rawUrl?: string): void {
  if (!rawUrl) return;
  void fetchProxiedCover(rawUrl).catch(() => {});
}

export async function getCoverCacheStats(): Promise<{
  files: number;
  totalBytes: number;
  memoryEntries: number;
}> {
  let files = 0;
  let totalBytes = 0;
  try {
    const names = await fs.readdir(CACHE_DIR);
    for (const name of names) {
      if (!name.endsWith('.bin')) continue;
      files += 1;
      try {
        const stat = await fs.stat(path.join(CACHE_DIR, name));
        totalBytes += stat.size;
      } catch {
        // ignora
      }
    }
  } catch {
    // pasta ainda não criada
  }
  return {
    files,
    totalBytes,
    memoryEntries: memoryCache.size,
  };
}

import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { buildMatchHash, normalizeIsbn } from '@mariposa/shared';
import type { BookSearchResult } from '@mariposa/shared';
import { getAuthenticatedUserId, requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';
import { lookupBookByIsbn, searchBooksOnline } from '../services/bookSearch';
import { fetchProxiedCover, warmCoverCache } from '../services/coverProxy';

const ensureBookSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(300),
  author: z.string().min(1).max(255),
  isbn13: z.string().optional(),
  isbn10: z.string().optional(),
  pages: z.number().int().min(1).max(5000),
  year: z.number().int().min(1000).max(2100),
  publisher: z.string(),
  synopsis: z.string(),
  coverUrl: z.string().optional(),
  genres: z.array(z.string()),
  source: z.enum(['local', 'brasilapi', 'apple', 'google', 'openlibrary', 'hybrid']),
  externalId: z.string().optional(),
  spineColor: z.string(),
  spineAccent: z.string(),
  spineTextColor: z.string(),
  coverSecondary: z.string(),
  coverMotif: z.enum([
    'sunburst',
    'waves',
    'moon',
    'arch',
    'grid',
    'botanical',
    'diamond',
    'horizon',
  ]),
});

export function registerBookRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/books/trending', async () => {
    const books = await repo.getTrendingBooks();
    return { total: books.length, books };
  });

  app.get<{ Querystring: { q?: string; fresh?: string } }>(
    '/api/books/search',
    async (request, reply) => {
      const q = (request.query.q ?? '').trim();
      const forceFresh = request.query.fresh === '1' || request.query.fresh === 'true';

      if (q.length < 2) {
        return reply.status(400).send({ error: 'Digite ao menos 2 caracteres ou um ISBN.' });
      }

      const localResults = await repo.searchLocalBooks(q);
      const isIsbnQuery = Boolean(normalizeIsbn(q));
      const shouldQueryOnline =
        forceFresh ||
        (isIsbnQuery && localResults.length === 0) ||
        (!isIsbnQuery && localResults.length < 6);

      let onlineSaved: BookSearchResult[] = [];
      if (shouldQueryOnline) {
        const onlineRaw = await searchBooksOnline(q);
        if (onlineRaw.length > 0) {
          onlineSaved = await repo.upsertCatalogBooks(onlineRaw);
          onlineSaved.slice(0, 6).forEach((item) => warmCoverCache(item.coverUrl));
        }
      }

      const seen = new Set<string>();
      const combined: BookSearchResult[] = [];
      for (const item of [...localResults, ...onlineSaved]) {
        const key = item.isbn13 || buildMatchHash(item.title, item.author);
        if (seen.has(key)) continue;
        seen.add(key);
        combined.push(item);
      }

      reply.header(
        'X-Mariposa-Catalog',
        onlineSaved.length > 0 ? 'FETCHED-AND-SAVED' : 'HIT-DB',
      );

      return {
        query: q,
        total: combined.length,
        fromLocalCount: localResults.length,
        fetchedOnlineCount: onlineSaved.length,
        cachedInDb: true,
        results: combined.slice(0, 20),
      };
    },
  );

  app.get<{ Params: { isbn: string }; Querystring: { fresh?: string } }>(
    '/api/books/isbn/:isbn',
    async (request, reply) => {
      const forceFresh = request.query.fresh === '1' || request.query.fresh === 'true';

      if (!forceFresh) {
        const local = await repo.findLocalBookByIsbn(request.params.isbn);
        if (local && local.coverUrl && local.synopsis) {
          warmCoverCache(local.coverUrl);
          reply.header('X-Mariposa-Catalog', 'HIT-DB');
          return local;
        }
      }

      const found = await lookupBookByIsbn(request.params.isbn);
      if (!found) {
        const fallbackLocal = await repo.findLocalBookByIsbn(request.params.isbn);
        if (fallbackLocal) {
          reply.header('X-Mariposa-Catalog', 'HIT-DB');
          return fallbackLocal;
        }
        return reply.status(404).send({ error: 'Livro não encontrado para este ISBN.' });
      }

      const [saved] = await repo.upsertCatalogBooks([found]);
      warmCoverCache(saved?.coverUrl ?? found.coverUrl);
      reply.header('X-Mariposa-Catalog', 'FETCHED-AND-SAVED');
      return saved ?? found;
    },
  );

  app.get<{ Params: { id: string } }>('/api/books/:id/details', async (request, reply) => {
    const viewerUserId = getAuthenticatedUserId(request) ?? undefined;
    const details = await repo.getBookDetails(request.params.id, viewerUserId);
    if (!details) {
      return reply.status(404).send({ error: 'Livro não encontrado no catálogo.' });
    }
    return details;
  });

  app.post('/api/books/ensure', async (request, reply) => {
    const parsed = ensureBookSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados do livro inválidos.' });
    }
    const book = await repo.ensureCatalogBook(parsed.data);
    warmCoverCache(book.coverUrl);
    return book;
  });

  app.post('/api/books/hydrate-covers', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const missing = await repo.listBooksMissingCover(40);
    let updated = 0;

    for (const book of missing) {
      try {
        let coverUrl: string | undefined;

        if (book.coverUrl && !book.coverUrl.includes('covers.openlibrary.org/b/isbn/')) {
          const ok = await fetchProxiedCover(book.coverUrl);
          if (ok) continue;
        }

        if (book.isbn13) {
          const isbnRes = await lookupBookByIsbn(book.isbn13);
          coverUrl = isbnRes?.coverUrl;
        }

        if (!coverUrl || coverUrl.includes('covers.openlibrary.org/b/isbn/')) {
          const online = await searchBooksOnline(`${book.title} ${book.author}`);
          coverUrl = online.find(
            (o) => Boolean(o.coverUrl) && !o.coverUrl!.includes('covers.openlibrary.org/b/isbn/'),
          )?.coverUrl;
        }

        if (coverUrl) {
          // Valida que é uma imagem real (>= 1KB, não GIF transparente) antes de gravar no banco
          const cached = await fetchProxiedCover(coverUrl);
          if (cached) {
            await repo.updateBookCover(book.id, coverUrl);
            updated += 1;
          }
        }
      } catch {
        // segue para o próximo
      }
    }

    return { checked: missing.length, updated };
  });

  app.post('/api/books/cover-upload', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = z.object({ dataUrl: z.string().min(32).max(1_100_000) }).safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Envie uma capa válida (até 750KB).' });
    }
    const match = parsed.data.dataUrl.trim().match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return reply.status(400).send({ error: 'Formato inválido. Use PNG, JPG ou WebP.' });
    }
    const ext = match[1] === 'image/png' ? 'png' : match[1] === 'image/jpeg' ? 'jpg' : 'webp';
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length < 32 || buffer.length > 750 * 1024) {
      return reply.status(400).send({ error: 'A imagem precisa ter no máximo 750KB.' });
    }
    const here = path.dirname(fileURLToPath(import.meta.url));
    const coversDir = path.resolve(here, '..', '..', 'uploads', 'covers');
    await fs.mkdir(coversDir, { recursive: true });
    const fileName = `work-${Date.now()}-${Math.floor(Math.random() * 10000)}.${ext}`;
    await fs.writeFile(path.join(coversDir, fileName), buffer);
    return reply.status(201).send({ coverUrl: `/api/covers/${fileName}` });
  });

  app.get<{ Params: { filename: string } }>('/api/covers/:filename', async (request, reply) => {
    const fileName = request.params.filename;
    if (!/^[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/.test(fileName)) {
      return reply.status(400).send({ error: 'Nome de arquivo inválido.' });
    }
    const here = path.dirname(fileURLToPath(import.meta.url));
    const coversDir = path.resolve(here, '..', '..', 'uploads', 'covers');
    const targetPath = path.resolve(coversDir, fileName);
    if (!targetPath.startsWith(coversDir + path.sep) || !existsSync(targetPath)) {
      return reply.status(404).send({ error: 'Capa não encontrada.' });
    }
    const ext = path.extname(targetPath).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/webp';
    const buffer = await fs.readFile(targetPath);
    reply.header('Content-Type', mime);
    reply.header('Cache-Control', 'public, max-age=31536000, immutable');
    return reply.send(buffer);
  });

  app.get<{ Querystring: { url?: string } }>('/api/books/cover-proxy', async (request, reply) => {
    const rawUrl = request.query.url?.trim() ?? '';
    if (!rawUrl) {
      return reply.status(400).send({ error: 'Parâmetro url ausente.' });
    }

    const proxied = await fetchProxiedCover(rawUrl);
    if (!proxied) {
      return reply.status(404).send({ error: 'Capa indisponível ou domínio não permitido.' });
    }

    const ifNoneMatch = request.headers['if-none-match'];
    reply.header('X-Mariposa-Cache', proxied.cacheStatus);
    reply.header('ETag', proxied.etag);
    reply.header('Cache-Control', 'public, max-age=2592000, immutable');
    reply.header('Access-Control-Allow-Origin', '*');

    if (ifNoneMatch && ifNoneMatch === proxied.etag) {
      return reply.status(304).send();
    }

    reply.header('Content-Type', proxied.contentType);
    return reply.send(proxied.buffer);
  });
}

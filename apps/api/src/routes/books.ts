import type { FastifyInstance } from 'fastify';
import { buildMatchHash, normalizeIsbn } from '@mariposa/shared';
import type { BookSearchResult } from '@mariposa/shared';
import type { LibraryRepository } from '../repositories/types';
import { lookupBookByIsbn, searchBooksOnline } from '../services/bookSearch';
import { fetchProxiedCover, warmCoverCache } from '../services/coverProxy';

export function registerBookRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get<{ Querystring: { q?: string; fresh?: string } }>(
    '/api/books/search',
    async (request, reply) => {
      const q = (request.query.q ?? '').trim();
      const forceFresh = request.query.fresh === '1' || request.query.fresh === 'true';

      if (q.length < 2) {
        return reply.status(400).send({ error: 'Digite ao menos 2 caracteres ou um ISBN.' });
      }

      // 1. Consulta primeiro na base local (MySQL) — resposta instantânea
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
          // 2. Salva/enriquece automaticamente todos os novos livros no MySQL
          onlineSaved = await repo.upsertCatalogBooks(onlineRaw);
          // 3. Pré-aquece até 4 capas no cache em disco em background
          onlineSaved.slice(0, 4).forEach((item) => warmCoverCache(item.coverUrl));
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

import type { FastifyInstance } from 'fastify';
import { buildMatchHash } from '@mariposa/shared';
import type { BookSearchResult } from '@mariposa/shared';
import type { LibraryRepository } from '../repositories/types';
import { lookupBookByIsbn, searchBooksOnline } from '../services/bookSearch';
import { fetchProxiedCover } from '../services/coverProxy';

export function registerBookRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get<{ Querystring: { q?: string } }>('/api/books/search', async (request, reply) => {
    const q = (request.query.q ?? '').trim();
    if (q.length < 2) {
      return reply.status(400).send({ error: 'Digite ao menos 2 caracteres ou um ISBN.' });
    }

    const [localResults, onlineResults] = await Promise.all([
      repo.searchLocalBooks(q),
      searchBooksOnline(q),
    ]);

    // Combina priorizando resultados locais seguidos das APIs públicas, sem duplicar
    const seen = new Set<string>();
    const combined: BookSearchResult[] = [];
    for (const item of [...localResults, ...onlineResults]) {
      const key = item.isbn13 || buildMatchHash(item.title, item.author);
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }

    return {
      query: q,
      total: combined.length,
      results: combined.slice(0, 18),
    };
  });

  app.get<{ Params: { isbn: string } }>('/api/books/isbn/:isbn', async (request, reply) => {
    const found = await lookupBookByIsbn(request.params.isbn);
    if (!found) {
      return reply.status(404).send({ error: 'Livro não encontrado para este ISBN.' });
    }
    return found;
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

    reply.header('Content-Type', proxied.contentType);
    reply.header('Cache-Control', 'public, max-age=604800');
    reply.header('Access-Control-Allow-Origin', '*');
    return reply.send(proxied.buffer);
  });
}

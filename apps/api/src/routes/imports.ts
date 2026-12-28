import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parseBookImportCsv, parseKindleClippings, toGoodreadsCsv } from '@mariposa/shared';
import { getAuthenticatedUserId, requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';
import { lookupBookByIsbn, searchBooksOnline } from '../services/bookSearch';
import {
  decryptSecret,
  encryptSecret,
  fetchHardcoverBooks,
  verifyHardcoverToken,
} from '../services/hardcoverSync';

const importCsvSchema = z.object({
  userId: z.string().optional(),
  fileName: z.string().max(180).optional(),
  csvText: z.string().min(5).max(5_000_000),
  enrichCovers: z.boolean().optional(),
});

const importKindleSchema = z.object({
  userId: z.string().optional(),
  text: z.string().min(10).max(5_000_000),
});

const hardcoverConnectSchema = z.object({
  userId: z.string().optional(),
  token: z.string().min(10).max(2000),
});

export function registerImportRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.post('/api/imports/csv', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = importCsvSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Envie um arquivo CSV válido.' });
    }

    const { source, rows } = parseBookImportCsv(parsed.data.csvText);
    if (rows.length === 0) {
      return reply.status(400).send({ error: 'Nenhum livro encontrado no CSV.' });
    }

    let enrichedCount = 0;
    const summary = await repo.importCsvRows(
      authUserId,
      source,
      parsed.data.fileName,
      rows,
      0,
    );

    // Enriquecimento opcional de capas e sinopses via BrasilAPI/Google/Open Library
    if (parsed.data.enrichCovers) {
      const batch = rows.slice(0, 12);
      for (const row of batch) {
        try {
          const found = row.isbn13
            ? await lookupBookByIsbn(row.isbn13)
            : (await searchBooksOnline(`${row.title} ${row.author}`))[0] ?? null;
          if (found?.coverUrl) {
            await repo.addBook(authUserId, {
              title: row.title,
              author: row.author,
              isbn13: row.isbn13 ?? found.isbn13,
              pages: row.pages ?? found.pages,
              publisher: found.publisher,
              synopsis: found.synopsis,
              coverUrl: found.coverUrl,
              genres: found.genres,
              status: row.status,
              format: row.format,
              rating: row.rating,
              externalSource: found.source,
            });
            enrichedCount += 1;
          }
        } catch {
          // segue enriquecendo os próximos
        }
      }
    }

    summary.enrichedCount = enrichedCount;

    return {
      summary,
      library: await repo.getLibrary(authUserId),
    };
  });

  app.post('/api/imports/kindle', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = importKindleSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Envie o conteúdo do My Clippings.txt.' });
    }

    const groups = parseKindleClippings(parsed.data.text);
    if (groups.length === 0) {
      return reply.status(400).send({ error: 'Nenhum destaque válido encontrado.' });
    }

    let booksTouched = 0;
    let notesAdded = 0;

    for (const group of groups) {
      const ub = await repo.addBook(authUserId, {
        title: group.title,
        author: group.author,
        format: 'ebook',
        status: 'reading',
      });
      booksTouched += 1;

      const existingTexts = new Set(ub.notes.map((n) => n.text.trim()));
      for (const clip of group.clippings) {
        if (existingTexts.has(clip.text.trim())) continue;
        await repo.addNote(ub.id, {
          content: clip.text,
          page: clip.page,
          isQuote: true,
        }, authUserId);
        notesAdded += 1;
      }
    }

    return {
      summary: { booksTouched, notesAdded, groupsCount: groups.length },
      library: await repo.getLibrary(authUserId),
    };
  });

  app.get('/api/integrations/hardcover', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const conn = await repo.getHardcoverConnection(authUserId);
    return conn.status;
  });

  app.post('/api/integrations/hardcover/connect', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = hardcoverConnectSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Informe seu token pessoal do Hardcover.' });
    }

    try {
      const me = await verifyHardcoverToken(parsed.data.token);
      const encrypted = encryptSecret(parsed.data.token.trim());
      await repo.saveHardcoverConnection(authUserId, encrypted);
      return { connected: true, username: me.username };
    } catch (err) {
      return reply.status(400).send({
        error: err instanceof Error ? err.message : 'Não foi possível validar o token no Hardcover.',
      });
    }
  });

  app.post('/api/integrations/hardcover/sync', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const conn = await repo.getHardcoverConnection(authUserId);
    if (!conn.encryptedToken) {
      return reply.status(400).send({ error: 'Hardcover ainda não está conectado.' });
    }

    try {
      const token = decryptSecret(conn.encryptedToken);
      const rows = await fetchHardcoverBooks(token);
      const summary = await repo.importCsvRows(authUserId, 'generic', 'hardcover-graphql', rows);
      await repo.markHardcoverSynced(authUserId);
      return {
        summary,
        library: await repo.getLibrary(authUserId),
      };
    } catch (err) {
      return reply.status(502).send({
        error: err instanceof Error ? err.message : 'Falha ao sincronizar com o Hardcover.',
      });
    }
  });

  app.get<{ Querystring: { format?: string; token?: string } }>(
    '/api/imports/export',
    async (request, reply) => {
      const authUserId = getAuthenticatedUserId(request, true);
      if (!authUserId) {
        return reply.status(401).send({ error: 'Faça login para exportar sua biblioteca.' });
      }
      const format = request.query.format === 'json' ? 'json' : 'csv';
      const library = await repo.getLibrary(authUserId);
      const dateStamp = new Date().toISOString().slice(0, 10);

      if (format === 'json') {
        reply.header('Content-Type', 'application/json; charset=utf-8');
        reply.header(
          'Content-Disposition',
          `attachment; filename="mariposa-biblioteca-${dateStamp}.json"`,
        );
        return JSON.stringify(library, null, 2);
      }

      const csv = toGoodreadsCsv(library.books);
      reply.header('Content-Type', 'text/csv; charset=utf-8');
      reply.header(
        'Content-Disposition',
        `attachment; filename="mariposa-goodreads-${dateStamp}.csv"`,
      );
      return `\uFEFF${csv}`;
    },
  );
}

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { parseBookImportCsv, toGoodreadsCsv } from '@mariposa/shared';
import type { LibraryRepository } from '../repositories/types';

const importCsvSchema = z.object({
  userId: z.string().optional(),
  fileName: z.string().max(180).optional(),
  csvText: z.string().min(5).max(5_000_000),
});

export function registerImportRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.post('/api/imports/csv', async (request, reply) => {
    const parsed = importCsvSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Envie um arquivo CSV válido.' });
    }

    const { source, rows } = parseBookImportCsv(parsed.data.csvText);
    if (rows.length === 0) {
      return reply.status(400).send({ error: 'Nenhum livro encontrado no CSV.' });
    }

    const summary = await repo.importCsvRows(
      parsed.data.userId,
      source,
      parsed.data.fileName,
      rows,
    );

    return {
      summary,
      library: await repo.getLibrary(parsed.data.userId),
    };
  });

  app.get<{ Querystring: { format?: string; userId?: string } }>(
    '/api/imports/export',
    async (request, reply) => {
      const format = request.query.format === 'json' ? 'json' : 'csv';
      const library = await repo.getLibrary(request.query.userId);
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

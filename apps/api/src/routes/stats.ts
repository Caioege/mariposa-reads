import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { LibraryRepository } from '../repositories/types';

const createSessionSchema = z.object({
  userId: z.string().optional(),
  userBookId: z.string().min(1),
  startPage: z.number().int().min(0),
  endPage: z.number().int().min(0),
  durationMinutes: z.number().int().min(1).max(1440),
  note: z.string().max(280).optional(),
});

export function registerStatsRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.post('/api/sessions', async (request, reply) => {
    const parsed = createSessionSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados da sessão inválidos.' });
    }
    const result = await repo.logReadingSession(parsed.data.userId, parsed.data);
    return reply.status(201).send(result);
  });

  app.get<{ Querystring: { userId?: string; year?: string } }>(
    '/api/stats',
    async (request) => {
      const yearNum = Number(request.query.year) || new Date().getFullYear();
      return repo.getReadingStats(request.query.userId, yearNum);
    },
  );
}

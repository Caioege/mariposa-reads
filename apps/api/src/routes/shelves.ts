import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { LibraryRepository } from '../repositories/types';

const createShelfSchema = z.object({
  userId: z.string().optional(),
  name: z.string().min(1).max(60),
  description: z.string().max(180).optional(),
});

const toggleSchema = z.object({
  userBookId: z.string().min(1),
});

export function registerShelfRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.post('/api/shelves', async (request, reply) => {
    const parsed = createShelfSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Informe um nome para a prateleira.' });
    }
    const shelf = await repo.createShelf(parsed.data.userId, {
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim(),
    });
    return reply.status(201).send(shelf);
  });

  app.delete<{ Params: { id: string }; Querystring: { userId?: string } }>(
    '/api/shelves/:id',
    async (request, reply) => {
      const ok = await repo.deleteShelf(request.query.userId, request.params.id);
      if (!ok) return reply.status(404).send({ error: 'Prateleira não encontrada.' });
      return { deleted: true };
    },
  );

  app.post<{ Params: { id: string } }>('/api/shelves/:id/toggle', async (request, reply) => {
    const parsed = toggleSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'userBookId obrigatório.' });
    }
    const shelf = await repo.toggleBookInShelf(request.params.id, parsed.data.userBookId);
    if (!shelf) return reply.status(404).send({ error: 'Prateleira não encontrada.' });
    return shelf;
  });
}

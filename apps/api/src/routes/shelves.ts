import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';

const createShelfSchema = z.object({
  userId: z.string().optional(),
  name: z.string().min(1).max(60),
  description: z.string().max(180).optional(),
  isPublic: z.boolean().optional(),
  bookendTheme: z.string().min(1).max(32).optional(),
  woodTheme: z.enum(['walnut', 'oak', 'espresso']).nullable().optional(),
  bookIds: z.array(z.string()).max(300).optional(),
});

const updateShelfSchema = z.object({
  userId: z.string().optional(),
  name: z.string().min(1).max(60).optional(),
  description: z.string().max(180).nullable().optional(),
  isPublic: z.boolean().optional(),
  bookendTheme: z.string().min(1).max(32).optional(),
  woodTheme: z.enum(['walnut', 'oak', 'espresso']).nullable().optional(),
  bookIds: z.array(z.string()).max(300).optional(),
});

const reorderSchema = z.object({
  userId: z.string().optional(),
  shelfIds: z.array(z.string().min(1)).max(100),
});

const toggleSchema = z.object({
  userBookId: z.string().min(1),
});

export function registerShelfRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.post('/api/shelves', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = createShelfSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Informe um nome para a prateleira.' });
    }
    const shelf = await repo.createShelf(authUserId, {
      name: parsed.data.name.trim(),
      description: parsed.data.description?.trim(),
      isPublic: parsed.data.isPublic,
      bookendTheme: parsed.data.bookendTheme,
      woodTheme: parsed.data.woodTheme ?? undefined,
      bookIds: parsed.data.bookIds,
    });
    return reply.status(201).send(shelf);
  });

  app.put('/api/shelves/reorder', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = reorderSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Lista de prateleiras inválida.' });
    }
    const shelves = await repo.reorderShelves(authUserId, parsed.data.shelfIds);
    return { shelves };
  });

  app.patch<{ Params: { id: string } }>('/api/shelves/:id', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = updateShelfSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados da prateleira inválidos.' });
    }
    const updated = await repo.updateShelf(authUserId, request.params.id, {
      name: parsed.data.name,
      description: parsed.data.description,
      isPublic: parsed.data.isPublic,
      bookendTheme: parsed.data.bookendTheme,
      woodTheme: parsed.data.woodTheme,
      bookIds: parsed.data.bookIds,
    });
    if (!updated) return reply.status(404).send({ error: 'Prateleira não encontrada.' });
    return updated;
  });

  app.delete<{ Params: { id: string } }>('/api/shelves/:id', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const ok = await repo.deleteShelf(authUserId, request.params.id);
    if (!ok) return reply.status(404).send({ error: 'Prateleira não encontrada.' });
    return { deleted: true };
  });

  app.post<{ Params: { id: string } }>('/api/shelves/:id/toggle', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = toggleSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'userBookId obrigatório.' });
    }
    const shelf = await repo.toggleBookInShelf(request.params.id, parsed.data.userBookId, authUserId);
    if (!shelf) return reply.status(404).send({ error: 'Prateleira não encontrada.' });
    return shelf;
  });
}

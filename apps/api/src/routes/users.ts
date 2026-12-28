import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';

const updateUserSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  bio: z.string().max(280).optional(),
  yearlyGoal: z.number().int().min(1).max(500).optional(),
  shelfTheme: z.enum(['walnut', 'oak', 'espresso']).optional(),
  theme: z.enum(['dark', 'light']).optional(),
});

export function registerUserRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/users', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const users = await repo.listUsers();
    return { users };
  });

  app.patch<{ Params: { id: string } }>('/api/users/:id', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    if (request.params.id !== authUserId) {
      return reply.status(403).send({ error: 'Você só pode editar seu próprio perfil.' });
    }
    const parsed = updateUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: parsed.error.flatten() });
    }
    const updated = await repo.updateUser(authUserId, parsed.data);
    if (!updated) return reply.status(404).send({ error: 'Usuário não encontrado' });
    return updated;
  });
}

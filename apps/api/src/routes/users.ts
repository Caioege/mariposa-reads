import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { LibraryRepository } from '../repositories/types';

const createUserSchema = z.object({
  name: z.string().min(1).max(80),
  handle: z.string().min(2).max(40),
  email: z.string().email(),
  bio: z.string().max(280).optional(),
  yearlyGoal: z.number().int().min(1).max(500).optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  bio: z.string().max(280).optional(),
  yearlyGoal: z.number().int().min(1).max(500).optional(),
  shelfTheme: z.enum(['walnut', 'oak', 'espresso']).optional(),
});

export function registerUserRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/users', async () => {
    const users = await repo.listUsers();
    return { users };
  });

  app.post('/api/users', async (request, reply) => {
    const parsed = createUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: parsed.error.flatten() });
    }
    const user = await repo.createUser(parsed.data);
    return reply.status(201).send(user);
  });

  app.patch<{ Params: { id: string } }>('/api/users/:id', async (request, reply) => {
    const parsed = updateUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: parsed.error.flatten() });
    }
    const updated = await repo.updateUser(request.params.id, parsed.data);
    if (!updated) return reply.status(404).send({ error: 'Usuário não encontrado' });
    return updated;
  });
}

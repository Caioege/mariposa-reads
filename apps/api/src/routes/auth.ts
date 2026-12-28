import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { signAuthToken, verifyAuthToken } from '../lib/auth';
import type { LibraryRepository } from '../repositories/types';

const loginSchema = z.object({
  identifier: z.string().min(2),
  password: z.string().min(4),
});

const registerSchema = z.object({
  name: z.string().min(1).max(80),
  handle: z.string().min(2).max(40),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  yearlyGoal: z.number().int().min(1).max(500).optional(),
});

export function registerAuthRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.post('/api/auth/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Informe e-mail/@handle e senha.' });
    }
    const user = await repo.authenticateUser(parsed.data.identifier, parsed.data.password);
    if (!user) {
      return reply.status(401).send({ error: 'Credenciais inválidas.' });
    }
    const token = signAuthToken(user.id);
    return { token, user };
  });

  app.post('/api/auth/register', async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'Preencha nome, @handle, e-mail válido e senha (mín. 6 caracteres).',
      });
    }
    try {
      const user = await repo.registerUser(parsed.data);
      const token = signAuthToken(user.id);
      return reply.status(201).send({ token, user });
    } catch (err) {
      return reply.status(409).send({
        error: err instanceof Error ? err.message : 'E-mail ou @handle já cadastrado.',
      });
    }
  });

  app.get('/api/auth/me', async (request, reply) => {
    const authHeader = request.headers.authorization;
    const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return reply.status(401).send({ error: 'Não autenticado.' });
    }
    const userId = verifyAuthToken(token);
    if (!userId) {
      return reply.status(401).send({ error: 'Token expirado ou inválido.' });
    }
    const user = await repo.getUserById(userId);
    if (!user) {
      return reply.status(404).send({ error: 'Usuário não encontrado.' });
    }
    return { user };
  });
}

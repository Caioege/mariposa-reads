import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { OAuthProvidersConfig } from '@mariposa/shared';
import { signAuthToken, verifyAuthToken } from '../lib/auth';
import { verifyAppleIdToken, verifyGoogleIdToken } from '../lib/oauth';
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
  theme: z.enum(['dark', 'light']).optional(),
});

const googleOAuthSchema = z.object({
  idToken: z.string().min(20),
});

const appleOAuthSchema = z.object({
  idToken: z.string().min(20),
  name: z.string().max(120).optional(),
  email: z.string().email().optional(),
});

export function registerAuthRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/auth/providers', async (): Promise<OAuthProvidersConfig> => {
    const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || undefined;
    const appleClientId = process.env.APPLE_CLIENT_ID?.trim() || undefined;
    return {
      google: { enabled: Boolean(googleClientId), clientId: googleClientId },
      apple: { enabled: Boolean(appleClientId), clientId: appleClientId },
    };
  });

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

  app.post('/api/auth/oauth/google', async (request, reply) => {
    const parsed = googleOAuthSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'idToken do Google ausente ou inválido.' });
    }
    try {
      const profile = await verifyGoogleIdToken(parsed.data.idToken);
      const user = await repo.upsertOAuthUser({
        provider: 'google',
        providerAccountId: profile.sub,
        email: profile.email,
        name: profile.name,
        avatarUrl: profile.picture,
      });
      const token = signAuthToken(user.id);
      return { token, user };
    } catch (err) {
      return reply.status(401).send({
        error: err instanceof Error ? err.message : 'Falha na verificação do token Google.',
      });
    }
  });

  app.post('/api/auth/oauth/apple', async (request, reply) => {
    const parsed = appleOAuthSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'idToken da Apple ausente ou inválido.' });
    }
    try {
      const profile = await verifyAppleIdToken(
        parsed.data.idToken,
        parsed.data.name,
        parsed.data.email,
      );
      const user = await repo.upsertOAuthUser({
        provider: 'apple',
        providerAccountId: profile.sub,
        email: profile.email,
        name: profile.name,
      });
      const token = signAuthToken(user.id);
      return { token, user };
    } catch (err) {
      return reply.status(401).send({
        error: err instanceof Error ? err.message : 'Falha na verificação do token Apple.',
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

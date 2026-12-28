import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyAuthToken } from './auth';

export function getAuthenticatedUserId(
  request: FastifyRequest,
  allowQueryToken = false,
): string | null {
  const authHeader = request.headers.authorization;
  let token = authHeader?.replace(/^Bearer\s+/i, '').trim() ?? '';

  if (!token && allowQueryToken) {
    const query = request.query as Record<string, unknown> | undefined;
    if (query && typeof query.token === 'string') {
      token = query.token.trim();
    }
  }

  if (!token) return null;
  return verifyAuthToken(token);
}

export function requireAuth(request: FastifyRequest, reply: FastifyReply): string | null {
  const userId = getAuthenticatedUserId(request);
  if (!userId) {
    reply.status(401).send({ error: 'Faça login para continuar.' });
    return null;
  }
  return userId;
}

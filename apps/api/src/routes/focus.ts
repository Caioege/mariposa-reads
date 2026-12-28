import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';

const joinSchema = z.object({
  roomName: z.string().min(2).max(80),
  bookTitle: z.string().min(1).max(220),
  userBookId: z.string().max(191).optional(),
  targetMinutes: z.number().int().min(5).max(180).optional(),
});

export function registerFocusRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/focus-rooms', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const rooms = await repo.listFocusRooms(authUserId);
    return { rooms };
  });

  app.post('/api/focus-rooms/join', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = joinSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados da sala de foco inválidos.' });
    }
    const rooms = await repo.joinFocusRoom(authUserId, {
      roomName: parsed.data.roomName.trim(),
      bookTitle: parsed.data.bookTitle.trim(),
      userBookId: parsed.data.userBookId,
      targetMinutes: parsed.data.targetMinutes ?? 25,
    });
    return { rooms };
  });

  app.post('/api/focus-rooms/leave', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    await repo.leaveFocusRoom(authUserId);
    return { left: true };
  });
}

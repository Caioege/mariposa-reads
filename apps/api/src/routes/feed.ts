import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { FeedFilter } from '@mariposa/shared';
import { requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';

const targetTypeSchema = z.enum(['REVIEW', 'SESSION', 'NOTE']);

const likeSchema = z.object({
  userId: z.string().optional(),
  targetType: targetTypeSchema,
  targetId: z.string().min(1).max(191),
});

const commentSchema = z.object({
  userId: z.string().optional(),
  targetType: targetTypeSchema,
  targetId: z.string().min(1).max(191),
  content: z.string().min(1).max(1500),
  hasSpoiler: z.boolean().optional(),
});

const VALID_FILTERS: FeedFilter[] = [
  'all',
  'following',
  'tbr',
  'reviews',
  'quotes',
  'progress',
  'history',
];

export function registerFeedRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get<{ Querystring: { filter?: string } }>('/api/feed', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const rawFilter = (request.query.filter ?? 'all') as FeedFilter;
    const filter: FeedFilter = VALID_FILTERS.includes(rawFilter) ? rawFilter : 'all';
    const items = await repo.getFeed(authUserId, filter);
    return { filter, total: items.length, items };
  });

  app.post('/api/feed/like', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = likeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Parâmetros de curtida inválidos.' });
    }
    return repo.toggleFeedLike(authUserId, parsed.data.targetType, parsed.data.targetId);
  });

  app.post('/api/feed/comment', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = commentSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Comentário inválido.' });
    }
    const created = await repo.addFeedComment(
      authUserId,
      parsed.data.targetType,
      parsed.data.targetId,
      parsed.data.content.trim(),
      Boolean(parsed.data.hasSpoiler),
    );
    return reply.status(201).send(created);
  });
}

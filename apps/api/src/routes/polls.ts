import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';

const createPollSchema = z.object({
  question: z.string().min(3).max(240),
  options: z
    .array(
      z.object({
        label: z.string().min(1).max(160),
        bookId: z.string().max(191).optional(),
      }),
    )
    .min(2)
    .max(4),
});

const votePollSchema = z.object({
  optionId: z.string().min(1).max(191),
});

export function registerPollRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/polls', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const polls = await repo.listPolls(authUserId);
    return { total: polls.length, polls };
  });

  app.post('/api/polls', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = createPollSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Informe uma pergunta e de 2 a 4 opções.' });
    }
    const created = await repo.createPoll(
      authUserId,
      parsed.data.question.trim(),
      parsed.data.options.map((o) => ({ label: o.label.trim(), bookId: o.bookId })),
    );
    return reply.status(201).send(created);
  });

  app.post<{ Params: { id: string } }>('/api/polls/:id/vote', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = votePollSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Opção inválida.' });
    }
    const updated = await repo.votePoll(authUserId, request.params.id, parsed.data.optionId);
    if (!updated) {
      return reply.status(404).send({ error: 'Enquete ou opção não encontrada.' });
    }
    return updated;
  });

  app.delete<{ Params: { id: string } }>('/api/polls/:id', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const deleted = await repo.deletePoll(authUserId, request.params.id);
    if (!deleted) {
      return reply.status(404).send({ error: 'Enquete não encontrada.' });
    }
    return { deleted: true };
  });
}

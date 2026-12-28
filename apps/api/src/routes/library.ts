import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../lib/requestAuth';
import type { LibraryRepository } from '../repositories/types';

const statusSchema = z.enum(['want_to_read', 'reading', 'read', 'dnf']);
const formatSchema = z.enum(['physical', 'ebook', 'audiobook']);

const addBookSchema = z.object({
  userId: z.string().optional(),
  title: z.string().min(1).max(300),
  author: z.string().min(1).max(200),
  isbn13: z.string().max(13).optional(),
  isbn10: z.string().max(10).optional(),
  pages: z.number().int().min(1).max(5000).optional(),
  year: z.number().int().min(1000).max(2100).optional(),
  publisher: z.string().max(160).optional(),
  synopsis: z.string().max(4000).optional(),
  coverUrl: z.string().max(1000).optional(),
  genres: z.array(z.string()).max(10).optional(),
  externalSource: z.string().max(32).optional(),
  externalId: z.string().max(128).optional(),
  spineColor: z.string().max(16).optional(),
  spineAccent: z.string().max(16).optional(),
  spineTextColor: z.string().max(16).optional(),
  coverSecondary: z.string().max(16).optional(),
  coverMotif: z
    .enum(['sunburst', 'waves', 'moon', 'arch', 'grid', 'botanical', 'diamond', 'horizon'])
    .optional(),
  status: statusSchema.optional(),
  format: formatSchema.optional(),
  currentPage: z.number().int().min(0).optional(),
  rating: z.number().min(0.5).max(5).nullable().optional(),
  workType: z.enum(['book', 'fanfic', 'webnovel', 'comic']).optional(),
  seriesName: z.string().max(180).optional(),
  seriesOrder: z.number().min(0).max(999).optional(),
  sourceUrl: z.string().max(500).optional(),
  moods: z.array(z.string().max(40)).max(8).optional(),
});

const reviewCriteriaSchema = z.object({
  plot: z.number().min(0.5).max(5).optional(),
  characters: z.number().min(0.5).max(5).optional(),
  writing: z.number().min(0.5).max(5).optional(),
  pace: z.number().min(0.5).max(5).optional(),
});

const updateBookSchema = z.object({
  status: statusSchema.optional(),
  format: formatSchema.optional(),
  currentPage: z.number().int().min(0).optional(),
  rating: z.number().min(0.5).max(5).nullable().optional(),
  isFavorite: z.boolean().optional(),
  favoriteRank: z.number().int().min(1).max(4).nullable().optional(),
  review: z.string().max(4000).nullable().optional(),
  reviewHasSpoiler: z.boolean().optional(),
  reviewCriteria: reviewCriteriaSchema.nullable().optional(),
  moods: z.array(z.string().max(40)).max(8).optional(),
  seriesName: z.string().max(180).nullable().optional(),
  seriesOrder: z.number().min(0).max(999).nullable().optional(),
  workType: z.enum(['book', 'fanfic', 'webnovel', 'comic']).optional(),
  spineColor: z.string().max(16).optional(),
  spineAccent: z.string().max(16).optional(),
  coverUrl: z.string().max(1000).nullable().optional(),
  startedAt: z.string().nullable().optional(),
  finishedAt: z.string().nullable().optional(),
});

const addNoteSchema = z.object({
  content: z.string().min(1).max(2000),
  page: z.number().int().min(0).max(5000).optional(),
  isQuote: z.boolean().optional(),
  isPrivate: z.boolean().optional(),
  spoilerPage: z.number().int().min(1).max(5000).optional(),
});

const createBuddyReadSchema = z.object({
  bookId: z.string().min(1),
  memberUserIds: z.array(z.string().min(1)).min(2).max(10),
});

export function registerLibraryRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/library', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    return repo.getLibrary(authUserId);
  });

  app.post('/api/library/books', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = addBookSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados do livro inválidos', details: parsed.error.flatten() });
    }
    const created = await repo.addBook(authUserId, parsed.data);
    return reply.status(201).send(created);
  });

  app.patch<{ Params: { id: string } }>('/api/library/books/:id', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = updateBookSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Atualização inválida', details: parsed.error.flatten() });
    }
    const updated = await repo.updateUserBook(request.params.id, parsed.data, authUserId);
    if (!updated) return reply.status(404).send({ error: 'Livro não encontrado na sua estante.' });
    return updated;
  });

  app.delete<{ Params: { id: string } }>('/api/library/books/:id', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const ok = await repo.deleteUserBook(request.params.id, authUserId);
    if (!ok) return reply.status(404).send({ error: 'Livro não encontrado na sua estante.' });
    return { deleted: true };
  });

  app.post<{ Params: { id: string } }>('/api/library/books/:id/notes', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = addNoteSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Nota inválida', details: parsed.error.flatten() });
    }
    const created = await repo.addNote(request.params.id, parsed.data, authUserId);
    if (!created) return reply.status(404).send({ error: 'Livro não encontrado na sua estante.' });
    return reply.status(201).send(created);
  });

  app.delete<{ Params: { noteId: string } }>('/api/library/notes/:noteId', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const ok = await repo.deleteNote(request.params.noteId, authUserId);
    if (!ok) return reply.status(404).send({ error: 'Nota não encontrada.' });
    return { deleted: true };
  });

  app.post('/api/buddy-reads', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const parsed = createBuddyReadSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: parsed.error.flatten() });
    }
    const memberSet = new Set(parsed.data.memberUserIds);
    memberSet.add(authUserId);
    if (memberSet.size < 2) {
      return reply.status(400).send({ error: 'Escolha ao menos outro leitor para ler junto.' });
    }
    const created = await repo.createBuddyRead(parsed.data.bookId, Array.from(memberSet));
    if (!created) return reply.status(404).send({ error: 'Livro não encontrado.' });
    return reply.status(201).send(created);
  });
}

import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  bookendTheme: z.string().min(1).max(40).optional(),
  shelfBookends: z.record(z.string(), z.string().min(1).max(32)).optional(),
});

const avatarSchema = z.object({
  dataUrl: z.string().max(850_000).optional(),
  remove: z.boolean().optional(),
});

const AVATAR_MIME_TO_EXT: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

const EXT_TO_MIME: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const SAFE_AVATAR_FILENAME = /^[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/;
const MAX_AVATAR_BYTES = 500 * 1024;

function getAvatarsDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, '..', '..', 'uploads', 'avatars');
}

async function cleanupPreviousAvatars(dir: string, userId: string) {
  try {
    if (!existsSync(dir)) return;
    const files = await fs.readdir(dir);
    const prefix = `${userId}-`;
    await Promise.all(
      files
        .filter((file) => file.startsWith(prefix))
        .map((file) => fs.unlink(path.join(dir, file)).catch(() => {})),
    );
  } catch {
    // ignora erro de limpeza
  }
}

export function registerUserRoutes(app: FastifyInstance, repo: LibraryRepository) {
  app.get('/api/users', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    const users = await repo.listUsers(authUserId);
    return { users };
  });

  app.post<{ Params: { id: string } }>('/api/users/:id/follow', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    if (request.params.id === authUserId) {
      return reply.status(400).send({ error: 'Você não pode seguir a si mesmo.' });
    }
    const result = await repo.toggleFollow(authUserId, request.params.id);
    return result;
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

  app.post<{ Params: { id: string } }>('/api/users/:id/avatar', async (request, reply) => {
    const authUserId = requireAuth(request, reply);
    if (!authUserId) return;
    if (request.params.id !== authUserId) {
      return reply.status(403).send({ error: 'Você só pode alterar sua própria foto.' });
    }

    const parsed = avatarSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Envie uma imagem válida (até 500KB).' });
    }

    const avatarsDir = getAvatarsDir();

    if (parsed.data.remove) {
      await cleanupPreviousAvatars(avatarsDir, authUserId);
      const updated = await repo.updateUser(authUserId, { avatarUrl: null });
      if (!updated) return reply.status(404).send({ error: 'Usuário não encontrado.' });
      return updated;
    }

    const raw = parsed.data.dataUrl?.trim() ?? '';
    const match = raw.match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return reply.status(400).send({ error: 'Formato inválido. Use PNG, JPG ou WebP.' });
    }

    const mime = match[1];
    const ext = AVATAR_MIME_TO_EXT[mime];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length < 32 || buffer.length > MAX_AVATAR_BYTES) {
      return reply.status(400).send({ error: 'A foto precisa ter no máximo 500KB.' });
    }

    await fs.mkdir(avatarsDir, { recursive: true });
    await cleanupPreviousAvatars(avatarsDir, authUserId);

    const fileName = `${authUserId}-${Date.now()}.${ext}`;
    await fs.writeFile(path.join(avatarsDir, fileName), buffer);

    const updated = await repo.updateUser(authUserId, { avatarUrl: `/api/avatars/${fileName}` });
    if (!updated) return reply.status(404).send({ error: 'Usuário não encontrado.' });
    return updated;
  });

  app.get<{ Params: { filename: string } }>('/api/avatars/:filename', async (request, reply) => {
    const fileName = request.params.filename;
    if (!SAFE_AVATAR_FILENAME.test(fileName)) {
      return reply.status(400).send({ error: 'Nome de arquivo inválido.' });
    }

    const avatarsDir = getAvatarsDir();
    const targetPath = path.resolve(avatarsDir, fileName);
    if (!targetPath.startsWith(avatarsDir + path.sep) || !existsSync(targetPath)) {
      return reply.status(404).send({ error: 'Avatar não encontrado.' });
    }

    const ext = path.extname(targetPath).toLowerCase();
    const buffer = await fs.readFile(targetPath);
    reply.header('Content-Type', EXT_TO_MIME[ext] ?? 'image/webp');
    reply.header('Cache-Control', 'public, max-age=31536000, immutable');
    return reply.send(buffer);
  });
}

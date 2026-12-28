import 'dotenv/config';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { isUsingDefaultAuthSecret } from './lib/auth';
import { checkDatabaseConnection, getPrismaClient } from './lib/prisma';
import { MemoryLibraryRepository } from './repositories/memoryRepo';
import { PrismaLibraryRepository } from './repositories/prismaRepo';
import type { LibraryRepository } from './repositories/types';
import { registerHealthRoutes } from './routes/health';
import { registerAuthRoutes } from './routes/auth';
import { registerUserRoutes } from './routes/users';
import { registerBookRoutes } from './routes/books';
import { registerLibraryRoutes } from './routes/library';
import { registerShelfRoutes } from './routes/shelves';
import { registerStatsRoutes } from './routes/stats';
import { registerImportRoutes } from './routes/imports';
import { registerFeedRoutes } from './routes/feed';
import { registerPollRoutes } from './routes/polls';
import { registerFocusRoutes } from './routes/focus';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

function resolveCorsOrigin(): boolean | string[] {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw) return true;
  const list = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return list.length > 0 ? list : true;
}

async function registerStaticWeb(app: FastifyInstance) {
  if (process.env.SERVE_WEB === 'false') return false;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const distDir = path.resolve(here, '..', '..', 'web', 'dist');
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!existsSync(indexHtmlPath)) return false;

  app.setNotFoundHandler(async (request, reply) => {
    const cleanPath = (request.raw.url ?? '/').split('?')[0] ?? '/';
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return reply.status(404).send({ error: 'Rota não encontrada.' });
    }
    if (cleanPath.startsWith('/api/')) {
      return reply.status(404).send({ error: 'Endpoint da API não encontrado.' });
    }

    const decoded = decodeURIComponent(cleanPath);
    const relativeTarget = decoded.replace(/^\/+/, '');
    const candidate = path.resolve(distDir, relativeTarget);

    // Proteção contra path traversal
    if (
      relativeTarget &&
      candidate.startsWith(distDir + path.sep) &&
      existsSync(candidate)
    ) {
      const stat = await fs.stat(candidate);
      if (stat.isFile()) {
        const ext = path.extname(candidate).toLowerCase();
        const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
        const isImmutableAsset = relativeTarget.startsWith('assets/');
        reply.header('Content-Type', mime);
        reply.header(
          'Cache-Control',
          isImmutableAsset ? 'public, max-age=31536000, immutable' : 'no-cache, must-revalidate',
        );
        const body = await fs.readFile(candidate);
        return reply.send(body);
      }
    }

    const html = await fs.readFile(indexHtmlPath, 'utf8');
    reply.header('Content-Type', 'text/html; charset=utf-8');
    reply.header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    reply.header('Pragma', 'no-cache');
    reply.header('Expires', '0');
    return reply.send(html);
  });

  return true;
}

async function bootstrap() {
  const app = Fastify({ logger: false });

  if (process.env.NODE_ENV === 'production' && isUsingDefaultAuthSecret()) {
    console.warn(
      '⚠️ [Mariposa API] AUTH_SECRET não definido em produção! Configure uma chave aleatória longa em AUTH_SECRET.',
    );
  }

  await app.register(cors, {
    origin: resolveCorsOrigin(),
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  const dbStatus = await checkDatabaseConnection();
  let repo: LibraryRepository;

  if (dbStatus.connected) {
    repo = new PrismaLibraryRepository(getPrismaClient());
    console.log('🦋 [Mariposa API] MySQL 8.0 conectado — persistência real ativa.');
  } else {
    repo = new MemoryLibraryRepository();
    console.log(`🦋 [Mariposa API] ${dbStatus.message}`);
  }

  registerHealthRoutes(app, repo, {
    storage: repo.kind,
    databaseConfigured: dbStatus.configured,
    databaseConnected: dbStatus.connected,
    message: dbStatus.message,
  });
  registerAuthRoutes(app, repo);
  registerUserRoutes(app, repo);
  registerBookRoutes(app, repo);
  registerLibraryRoutes(app, repo);
  registerShelfRoutes(app, repo);
  registerStatsRoutes(app, repo);
  registerFeedRoutes(app, repo);
  registerPollRoutes(app, repo);
  registerFocusRoutes(app, repo);
  registerImportRoutes(app, repo);

  const servingWeb = await registerStaticWeb(app);

  const port = Number(process.env.PORT ?? 3333);
  await app.listen({ port, host: '0.0.0.0' });
  console.log(
    `🚀 [Mariposa API] ouvindo em http://127.0.0.1:${port}${servingWeb ? ' (servindo Web PWA em /)' : ''}`,
  );
}

bootstrap().catch((err) => {
  console.error('❌ Falha ao iniciar Mariposa API:', err);
  process.exit(1);
});

import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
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

async function bootstrap() {
  const app = Fastify({ logger: false });

  await app.register(cors, {
    origin: true,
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
  registerImportRoutes(app, repo);

  const port = Number(process.env.PORT ?? 3333);
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`🚀 [Mariposa API] ouvindo em http://127.0.0.1:${port}`);
}

bootstrap().catch((err) => {
  console.error('❌ Falha ao iniciar Mariposa API:', err);
  process.exit(1);
});

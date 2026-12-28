import type { FastifyInstance } from 'fastify';
import type { ApiHealth } from '@mariposa/shared';
import type { LibraryRepository } from '../repositories/types';
import { getCoverCacheStats } from '../services/coverProxy';

export function registerHealthRoutes(
  app: FastifyInstance,
  repo: LibraryRepository,
  info: {
    storage: 'mysql' | 'memory';
    databaseConfigured: boolean;
    databaseConnected: boolean;
    message: string;
  },
) {
  app.get('/api/health', async (): Promise<ApiHealth> => {
    const [catalogBooksCount, coverStats] = await Promise.all([
      repo.getCatalogCount(),
      getCoverCacheStats(),
    ]);

    return {
      ok: true,
      storage: info.storage,
      databaseConfigured: info.databaseConfigured,
      databaseConnected: info.databaseConnected,
      message: info.message,
      googleBooksKeyConfigured: Boolean(process.env.GOOGLE_BOOKS_API_KEY?.trim()),
      catalogBooksCount,
      cachedCoversCount: coverStats.files,
    };
  });
}

import type { FastifyInstance } from 'fastify';
import type { ApiHealth } from '@mariposa/shared';

export function registerHealthRoutes(
  app: FastifyInstance,
  info: {
    storage: 'mysql' | 'memory';
    databaseConfigured: boolean;
    databaseConnected: boolean;
    message: string;
  },
) {
  app.get('/api/health', async (): Promise<ApiHealth> => ({
    ok: true,
    storage: info.storage,
    databaseConfigured: info.databaseConfigured,
    databaseConnected: info.databaseConnected,
    message: info.message,
    googleBooksKeyConfigured: Boolean(process.env.GOOGLE_BOOKS_API_KEY?.trim()),
  }));
}

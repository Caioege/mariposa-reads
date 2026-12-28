import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

let cachedClient: PrismaClient | null = null;

export function isDatabaseUrlConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim() ?? '';
  if (!url) return false;
  if (url.includes('SUA_SENHA') || url.includes('YOUR_PASSWORD')) return false;
  return url.startsWith('mysql://');
}

export function getPrismaClient(): PrismaClient {
  if (!cachedClient) {
    cachedClient = new PrismaClient({
      log: ['warn', 'error'],
    });
  }
  return cachedClient;
}

export async function checkDatabaseConnection(): Promise<{
  configured: boolean;
  connected: boolean;
  message: string;
}> {
  if (!isDatabaseUrlConfigured()) {
    return {
      configured: false,
      connected: false,
      message:
        'MySQL ainda não configurado em apps/api/.env — rodando em modo demonstração em memória com busca real de livros.',
    };
  }

  try {
    const prisma = getPrismaClient();
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    return {
      configured: true,
      connected: true,
      message: 'Conectado ao MySQL 8.0 com persistência real.',
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      configured: true,
      connected: false,
      message: `Não foi possível conectar ao MySQL (${detail.slice(0, 120)}). Fallback ativo em memória.`,
    };
  }
}

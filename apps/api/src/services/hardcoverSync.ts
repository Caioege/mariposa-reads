import crypto from 'node:crypto';
import type { ImportPreviewRow, ReadingStatus } from '@mariposa/shared';

const HARDCOVER_ENDPOINT = 'https://api.hardcover.app/v1/graphql';

function getEncryptionKey(): Buffer {
  const secret =
    process.env.AUTH_SECRET?.trim() || 'mariposa-local-dev-secret-change-in-production';
  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptSecret(plainText: string): string {
  const iv = crypto.randomBytes(12);
  const key = getEncryptionKey();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(cipherText: string): string {
  const parts = cipherText.split(':');
  if (parts.length !== 3) {
    throw new Error('Formato de segredo inválido.');
  }
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex'),
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

async function queryHardcover<T>(token: string, query: string): Promise<T> {
  const cleanToken = token.trim().replace(/^Bearer\s+/i, '');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(HARDCOVER_ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cleanToken}`,
      },
      body: JSON.stringify({ query }),
    });
    if (!res.ok) {
      throw new Error(`Hardcover respondeu HTTP ${res.status}`);
    }
    const json = (await res.json()) as { data?: T; errors?: Array<{ message?: string }> };
    if (json.errors?.length) {
      throw new Error(json.errors[0].message || 'Erro GraphQL no Hardcover');
    }
    if (!json.data) {
      throw new Error('Resposta vazia do Hardcover');
    }
    return json.data;
  } finally {
    clearTimeout(timeout);
  }
}

export async function verifyHardcoverToken(
  token: string,
): Promise<{ id: number; username: string }> {
  const data = await queryHardcover<{ me?: Array<{ id: number; username: string }> | { id: number; username: string } }>(
    token,
    `query { me { id username } }`,
  );
  const me = Array.isArray(data.me) ? data.me[0] : data.me;
  if (!me?.username) {
    throw new Error('Token do Hardcover inválido ou sem acesso ao perfil.');
  }
  return me;
}

function mapHardcoverStatus(statusId?: number): ReadingStatus {
  if (statusId === 2) return 'reading';
  if (statusId === 3) return 'read';
  if (statusId === 5) return 'dnf';
  return 'want_to_read';
}

export async function fetchHardcoverBooks(token: string): Promise<ImportPreviewRow[]> {
  const query = `
    query {
      me {
        user_books(limit: 100) {
          status_id
          rating
          book {
            title
            pages
            cached_contributors
            editions(limit: 1) {
              isbn_13
            }
          }
        }
      }
    }
  `;

  type ResponseShape = {
    me?: Array<{
      user_books?: Array<{
        status_id?: number;
        rating?: number | null;
        book?: {
          title?: string;
          pages?: number | null;
          cached_contributors?: Array<{ author?: { name?: string } }>;
          editions?: Array<{ isbn_13?: string }>;
        };
      }>;
    }>;
  };

  const data = await queryHardcover<ResponseShape>(token, query);
  const list = data.me?.[0]?.user_books ?? [];

  return list
    .filter((ub) => ub.book?.title)
    .map((ub, idx) => {
      const b = ub.book!;
      const author =
        b.cached_contributors?.map((c) => c.author?.name).filter(Boolean).join(', ') ||
        'Autor desconhecido';
      const status = mapHardcoverStatus(ub.status_id);
      const rating =
        typeof ub.rating === 'number' && ub.rating > 0
          ? Math.round(Math.min(5, Math.max(0.5, ub.rating)) * 2) / 2
          : null;

      return {
        tempId: `hc-${idx}-${b.title!.slice(0, 10)}`,
        source: 'generic',
        title: b.title!,
        author,
        isbn13: b.editions?.[0]?.isbn_13,
        pages: b.pages && b.pages > 0 ? b.pages : undefined,
        status,
        format: 'physical',
        rating,
        shelves: ['Hardcover'],
        readCount: status === 'read' ? 1 : 0,
      };
    });
}

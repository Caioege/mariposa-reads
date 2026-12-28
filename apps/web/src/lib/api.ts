import type {
  AddBookPayload,
  ApiHealth,
  BookSearchResult,
  ImportResultSummary,
  LibraryResponse,
  ReadingNote,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Erro HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // ignora
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export function getCoverProxyUrl(coverUrl?: string): string | undefined {
  if (!coverUrl) return undefined;
  if (coverUrl.startsWith('/api/books/cover-proxy')) return coverUrl;
  return `/api/books/cover-proxy?url=${encodeURIComponent(coverUrl)}`;
}

export function getExportUrl(format: 'csv' | 'json', userId?: string): string {
  const params = new URLSearchParams({ format });
  if (userId) params.set('userId', userId);
  return `/api/imports/export?${params.toString()}`;
}

export async function getHealth(): Promise<ApiHealth> {
  return requestJson<ApiHealth>('/api/health');
}

export async function listUsers(): Promise<UserProfile[]> {
  const data = await requestJson<{ users: UserProfile[] }>('/api/users');
  return data.users;
}

export async function getLibrary(userId?: string): Promise<LibraryResponse> {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
  return requestJson<LibraryResponse>(`/api/library${query}`);
}

export async function searchBooks(query: string): Promise<BookSearchResult[]> {
  const data = await requestJson<{ results: BookSearchResult[] }>(
    `/api/books/search?q=${encodeURIComponent(query)}`,
  );
  return data.results;
}

export async function addBookToLibrary(payload: AddBookPayload): Promise<UserBook> {
  return requestJson<UserBook>('/api/library/books', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateUserBook(
  userBookId: string,
  payload: UpdateUserBookPayload,
): Promise<UserBook> {
  return requestJson<UserBook>(`/api/library/books/${encodeURIComponent(userBookId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteUserBook(userBookId: string): Promise<void> {
  await requestJson<{ deleted: boolean }>(
    `/api/library/books/${encodeURIComponent(userBookId)}`,
    { method: 'DELETE' },
  );
}

export async function addReadingNote(
  userBookId: string,
  payload: {
    content: string;
    page?: number;
    isQuote?: boolean;
    isPrivate?: boolean;
    spoilerPage?: number;
  },
): Promise<ReadingNote> {
  return requestJson<ReadingNote>(
    `/api/library/books/${encodeURIComponent(userBookId)}/notes`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function importCsvToServer(payload: {
  userId?: string;
  fileName?: string;
  csvText: string;
}): Promise<{ summary: ImportResultSummary; library: LibraryResponse }> {
  return requestJson('/api/imports/csv', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

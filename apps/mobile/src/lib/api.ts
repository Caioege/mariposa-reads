import type {
  AddBookPayload,
  BookSearchResult,
  LibraryResponse,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';

const DEFAULT_API_URL = 'http://192.168.1.219:3333';

let apiBaseUrl = DEFAULT_API_URL;

export function getApiBaseUrl(): string {
  return apiBaseUrl;
}

export function setApiBaseUrl(url: string) {
  apiBaseUrl = url.replace(/\/+$/, '');
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function listUsers(): Promise<UserProfile[]> {
  const data = await fetchJson<{ users: UserProfile[] }>('/api/users');
  return data.users;
}

export async function getLibrary(userId?: string): Promise<LibraryResponse> {
  const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
  return fetchJson<LibraryResponse>(`/api/library${q}`);
}

export async function searchBooks(query: string): Promise<BookSearchResult[]> {
  const data = await fetchJson<{ results: BookSearchResult[] }>(
    `/api/books/search?q=${encodeURIComponent(query)}`,
  );
  return data.results;
}

export async function addBook(payload: AddBookPayload): Promise<UserBook> {
  return fetchJson<UserBook>('/api/library/books', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateBook(
  userBookId: string,
  payload: UpdateUserBookPayload,
): Promise<UserBook> {
  return fetchJson<UserBook>(`/api/library/books/${encodeURIComponent(userBookId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

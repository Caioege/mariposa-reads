import type {
  AddBookPayload,
  AuthResponse,
  BookSearchResult,
  LibraryResponse,
  OAuthProvidersConfig,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';

const DEFAULT_API_URL = 'http://192.168.1.219:3333';

let apiBaseUrl = DEFAULT_API_URL;
let authToken: string | null = null;

export function getApiBaseUrl(): string {
  return apiBaseUrl;
}

export function setApiBaseUrl(url: string) {
  apiBaseUrl = url.replace(/\/+$/, '');
}

export function setMobileAuthToken(token: string | null) {
  authToken = token;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) msg = body.error;
    } catch {
      // ignora
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export async function getOAuthProviders(): Promise<OAuthProvidersConfig> {
  return fetchJson<OAuthProvidersConfig>('/api/auth/providers');
}

export async function loginWithGoogle(idToken: string): Promise<AuthResponse> {
  const res = await fetchJson<AuthResponse>('/api/auth/oauth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
  authToken = res.token;
  return res;
}

export async function loginWithApple(payload: {
  idToken: string;
  name?: string;
  email?: string;
}): Promise<AuthResponse> {
  const res = await fetchJson<AuthResponse>('/api/auth/oauth/apple', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  authToken = res.token;
  return res;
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

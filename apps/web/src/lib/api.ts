import type {
  AddBookPayload,
  ApiHealth,
  AuthResponse,
  Book,
  BookDetailsResponse,
  BookSearchResult,
  BuddyRead,
  CustomShelf,
  FeedCommentItem,
  FeedFilter,
  FeedItem,
  FeedPollItem,
  FeedTargetType,
  FocusRoomSummary,
  HardcoverStatus,
  ImportResultSummary,
  LibraryResponse,
  OAuthProvidersConfig,
  ReadingNote,
  ReadingStatsResponse,
  TrendingBookItem,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';

const TOKEN_STORAGE_KEY = 'mariposa_auth_token';

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignora
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
  if (
    coverUrl.startsWith('/api/') ||
    coverUrl.startsWith('/') ||
    coverUrl.startsWith('data:') ||
    coverUrl.startsWith('blob:')
  ) {
    return coverUrl;
  }
  return `/api/books/cover-proxy?url=${encodeURIComponent(coverUrl)}`;
}

export async function downloadExport(format: 'csv' | 'json'): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(`/api/imports/export?format=${format}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Não foi possível exportar sua biblioteca.');
  }
  const blob = await res.blob();
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName =
    format === 'json'
      ? `mariposa-biblioteca-${dateStamp}.json`
      : `mariposa-goodreads-${dateStamp}.csv`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function getExportUrl(format: 'csv' | 'json', userId?: string): string {
  const params = new URLSearchParams({ format });
  if (userId) params.set('userId', userId);
  const token = getStoredToken();
  if (token) params.set('token', token);
  return `/api/imports/export?${params.toString()}`;
}

export async function getHealth(): Promise<ApiHealth> {
  return requestJson<ApiHealth>('/api/health');
}

export async function login(identifier: string, password: string): Promise<AuthResponse> {
  const res = await requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  setStoredToken(res.token);
  return res;
}

export async function register(payload: {
  name: string;
  handle: string;
  email: string;
  password: string;
  yearlyGoal?: number;
  theme?: 'dark' | 'light';
}): Promise<AuthResponse> {
  const res = await requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setStoredToken(res.token);
  return res;
}

export async function getMe(): Promise<UserProfile> {
  const data = await requestJson<{ user: UserProfile }>('/api/auth/me');
  return data.user;
}

export async function getOAuthProviders(): Promise<OAuthProvidersConfig> {
  return requestJson<OAuthProvidersConfig>('/api/auth/providers');
}

export async function loginWithGoogle(idToken: string): Promise<AuthResponse> {
  const res = await requestJson<AuthResponse>('/api/auth/oauth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
  setStoredToken(res.token);
  return res;
}

export async function loginWithApple(payload: {
  idToken: string;
  name?: string;
  email?: string;
}): Promise<AuthResponse> {
  const res = await requestJson<AuthResponse>('/api/auth/oauth/apple', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setStoredToken(res.token);
  return res;
}

export async function listUsers(): Promise<UserProfile[]> {
  const data = await requestJson<{ users: UserProfile[] }>('/api/users');
  return data.users;
}

export async function updateUserProfile(
  id: string,
  payload: Partial<
    Pick<
      UserProfile,
      'name' | 'bio' | 'yearlyGoal' | 'shelfTheme' | 'theme' | 'bookendTheme' | 'shelfBookends'
    >
  >,
): Promise<UserProfile> {
  return requestJson<UserProfile>(`/api/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function uploadUserAvatar(id: string, dataUrl: string): Promise<UserProfile> {
  return requestJson<UserProfile>(`/api/users/${encodeURIComponent(id)}/avatar`, {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
}

export async function removeUserAvatar(id: string): Promise<UserProfile> {
  return requestJson<UserProfile>(`/api/users/${encodeURIComponent(id)}/avatar`, {
    method: 'POST',
    body: JSON.stringify({ remove: true }),
  });
}

export async function getLibrary(_userId?: string): Promise<LibraryResponse> {
  return requestJson<LibraryResponse>('/api/library');
}

export interface SearchBooksResponse {
  results: BookSearchResult[];
  fromLocalCount: number;
  fetchedOnlineCount: number;
}

export async function searchBooks(
  query: string,
  options?: { fresh?: boolean },
): Promise<SearchBooksResponse> {
  const params = new URLSearchParams({ q: query });
  if (options?.fresh) params.set('fresh', '1');
  const data = await requestJson<{
    results: BookSearchResult[];
    fromLocalCount?: number;
    fetchedOnlineCount?: number;
  }>(`/api/books/search?${params.toString()}`);
  return {
    results: data.results,
    fromLocalCount: data.fromLocalCount ?? 0,
    fetchedOnlineCount: data.fetchedOnlineCount ?? 0,
  };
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

export async function createShelf(payload: {
  userId?: string;
  name: string;
  description?: string;
  isPublic?: boolean;
  bookendTheme?: string;
  woodTheme?: 'walnut' | 'oak' | 'espresso';
  bookIds?: string[];
}): Promise<CustomShelf> {
  return requestJson<CustomShelf>('/api/shelves', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateShelf(
  shelfId: string,
  payload: {
    userId?: string;
    name?: string;
    description?: string | null;
    isPublic?: boolean;
    bookendTheme?: string;
    woodTheme?: 'walnut' | 'oak' | 'espresso' | null;
    bookIds?: string[];
  },
): Promise<CustomShelf> {
  return requestJson<CustomShelf>(`/api/shelves/${encodeURIComponent(shelfId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function reorderShelves(
  userId: string,
  shelfIds: string[],
): Promise<CustomShelf[]> {
  const data = await requestJson<{ shelves: CustomShelf[] }>('/api/shelves/reorder', {
    method: 'PUT',
    body: JSON.stringify({ userId, shelfIds }),
  });
  return data.shelves;
}

export async function deleteShelf(shelfId: string, userId?: string): Promise<void> {
  const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
  await requestJson<{ deleted: boolean }>(`/api/shelves/${encodeURIComponent(shelfId)}${q}`, {
    method: 'DELETE',
  });
}

export async function toggleBookInShelf(
  shelfId: string,
  userBookId: string,
): Promise<CustomShelf> {
  return requestJson<CustomShelf>(`/api/shelves/${encodeURIComponent(shelfId)}/toggle`, {
    method: 'POST',
    body: JSON.stringify({ userBookId }),
  });
}

export async function createBuddyRead(
  bookId: string,
  memberUserIds: string[],
): Promise<BuddyRead> {
  return requestJson<BuddyRead>('/api/buddy-reads', {
    method: 'POST',
    body: JSON.stringify({ bookId, memberUserIds }),
  });
}

export async function logReadingSession(payload: {
  userId?: string;
  userBookId: string;
  startPage: number;
  endPage: number;
  durationMinutes: number;
  note?: string;
}): Promise<{ id: string; userBook: UserBook | null }> {
  return requestJson('/api/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getReadingStats(
  _userId?: string,
  year = new Date().getFullYear(),
): Promise<ReadingStatsResponse> {
  const params = new URLSearchParams({ year: String(year) });
  return requestJson<ReadingStatsResponse>(`/api/stats?${params.toString()}`);
}

export async function importCsvToServer(payload: {
  userId?: string;
  fileName?: string;
  csvText: string;
  enrichCovers?: boolean;
}): Promise<{ summary: ImportResultSummary; library: LibraryResponse }> {
  return requestJson('/api/imports/csv', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function importKindleClippings(payload: {
  userId?: string;
  text: string;
}): Promise<{
  summary: { booksTouched: number; notesAdded: number; groupsCount: number };
  library: LibraryResponse;
}> {
  return requestJson('/api/imports/kindle', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getHardcoverStatus(_userId?: string): Promise<HardcoverStatus> {
  return requestJson<HardcoverStatus>('/api/integrations/hardcover');
}

export async function connectHardcover(userId: string, token: string): Promise<HardcoverStatus> {
  return requestJson<HardcoverStatus>('/api/integrations/hardcover/connect', {
    method: 'POST',
    body: JSON.stringify({ userId, token }),
  });
}

export async function syncHardcover(
  userId: string,
): Promise<{ summary: ImportResultSummary; library: LibraryResponse }> {
  return requestJson('/api/integrations/hardcover/sync', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export async function getTrendingBooks(): Promise<TrendingBookItem[]> {
  const data = await requestJson<{ books: TrendingBookItem[] }>('/api/books/trending');
  return data.books;
}

export async function getBookDetails(
  bookIdOrIsbn: string,
  _userId?: string,
): Promise<BookDetailsResponse> {
  return requestJson<BookDetailsResponse>(
    `/api/books/${encodeURIComponent(bookIdOrIsbn)}/details`,
  );
}

export async function ensureCatalogBook(book: BookSearchResult): Promise<Book> {
  return requestJson<Book>('/api/books/ensure', {
    method: 'POST',
    body: JSON.stringify(book),
  });
}

export async function hydrateMissingCovers(): Promise<{ checked: number; updated: number }> {
  return requestJson('/api/books/hydrate-covers', { method: 'POST' });
}

export async function getFeed(
  _userId: string | undefined,
  filter: FeedFilter = 'all',
): Promise<FeedItem[]> {
  const params = new URLSearchParams({ filter });
  const data = await requestJson<{ items: FeedItem[] }>(`/api/feed?${params.toString()}`);
  return data.items;
}

export async function toggleFeedLike(payload: {
  userId?: string;
  targetType: FeedTargetType;
  targetId: string;
}): Promise<{ liked: boolean; likesCount: number }> {
  return requestJson('/api/feed/like', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function addFeedComment(payload: {
  userId?: string;
  targetType: FeedTargetType;
  targetId: string;
  content: string;
  hasSpoiler?: boolean;
}): Promise<FeedCommentItem> {
  return requestJson<FeedCommentItem>('/api/feed/comment', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadBookCover(dataUrl: string): Promise<{ coverUrl: string }> {
  return requestJson<{ coverUrl: string }>('/api/books/cover-upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
}

export async function toggleFollowUser(
  targetUserId: string,
): Promise<{ following: boolean; followersCount: number }> {
  return requestJson(`/api/users/${encodeURIComponent(targetUserId)}/follow`, {
    method: 'POST',
  });
}

export async function listPolls(): Promise<FeedPollItem[]> {
  const data = await requestJson<{ polls: FeedPollItem[] }>('/api/polls');
  return data.polls;
}

export async function createPoll(payload: {
  question: string;
  options: { label: string; bookId?: string }[];
}): Promise<FeedPollItem> {
  return requestJson<FeedPollItem>('/api/polls', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function votePoll(pollId: string, optionId: string): Promise<FeedPollItem> {
  return requestJson<FeedPollItem>(`/api/polls/${encodeURIComponent(pollId)}/vote`, {
    method: 'POST',
    body: JSON.stringify({ optionId }),
  });
}

export async function deletePoll(pollId: string): Promise<void> {
  await requestJson(`/api/polls/${encodeURIComponent(pollId)}`, { method: 'DELETE' });
}

export async function listFocusRooms(): Promise<FocusRoomSummary[]> {
  const data = await requestJson<{ rooms: FocusRoomSummary[] }>('/api/focus-rooms');
  return data.rooms;
}

export async function joinFocusRoom(payload: {
  roomName: string;
  bookTitle: string;
  userBookId?: string;
  targetMinutes: number;
}): Promise<FocusRoomSummary[]> {
  const data = await requestJson<{ rooms: FocusRoomSummary[] }>('/api/focus-rooms/join', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.rooms;
}

export async function leaveFocusRoom(): Promise<void> {
  await requestJson('/api/focus-rooms/leave', { method: 'POST' });
}

import type {
  AddBookPayload,
  BookSearchResult,
  BuddyRead,
  CustomShelf,
  HardcoverStatus,
  ImportPreviewRow,
  ImportResultSummary,
  ImportSource,
  LibraryResponse,
  ReadingNote,
  ReadingStatsResponse,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';

export interface CreateUserInput {
  name: string;
  handle: string;
  email: string;
  password?: string;
  bio?: string;
  yearlyGoal?: number;
}

export interface AddNoteInput {
  content: string;
  page?: number;
  isQuote?: boolean;
  isPrivate?: boolean;
  spoilerPage?: number;
}

export interface LogSessionInput {
  userBookId: string;
  startPage: number;
  endPage: number;
  durationMinutes: number;
  note?: string;
}

export interface UpsertOAuthUserInput {
  provider: 'google' | 'apple';
  providerAccountId: string;
  email?: string;
  name?: string;
  avatarUrl?: string;
}

export interface LibraryRepository {
  readonly kind: 'mysql' | 'memory';
  listUsers(): Promise<UserProfile[]>;
  getUserById(id: string): Promise<UserProfile | null>;
  authenticateUser(identifier: string, password: string): Promise<UserProfile | null>;
  registerUser(input: CreateUserInput & { password: string }): Promise<UserProfile>;
  upsertOAuthUser(input: UpsertOAuthUserInput): Promise<UserProfile>;
  createUser(input: CreateUserInput): Promise<UserProfile>;
  updateUser(
    id: string,
    input: Partial<Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme'>>,
  ): Promise<UserProfile | null>;
  getLibrary(userId?: string): Promise<LibraryResponse>;
  searchLocalBooks(query: string): Promise<BookSearchResult[]>;
  findLocalBookByIsbn(isbn: string): Promise<BookSearchResult | null>;
  upsertCatalogBooks(books: BookSearchResult[]): Promise<BookSearchResult[]>;
  getCatalogCount(): Promise<number>;
  addBook(userId: string | undefined, payload: AddBookPayload): Promise<UserBook>;
  updateUserBook(userBookId: string, payload: UpdateUserBookPayload): Promise<UserBook | null>;
  deleteUserBook(userBookId: string): Promise<boolean>;
  addNote(userBookId: string, input: AddNoteInput): Promise<ReadingNote | null>;
  deleteNote(noteId: string): Promise<boolean>;
  createShelf(
    userId: string | undefined,
    input: { name: string; description?: string; isPublic?: boolean; bookIds?: string[] },
  ): Promise<CustomShelf>;
  updateShelf(
    userId: string | undefined,
    shelfId: string,
    input: { name?: string; description?: string | null; isPublic?: boolean; bookIds?: string[] },
  ): Promise<CustomShelf | null>;
  reorderShelves(userId: string | undefined, shelfIds: string[]): Promise<CustomShelf[]>;
  deleteShelf(userId: string | undefined, shelfId: string): Promise<boolean>;
  toggleBookInShelf(shelfId: string, userBookId: string): Promise<CustomShelf | null>;
  createBuddyRead(bookId: string, memberUserIds: string[]): Promise<BuddyRead | null>;
  logReadingSession(
    userId: string | undefined,
    input: LogSessionInput,
  ): Promise<{ id: string; userBook: UserBook | null }>;
  getReadingStats(userId: string | undefined, year: number): Promise<ReadingStatsResponse>;
  importCsvRows(
    userId: string | undefined,
    source: ImportSource,
    fileName: string | undefined,
    rows: ImportPreviewRow[],
    enrichedCount?: number,
  ): Promise<ImportResultSummary>;
  getHardcoverConnection(
    userId: string | undefined,
  ): Promise<{ status: HardcoverStatus; encryptedToken?: string }>;
  saveHardcoverConnection(
    userId: string | undefined,
    encryptedToken: string,
  ): Promise<HardcoverStatus>;
  markHardcoverSynced(userId: string | undefined): Promise<void>;
}

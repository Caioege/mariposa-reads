import type {
  AddBookPayload,
  BookSearchResult,
  BuddyRead,
  ImportPreviewRow,
  ImportResultSummary,
  ImportSource,
  LibraryResponse,
  ReadingNote,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';

export interface CreateUserInput {
  name: string;
  handle: string;
  email: string;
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

export interface LibraryRepository {
  readonly kind: 'mysql' | 'memory';
  listUsers(): Promise<UserProfile[]>;
  createUser(input: CreateUserInput): Promise<UserProfile>;
  updateUser(id: string, input: Partial<Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme'>>): Promise<UserProfile | null>;
  getLibrary(userId?: string): Promise<LibraryResponse>;
  searchLocalBooks(query: string): Promise<BookSearchResult[]>;
  addBook(userId: string | undefined, payload: AddBookPayload): Promise<UserBook>;
  updateUserBook(userBookId: string, payload: UpdateUserBookPayload): Promise<UserBook | null>;
  deleteUserBook(userBookId: string): Promise<boolean>;
  addNote(userBookId: string, input: AddNoteInput): Promise<ReadingNote | null>;
  deleteNote(noteId: string): Promise<boolean>;
  createBuddyRead(bookId: string, memberUserIds: string[]): Promise<BuddyRead | null>;
  importCsvRows(
    userId: string | undefined,
    source: ImportSource,
    fileName: string | undefined,
    rows: ImportPreviewRow[],
  ): Promise<ImportResultSummary>;
}

import type {
  AddBookPayload,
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
  ImportPreviewRow,
  ImportResultSummary,
  ImportSource,
  LibraryResponse,
  ReadingNote,
  ReadingStatsResponse,
  TrendingBookItem,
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
  theme?: 'dark' | 'light';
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
  listUsers(viewerUserId?: string): Promise<UserProfile[]>;
  getUserById(id: string): Promise<UserProfile | null>;
  authenticateUser(identifier: string, password: string): Promise<UserProfile | null>;
  registerUser(input: CreateUserInput & { password: string }): Promise<UserProfile>;
  upsertOAuthUser(input: UpsertOAuthUserInput): Promise<UserProfile>;
  createUser(input: CreateUserInput): Promise<UserProfile>;
  updateUser(
    id: string,
    input: Partial<
      Pick<
        UserProfile,
        'name' | 'bio' | 'yearlyGoal' | 'shelfTheme' | 'theme' | 'bookendTheme' | 'shelfBookends'
      >
    > & { avatarUrl?: string | null },
  ): Promise<UserProfile | null>;
  getLibrary(userId?: string): Promise<LibraryResponse>;
  searchLocalBooks(query: string): Promise<BookSearchResult[]>;
  findLocalBookByIsbn(isbn: string): Promise<BookSearchResult | null>;
  upsertCatalogBooks(books: BookSearchResult[]): Promise<BookSearchResult[]>;
  getCatalogCount(): Promise<number>;
  addBook(userId: string | undefined, payload: AddBookPayload): Promise<UserBook>;
  updateUserBook(
    userBookId: string,
    payload: UpdateUserBookPayload,
    ownerUserId?: string,
  ): Promise<UserBook | null>;
  deleteUserBook(userBookId: string, ownerUserId?: string): Promise<boolean>;
  addNote(
    userBookId: string,
    input: AddNoteInput,
    ownerUserId?: string,
  ): Promise<ReadingNote | null>;
  deleteNote(noteId: string, ownerUserId?: string): Promise<boolean>;
  createShelf(
    userId: string | undefined,
    input: {
      name: string;
      description?: string;
      isPublic?: boolean;
      bookendTheme?: string;
      woodTheme?: 'walnut' | 'oak' | 'espresso';
      bookIds?: string[];
    },
  ): Promise<CustomShelf>;
  updateShelf(
    userId: string | undefined,
    shelfId: string,
    input: {
      name?: string;
      description?: string | null;
      isPublic?: boolean;
      bookendTheme?: string;
      woodTheme?: 'walnut' | 'oak' | 'espresso' | null;
      bookIds?: string[];
    },
  ): Promise<CustomShelf | null>;
  reorderShelves(userId: string | undefined, shelfIds: string[]): Promise<CustomShelf[]>;
  deleteShelf(userId: string | undefined, shelfId: string): Promise<boolean>;
  toggleBookInShelf(
    shelfId: string,
    userBookId: string,
    ownerUserId?: string,
  ): Promise<CustomShelf | null>;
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
  getBookDetails(bookIdOrIsbn: string, viewerUserId?: string): Promise<BookDetailsResponse | null>;
  ensureCatalogBook(book: BookSearchResult): Promise<Book>;
  getTrendingBooks(): Promise<TrendingBookItem[]>;
  getFeed(viewerUserId: string | undefined, filter: FeedFilter): Promise<FeedItem[]>;
  toggleFeedLike(
    userId: string | undefined,
    targetType: FeedTargetType,
    targetId: string,
  ): Promise<{ liked: boolean; likesCount: number }>;
  addFeedComment(
    userId: string | undefined,
    targetType: FeedTargetType,
    targetId: string,
    content: string,
    hasSpoiler: boolean,
  ): Promise<FeedCommentItem>;
  listBooksMissingCover(limit?: number): Promise<Book[]>;
  updateBookCover(bookId: string, coverUrl: string): Promise<void>;
  toggleFollow(
    followerId: string,
    targetUserId: string,
  ): Promise<{ following: boolean; followersCount: number }>;
  listPolls(viewerUserId?: string): Promise<FeedPollItem[]>;
  createPoll(
    userId: string,
    question: string,
    options: { label: string; bookId?: string }[],
  ): Promise<FeedPollItem>;
  votePoll(userId: string, pollId: string, optionId: string): Promise<FeedPollItem | null>;
  deletePoll(userId: string, pollId: string): Promise<boolean>;
  listFocusRooms(viewerUserId?: string): Promise<FocusRoomSummary[]>;
  joinFocusRoom(
    userId: string,
    input: { roomName: string; bookTitle: string; userBookId?: string; targetMinutes: number },
  ): Promise<FocusRoomSummary[]>;
  leaveFocusRoom(userId: string): Promise<void>;
}

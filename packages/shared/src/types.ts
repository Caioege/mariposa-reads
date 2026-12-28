export type ReadingStatus = 'reading' | 'read' | 'want_to_read' | 'dnf';

export type BookFormat = 'physical' | 'ebook' | 'audiobook';

export type CoverMotif =
  | 'sunburst'
  | 'waves'
  | 'moon'
  | 'arch'
  | 'grid'
  | 'botanical'
  | 'diamond'
  | 'horizon';

export interface Book {
  id: string;
  title: string;
  author: string;
  pages: number;
  year: number;
  publisher: string;
  isbn13?: string;
  isbn10?: string;
  coverUrl?: string;
  externalSource?: string;
  externalId?: string;
  genres: string[];
  synopsis: string;
  spineColor: string;
  spineAccent: string;
  spineTextColor: string;
  coverSecondary: string;
  coverMotif: CoverMotif;
}

export interface ReadingNote {
  id: string;
  text: string;
  page?: number;
  isQuote?: boolean;
  isSpoiler?: boolean;
  spoilerPage?: number;
  isPrivate?: boolean;
  createdAt: string;
}

export interface UserBook {
  id: string;
  bookId: string;
  book: Book;
  status: ReadingStatus;
  format: BookFormat;
  currentPage: number;
  rating: number | null; // 0.5 a 5.0
  readCount: number;
  isFavorite: boolean;
  favoriteRank?: number; // 1..4 (Top 4 estilo Letterboxd)
  customShelves: string[];
  moods: string[];
  startedAt?: string;
  finishedAt?: string;
  review?: string;
  reviewHasSpoiler?: boolean;
  quote?: string;
  notes: ReadingNote[];
}

export interface ShelfDefinition {
  id: string;
  name: string;
  description: string;
  filter: 'all' | 'favorites' | 'reading' | 'want_to_read' | 'read_2026' | 'dnf';
}

export interface CustomShelf {
  id: string;
  name: string;
  slug: string;
  description?: string;
  isPublic: boolean;
  sortOrder: number;
  bookIds: string[]; // userBook IDs na ordem escolhida pelo usuário
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  email?: string;
  bio: string;
  initials: string;
  avatarUrl?: string;
  accentColor: string;
  yearlyGoal: number;
  shelfTheme: string;
  theme?: 'dark' | 'light';
  bookendTheme?: string;
  streakDays: number;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface OAuthProvidersConfig {
  google: { enabled: boolean; clientId?: string };
  apple: { enabled: boolean; clientId?: string };
}

export interface BuddyReadMember {
  id: string;
  name: string;
  handle: string;
  initials: string;
  avatarUrl?: string;
  color: string;
  currentPage: number;
  lastUpdate: string;
}

export interface BuddyReadNoteItem {
  id: string;
  authorId: string;
  authorName: string;
  page: number;
  unlocked: boolean;
  content: string;
  createdAt: string;
}

export interface BuddyRead {
  id: string;
  book: Book;
  members: BuddyReadMember[];
  lockedNotesCount: number;
  nextUnlockPage: number;
  recentReaction: string;
  notes: BuddyReadNoteItem[];
}

export type ShareCardFormat = 'story' | 'feed' | 'x';
export type ShareCardTheme = 'midnight' | 'paper' | 'book';

export interface ShareCardConfig {
  userBookId: string;
  format: ShareCardFormat;
  theme: ShareCardTheme;
  showQuote: boolean;
  showRating: boolean;
  showReview: boolean;
}

export type ImportSource = 'goodreads' | 'storygraph' | 'skoob' | 'kindle' | 'generic';

export interface ImportPreviewRow {
  tempId: string;
  source: ImportSource;
  title: string;
  author: string;
  isbn13?: string;
  pages?: number;
  status: ReadingStatus;
  format: BookFormat;
  rating: number | null;
  finishedAt?: string;
  shelves: string[];
  review?: string;
  readCount: number;
}

export interface ImportResultSummary {
  source: ImportSource;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  failedCount: number;
  enrichedCount?: number;
}

export interface KindleClippingItem {
  text: string;
  page?: number;
  date?: string;
}

export interface KindleClippingGroup {
  title: string;
  author: string;
  clippings: KindleClippingItem[];
}

export interface HardcoverStatus {
  connected: boolean;
  username?: string;
  lastSyncedAt?: string;
}

export interface ReadingCalendarBook {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  spineColor: string;
  rating: number | null;
  finishedAt?: string;
}

export interface ReadingStatsResponse {
  year: number;
  totalBooks: number;
  totalPages: number;
  totalMinutes: number;
  sessionsCount: number;
  averageRating: number | null;
  topGenres: { name: string; count: number }[];
  longestBook?: { title: string; pages: number };
  monthlyCalendar: {
    month: number;
    label: string;
    books: ReadingCalendarBook[];
  }[];
}

export interface BookSearchResult {
  id: string;
  title: string;
  author: string;
  isbn13?: string;
  isbn10?: string;
  pages: number;
  year: number;
  publisher: string;
  synopsis: string;
  coverUrl?: string;
  genres: string[];
  source: 'local' | 'brasilapi' | 'google' | 'openlibrary' | 'hybrid';
  externalId?: string;
  spineColor: string;
  spineAccent: string;
  spineTextColor: string;
  coverSecondary: string;
  coverMotif: CoverMotif;
}

export interface ApiHealth {
  ok: boolean;
  storage: 'mysql' | 'memory';
  databaseConfigured: boolean;
  databaseConnected: boolean;
  message: string;
  googleBooksKeyConfigured: boolean;
  catalogBooksCount?: number;
  cachedCoversCount?: number;
}

export interface AddBookPayload {
  userId?: string;
  title: string;
  author: string;
  isbn13?: string;
  isbn10?: string;
  pages?: number;
  year?: number;
  publisher?: string;
  synopsis?: string;
  coverUrl?: string;
  genres?: string[];
  externalSource?: string;
  externalId?: string;
  spineColor?: string;
  spineAccent?: string;
  spineTextColor?: string;
  coverSecondary?: string;
  coverMotif?: CoverMotif;
  status?: ReadingStatus;
  format?: BookFormat;
  currentPage?: number;
  rating?: number | null;
}

export interface UpdateUserBookPayload {
  status?: ReadingStatus;
  format?: BookFormat;
  currentPage?: number;
  rating?: number | null;
  isFavorite?: boolean;
  favoriteRank?: number | null;
  review?: string | null;
  reviewHasSpoiler?: boolean;
  spineColor?: string;
  spineAccent?: string;
  coverUrl?: string | null;
  startedAt?: string | null;
  finishedAt?: string | null;
}

export interface LibraryResponse {
  storage: 'mysql' | 'memory';
  user: UserProfile;
  books: UserBook[];
  shelves: CustomShelf[];
  buddyReads: BuddyRead[];
}

export type FeedTargetType = 'REVIEW' | 'SESSION' | 'NOTE';

export type FeedFilter = 'all' | 'reviews' | 'quotes' | 'progress' | 'history';

export interface FeedActor {
  id: string;
  name: string;
  handle: string;
  initials: string;
  avatarUrl?: string;
  accentColor: string;
}

export interface FeedCommentItem {
  id: string;
  author: FeedActor;
  content: string;
  hasSpoiler: boolean;
  createdAt: string;
}

export interface FeedItem {
  id: string;
  targetType: FeedTargetType;
  targetId: string;
  kind: 'review' | 'finished' | 'progress' | 'quote';
  createdAt: string;
  actor: FeedActor;
  book: Book;
  rating?: number | null;
  text?: string;
  hasSpoiler: boolean;
  startPage?: number;
  endPage?: number;
  durationMinutes?: number;
  page?: number;
  likesCount: number;
  likedByMe: boolean;
  comments: FeedCommentItem[];
}

export interface ReadingSessionItem {
  id: string;
  startPage: number;
  endPage: number;
  durationMinutes?: number;
  note?: string;
  readAt: string;
}

export interface CommunityReview {
  userBookId: string;
  author: FeedActor;
  rating: number | null;
  review: string;
  hasSpoiler: boolean;
  finishedAt?: string;
  updatedAt: string;
  likesCount: number;
  likedByMe: boolean;
  comments: FeedCommentItem[];
}

export interface BookDetailsResponse {
  book: Book;
  averageRating: number | null;
  ratingsCount: number;
  readersCount: number;
  readingNowCount: number;
  ratingDistribution: { stars: number; count: number }[];
  reviews: CommunityReview[];
  myUserBook: UserBook | null;
  mySessions: ReadingSessionItem[];
}

export interface TrendingBookItem extends BookSearchResult {
  averageRating: number | null;
  readersCount: number;
  reviewsCount: number;
}

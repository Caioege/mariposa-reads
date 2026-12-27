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
  quote?: string;
  notes: ReadingNote[];
}

export interface ShelfDefinition {
  id: string;
  name: string;
  description: string;
  filter: 'all' | 'favorites' | 'reading' | 'want_to_read' | 'read_2026' | 'dnf';
}

export interface BuddyReadMember {
  id: string;
  name: string;
  handle: string;
  initials: string;
  color: string;
  currentPage: number;
  lastUpdate: string;
}

export interface BuddyRead {
  id: string;
  book: Book;
  members: BuddyReadMember[];
  lockedNotesCount: number;
  nextUnlockPage: number;
  recentReaction: string;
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

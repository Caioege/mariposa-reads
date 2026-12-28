import crypto from 'node:crypto';
import type {
  BookFormat as PrismaBookFormat,
  ImportSource as PrismaImportSource,
  OAuthProvider as PrismaOAuthProvider,
  PrismaClient,
  ReadingStatus as PrismaReadingStatus,
} from '@prisma/client';
import {
  buildMatchHash,
  darkenHex,
  getContrastTextHex,
  pickFallbackBookStyle,
} from '@mariposa/shared';
import type {
  AddBookPayload,
  Book,
  BookDetailsResponse,
  BookFormat,
  BookSearchResult,
  BuddyRead,
  BuddyReadNoteItem,
  CommunityReview,
  CustomShelf,
  FeedActor,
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
  ReadingSessionItem,
  ReadingStatsResponse,
  ReadingStatus,
  ReviewCriteria,
  TrendingBookItem,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
  WorkType,
} from '@mariposa/shared';
import { hashPassword, verifyPassword } from '../lib/auth';
import type {
  AddNoteInput,
  CreateUserInput,
  LibraryRepository,
  LogSessionInput,
  UpsertOAuthUserInput,
} from './types';

const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `prateleira-${Date.now()}`
  );
}

function toPrismaStatus(status: ReadingStatus): PrismaReadingStatus {
  const map: Record<ReadingStatus, PrismaReadingStatus> = {
    want_to_read: 'WANT_TO_READ',
    reading: 'READING',
    read: 'READ',
    dnf: 'DNF',
  };
  return map[status];
}

function fromPrismaStatus(status: PrismaReadingStatus): ReadingStatus {
  const map: Record<PrismaReadingStatus, ReadingStatus> = {
    WANT_TO_READ: 'want_to_read',
    READING: 'reading',
    READ: 'read',
    DNF: 'dnf',
  };
  return map[status];
}

function toPrismaFormat(format: BookFormat): PrismaBookFormat {
  const map: Record<BookFormat, PrismaBookFormat> = {
    physical: 'PHYSICAL',
    ebook: 'EBOOK',
    audiobook: 'AUDIOBOOK',
  };
  return map[format];
}

function fromPrismaFormat(format: PrismaBookFormat): BookFormat {
  const map: Record<PrismaBookFormat, BookFormat> = {
    PHYSICAL: 'physical',
    EBOOK: 'ebook',
    AUDIOBOOK: 'audiobook',
  };
  return map[format];
}

function toPrismaImportSource(source: ImportSource): PrismaImportSource {
  const map: Record<ImportSource, PrismaImportSource> = {
    skoob: 'SKOOB',
    goodreads: 'GOODREADS',
    storygraph: 'STORYGRAPH',
    kindle: 'KINDLE',
    generic: 'GENERIC_CSV',
  };
  return map[source];
}

function parseShelfBookends(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' && v.trim()) out[k] = v.trim();
  }
  return out;
}

function parseWoodTheme(raw?: string | null): 'walnut' | 'oak' | 'espresso' | undefined {
  if (raw === 'walnut' || raw === 'oak' || raw === 'espresso') return raw;
  return undefined;
}

function mapPrismaUser(user: {
  id: string;
  name: string;
  handle: string;
  email: string;
  bio: string | null;
  avatarUrl?: string | null;
  yearlyGoal: number;
  shelfTheme: string;
  theme?: string;
  bookendTheme?: string;
  shelfBookends?: unknown;
}): UserProfile {
  return {
    id: user.id,
    name: user.name,
    handle: user.handle,
    email: user.email,
    bio: user.bio ?? '',
    initials: user.name.slice(0, 1).toUpperCase(),
    avatarUrl: user.avatarUrl ?? undefined,
    accentColor: user.handle.includes('ana') ? '#9B7EDE' : '#F2A93B',
    yearlyGoal: user.yearlyGoal,
    shelfTheme: user.shelfTheme,
    theme: user.theme === 'light' ? 'light' : 'dark',
    bookendTheme: user.bookendTheme ?? 'none',
    shelfBookends: parseShelfBookends(user.shelfBookends),
    streakDays: 19,
  };
}

function mapPrismaBook(
  book: {
    id: string;
    isbn13: string | null;
    isbn10: string | null;
    title: string;
    author: string;
    publisher: string | null;
    publishedYear: number | null;
    pages: number | null;
    synopsis: string | null;
    coverUrl: string | null;
    genres: unknown;
    spineColor: string;
    spineAccent: string;
    externalSource: string | null;
    externalId: string | null;
    workType?: string | null;
    seriesName?: string | null;
    seriesOrder?: { toNumber(): number } | number | null;
    sourceUrl?: string | null;
  },
  overrideSpineColor?: string | null,
  overrideSpineAccent?: string | null,
): UserBook['book'] {
  const style = pickFallbackBookStyle(`${book.title}:${book.author}`);
  const spineColor = overrideSpineColor || book.spineColor || style.spineColor;
  const genres = Array.isArray(book.genres)
    ? book.genres.filter((g): g is string => typeof g === 'string')
    : [];
  const rawOrder = book.seriesOrder;
  const seriesOrder =
    rawOrder === null || rawOrder === undefined
      ? undefined
      : typeof rawOrder === 'number'
        ? rawOrder
        : rawOrder.toNumber();
  const wt = book.workType;
  const workType: WorkType | undefined =
    wt === 'fanfic' || wt === 'webnovel' || wt === 'comic' || wt === 'book'
      ? wt
      : undefined;

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    pages: book.pages && book.pages > 0 ? book.pages : 260,
    year: book.publishedYear ?? new Date().getFullYear(),
    publisher: book.publisher ?? 'Editora não informada',
    isbn13: book.isbn13 ?? undefined,
    isbn10: book.isbn10 ?? undefined,
    coverUrl: book.coverUrl ?? undefined,
    externalSource: book.externalSource ?? undefined,
    externalId: book.externalId ?? undefined,
    genres,
    synopsis: book.synopsis ?? '',
    spineColor,
    spineAccent: overrideSpineAccent || book.spineAccent || style.spineAccent,
    spineTextColor: getContrastTextHex(spineColor),
    coverSecondary: darkenHex(spineColor, 0.58),
    coverMotif: style.coverMotif,
    workType,
    seriesName: book.seriesName ?? undefined,
    seriesOrder,
    sourceUrl: book.sourceUrl ?? undefined,
  };
}

function parseReviewCriteria(raw: unknown): ReviewCriteria | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: ReviewCriteria = {};
  if (typeof obj.plot === 'number') out.plot = obj.plot;
  if (typeof obj.characters === 'number') out.characters = obj.characters;
  if (typeof obj.writing === 'number') out.writing = obj.writing;
  if (typeof obj.pace === 'number') out.pace = obj.pace;
  return Object.keys(out).length > 0 ? out : undefined;
}

const DEFAULT_FOCUS_ROOMS: { roomName: string; description: string; targetMinutes: number }[] = [
  { roomName: 'Corujão Literário', description: 'Para quem lê madrugada adentro', targetMinutes: 25 },
  { roomName: 'Sprint 25 min', description: 'Foco rápido sem celular', targetMinutes: 25 },
  { roomName: 'Clube de Fantasia', description: 'Dragões, magia e mundos densos', targetMinutes: 45 },
];

export class PrismaLibraryRepository implements LibraryRepository {
  readonly kind = 'mysql' as const;

  constructor(private readonly prisma: PrismaClient) {}

  private async resolveUserRecord(userId?: string) {
    if (userId) {
      const byId = await this.prisma.user.findFirst({
        where: { OR: [{ id: userId }, { handle: userId }] },
      });
      if (byId) return byId;
    }
    const first = await this.prisma.user.findFirst({ orderBy: { createdAt: 'asc' } });
    if (first) return first;

    return this.prisma.user.create({
      data: {
        name: 'Caio',
        handle: '@caio.mariposa',
        email: 'caio@mariposa.local',
        passwordHash: hashPassword('mariposa123'),
        bio: 'Lendo de madrugada sob o abajur.',
      },
    });
  }

  private mapUserBook(
    row: {
      id: string;
      bookId: string;
      status: PrismaReadingStatus;
      format: PrismaBookFormat;
      currentPage: number;
      rating: { toNumber(): number } | null;
      readCount: number;
      isFavorite: boolean;
      favoriteRank: number | null;
      review: string | null;
      reviewHasSpoiler: boolean;
      reviewCriteria?: unknown;
      moods: unknown;
      spineColor: string | null;
      spineAccent: string | null;
      startedAt: Date | null;
      finishedAt: Date | null;
      book: Parameters<typeof mapPrismaBook>[0];
      notes: Array<{
        id: string;
        content: string;
        page: number | null;
        isQuote: boolean;
        isPrivate: boolean;
        spoilerPage: number | null;
        createdAt: Date;
      }>;
    },
    shelfNames: string[] = [],
  ): UserBook {
    const moods = Array.isArray(row.moods)
      ? row.moods.filter((m): m is string => typeof m === 'string')
      : [];
    const quote = row.notes.find((n) => n.isQuote)?.content;

    return {
      id: row.id,
      bookId: row.bookId,
      book: mapPrismaBook(row.book, row.spineColor, row.spineAccent),
      status: fromPrismaStatus(row.status),
      format: fromPrismaFormat(row.format),
      currentPage: row.currentPage,
      rating: row.rating ? row.rating.toNumber() : null,
      readCount: row.readCount,
      isFavorite: row.isFavorite,
      favoriteRank: row.favoriteRank ?? undefined,
      customShelves: shelfNames,
      moods,
      startedAt: row.startedAt ? row.startedAt.toISOString().slice(0, 10) : undefined,
      finishedAt: row.finishedAt ? row.finishedAt.toISOString().slice(0, 10) : undefined,
      review: row.review ?? undefined,
      reviewHasSpoiler: row.reviewHasSpoiler,
      reviewCriteria: parseReviewCriteria(row.reviewCriteria),
      quote,
      notes: row.notes.map((n) => ({
        id: n.id,
        text: n.content,
        page: n.page ?? undefined,
        isQuote: n.isQuote,
        isPrivate: n.isPrivate,
        spoilerPage: n.spoilerPage ?? undefined,
        isSpoiler: Boolean(n.spoilerPage),
        createdAt: n.createdAt.toISOString().slice(0, 10),
      })),
    };
  }

  async listUsers(viewerUserId?: string): Promise<UserProfile[]> {
    const [users, follows, followerCounts, bookCounts] = await Promise.all([
      this.prisma.user.findMany({ orderBy: { createdAt: 'asc' } }),
      viewerUserId
        ? this.prisma.userFollow.findMany({
            where: { followerId: viewerUserId },
            select: { followingId: true },
          })
        : Promise.resolve([]),
      this.prisma.userFollow.groupBy({
        by: ['followingId'],
        _count: { _all: true },
      }),
      this.prisma.userBook.groupBy({
        by: ['userId'],
        _count: { _all: true },
      }),
    ]);

    const followingSet = new Set(follows.map((f) => f.followingId));
    const followersMap = new Map(followerCounts.map((f) => [f.followingId, f._count._all]));
    const booksMap = new Map(bookCounts.map((b) => [b.userId, b._count._all]));

    return users.map((u) => ({
      ...mapPrismaUser(u),
      isFollowing: followingSet.has(u.id),
      followersCount: followersMap.get(u.id) ?? 0,
      booksCount: booksMap.get(u.id) ?? 0,
    }));
  }

  async getUserById(id: string): Promise<UserProfile | null> {
    const found = await this.prisma.user.findUnique({ where: { id } });
    return found ? mapPrismaUser(found) : null;
  }

  async authenticateUser(identifier: string, password: string): Promise<UserProfile | null> {
    const clean = identifier.trim();
    const withAt = clean.startsWith('@') ? clean : `@${clean}`;
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: clean }, { handle: clean }, { handle: withAt }],
      },
    });
    if (!user) return null;
    return verifyPassword(password, user.passwordHash) ? mapPrismaUser(user) : null;
  }

  async registerUser(input: CreateUserInput & { password: string }): Promise<UserProfile> {
    const handle = input.handle.startsWith('@') ? input.handle : `@${input.handle}`;
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email: input.email }, { handle }] },
    });
    if (existing) {
      throw new Error('E-mail ou @handle já cadastrado.');
    }
    const created = await this.prisma.user.create({
      data: {
        name: input.name,
        handle,
        email: input.email,
        passwordHash: hashPassword(input.password),
        bio: input.bio ?? 'Novo leitor no Mariposa.',
        yearlyGoal: input.yearlyGoal ?? 24,
        theme: input.theme === 'light' ? 'light' : 'dark',
      },
    });
    return mapPrismaUser(created);
  }

  async createUser(input: CreateUserInput): Promise<UserProfile> {
    const handle = input.handle.startsWith('@') ? input.handle : `@${input.handle}`;
    const created = await this.prisma.user.create({
      data: {
        name: input.name,
        handle,
        email: input.email,
        passwordHash: hashPassword(input.password ?? 'mariposa123'),
        bio: input.bio ?? 'Novo leitor no Mariposa.',
        yearlyGoal: input.yearlyGoal ?? 24,
      },
    });
    return mapPrismaUser(created);
  }

  async upsertOAuthUser(input: UpsertOAuthUserInput): Promise<UserProfile> {
    const provider: PrismaOAuthProvider = input.provider === 'apple' ? 'APPLE' : 'GOOGLE';

    const existingLink = await this.prisma.authAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider,
          providerAccountId: input.providerAccountId,
        },
      },
      include: { user: true },
    });

    if (existingLink) {
      return mapPrismaUser(existingLink.user);
    }

    if (input.email) {
      const existingByEmail = await this.prisma.user.findUnique({
        where: { email: input.email },
      });
      if (existingByEmail) {
        await this.prisma.authAccount.create({
          data: {
            userId: existingByEmail.id,
            provider,
            providerAccountId: input.providerAccountId,
            email: input.email,
          },
        });
        return mapPrismaUser(existingByEmail);
      }
    }

    const baseName =
      input.name?.trim() || (input.provider === 'apple' ? 'Leitor Apple' : 'Leitor Google');
    const cleanSlug =
      baseName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.|\.$/g, '') || 'leitor';
    let handle = `@${cleanSlug}`;
    const handleTaken = await this.prisma.user.findUnique({ where: { handle } });
    if (handleTaken) {
      handle = `@${cleanSlug}.${Math.floor(Math.random() * 9000 + 1000)}`;
    }

    const email =
      input.email ||
      `${input.provider}.${crypto.createHash('sha1').update(input.providerAccountId).digest('hex').slice(0, 12)}@mariposa.local`;

    const randomPassword = crypto.randomBytes(24).toString('hex');
    const created = await this.prisma.user.create({
      data: {
        name: baseName,
        handle,
        email,
        avatarUrl: input.avatarUrl ?? null,
        passwordHash: hashPassword(randomPassword),
        bio: `Chegou no Mariposa via ${input.provider === 'apple' ? 'Apple' : 'Google'}.`,
        yearlyGoal: 24,
        authAccounts: {
          create: {
            provider,
            providerAccountId: input.providerAccountId,
            email: input.email ?? null,
          },
        },
      },
    });

    return mapPrismaUser(created);
  }

  async updateUser(
    id: string,
    input: Partial<
      Pick<
        UserProfile,
        'name' | 'bio' | 'yearlyGoal' | 'shelfTheme' | 'theme' | 'bookendTheme' | 'shelfBookends'
      >
    > & { avatarUrl?: string | null },
  ): Promise<UserProfile | null> {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) return null;
    const mergedBookends =
      input.shelfBookends !== undefined
        ? { ...parseShelfBookends(existing.shelfBookends), ...input.shelfBookends }
        : undefined;
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        name: input.name,
        bio: input.bio,
        yearlyGoal: input.yearlyGoal,
        shelfTheme: input.shelfTheme,
        theme: input.theme,
        bookendTheme: input.bookendTheme,
        ...(mergedBookends !== undefined ? { shelfBookends: mergedBookends } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      },
    });
    return mapPrismaUser(updated);
  }

  async getLibrary(userId?: string): Promise<LibraryResponse> {
    const user = await this.resolveUserRecord(userId);
    const [rows, shelfRows, buddyRows] = await Promise.all([
      this.prisma.userBook.findMany({
        where: { userId: user.id },
        include: {
          book: true,
          notes: { orderBy: { createdAt: 'desc' } },
        },
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.shelf.findMany({
        where: { userId: user.id },
        include: { items: { orderBy: { position: 'asc' } } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.buddyRead.findMany({
        where: { isActive: true, members: { some: { userId: user.id } } },
        include: {
          book: true,
          members: { include: { user: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const shelves: CustomShelf[] = shelfRows.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      description: s.description ?? undefined,
      isPublic: s.isPublic,
      sortOrder: s.sortOrder,
      bookendTheme: s.bookendTheme ?? 'none',
      woodTheme: parseWoodTheme(s.woodTheme),
      bookIds: s.items.map((it) => it.userBookId),
    }));

    const buddyReads: BuddyRead[] = [];
    for (const br of buddyRows) {
      const viewerMember = br.members.find((m) => m.userId === user.id);
      const viewerPage = viewerMember?.currentPage ?? 0;

      const partnerNotesRaw = await this.prisma.readingNote.findMany({
        where: {
          isPrivate: false,
          userBook: { bookId: br.bookId },
        },
        include: { user: true },
        orderBy: [{ page: 'asc' }, { createdAt: 'asc' }],
      });

      const notes: BuddyReadNoteItem[] = partnerNotesRaw.map((n) => {
        const threshold = n.spoilerPage ?? n.page ?? 0;
        const unlocked = n.userId === user.id || viewerPage >= threshold;
        return {
          id: n.id,
          authorId: n.userId,
          authorName: n.user.name,
          page: threshold,
          unlocked,
          content: unlocked ? n.content : '',
          createdAt: n.createdAt.toISOString().slice(0, 10),
        };
      });

      const locked = notes.filter((n) => !n.unlocked);
      const nextUnlockPage = locked.length > 0 ? locked[0].page : 0;

      buddyReads.push({
        id: br.id,
        book: mapPrismaBook(br.book),
        members: br.members.map((m) => ({
          id: m.userId,
          name: m.user.name,
          handle: m.user.handle,
          initials: m.user.name.slice(0, 1).toUpperCase(),
          avatarUrl: m.user.avatarUrl ?? undefined,
          color: m.user.handle.includes('ana') ? '#9B7EDE' : '#F2A93B',
          currentPage: m.currentPage,
          lastUpdate: 'sincronizado',
        })),
        lockedNotesCount: locked.length,
        nextUnlockPage,
        recentReaction:
          locked.length > 0
            ? `${locked.length} nota(s) selada(s) — desbloqueia na pág. ${nextUnlockPage}`
            : 'Todas as notas desta leitura estão desbloqueadas!',
        notes,
      });
    }

    return {
      storage: 'mysql',
      user: mapPrismaUser(user),
      books: rows.map((r) =>
        this.mapUserBook(
          r,
          shelves.filter((s) => s.bookIds.includes(r.id)).map((s) => s.name),
        ),
      ),
      shelves,
      buddyReads,
    };
  }

  async searchLocalBooks(query: string): Promise<BookSearchResult[]> {
    const q = query.trim();
    if (!q) return [];
    const digits = q.replace(/\D/g, '');
    const found = await this.prisma.book.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { author: { contains: q } },
          ...(digits.length >= 10 ? [{ isbn13: digits }, { isbn10: digits }] : []),
        ],
      },
      take: 16,
      orderBy: [{ updatedAt: 'desc' }],
    });

    return found.map((b) => {
      const mapped = mapPrismaBook(b);
      return {
        id: mapped.id,
        title: mapped.title,
        author: mapped.author,
        isbn13: mapped.isbn13,
        isbn10: mapped.isbn10,
        pages: mapped.pages,
        year: mapped.year,
        publisher: mapped.publisher,
        synopsis: mapped.synopsis,
        coverUrl: mapped.coverUrl,
        genres: mapped.genres,
        source: 'local',
        externalId: mapped.id,
        spineColor: mapped.spineColor,
        spineAccent: mapped.spineAccent,
        spineTextColor: mapped.spineTextColor,
        coverSecondary: mapped.coverSecondary,
        coverMotif: mapped.coverMotif,
      };
    });
  }

  async findLocalBookByIsbn(isbn: string): Promise<BookSearchResult | null> {
    const digits = isbn.replace(/[^0-9Xx]/g, '').toUpperCase();
    if (digits.length < 10) return null;

    const b = await this.prisma.book.findFirst({
      where: {
        OR: [{ isbn13: digits }, { isbn10: digits }],
      },
    });
    if (!b) return null;

    const mapped = mapPrismaBook(b);
    return {
      id: mapped.id,
      title: mapped.title,
      author: mapped.author,
      isbn13: mapped.isbn13,
      isbn10: mapped.isbn10,
      pages: mapped.pages,
      year: mapped.year,
      publisher: mapped.publisher,
      synopsis: mapped.synopsis,
      coverUrl: mapped.coverUrl,
      genres: mapped.genres,
      source: 'local',
      externalId: mapped.id,
      spineColor: mapped.spineColor,
      spineAccent: mapped.spineAccent,
      spineTextColor: mapped.spineTextColor,
      coverSecondary: mapped.coverSecondary,
      coverMotif: mapped.coverMotif,
    };
  }

  async upsertCatalogBooks(books: BookSearchResult[]): Promise<BookSearchResult[]> {
    const saved: BookSearchResult[] = [];

    for (const item of books) {
      const safeTitle = item.title
        .normalize('NFC')
        .replace(/[\u0000-\u001F\u007F-\u009F\uFFFD]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 300);
      const safeAuthor = item.author
        .normalize('NFC')
        .replace(/[\u0000-\u001F\u007F-\u009F\uFFFD]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 255);
      if (!safeTitle) continue;

      const matchHash = buildMatchHash(safeTitle, safeAuthor);
      const safeIsbn13 = item.isbn13?.slice(0, 13) || null;
      const safeIsbn10 = item.isbn10?.slice(0, 10) || null;
      const safeCoverUrl = item.coverUrl?.slice(0, 1000) || null;
      const safePublisher =
        item.publisher && item.publisher !== 'Editora não informada'
          ? item.publisher.slice(0, 190)
          : null;

      try {
        let existing = safeIsbn13
          ? await this.prisma.book.findUnique({ where: { isbn13: safeIsbn13 } })
          : null;

        if (!existing) {
          existing = await this.prisma.book.findFirst({ where: { matchHash } });
        }

        if (existing) {
          const dirtyTitle = /[\u0000-\u001F\u007F-\u009F\uFFFD]/.test(existing.title);
          const dirtyAuthor = /[\u0000-\u001F\u007F-\u009F\uFFFD]/.test(existing.author);
          const existingCoverWeak =
            !existing.coverUrl || existing.coverUrl.includes('covers.openlibrary.org/b/isbn/');
          const nextCover =
            existingCoverWeak && safeCoverUrl && !safeCoverUrl.includes('covers.openlibrary.org/b/isbn/')
              ? safeCoverUrl
              : existing.coverUrl ?? safeCoverUrl;
          const updated = await this.prisma.book.update({
            where: { id: existing.id },
            data: {
              title: dirtyTitle ? safeTitle : existing.title,
              author: dirtyAuthor ? safeAuthor : existing.author,
              isbn13: existing.isbn13 ?? safeIsbn13,
              isbn10: existing.isbn10 ?? safeIsbn10,
              coverUrl: nextCover,
              synopsis: existing.synopsis || item.synopsis || null,
              publisher: existing.publisher ?? safePublisher,
              pages: existing.pages ?? (item.pages > 0 ? item.pages : null),
              publishedYear: existing.publishedYear ?? (item.year || null),
              genres:
                Array.isArray(existing.genres) && existing.genres.length > 0
                  ? existing.genres
                  : item.genres,
            },
          });
          const mapped = mapPrismaBook(updated);
          saved.push({
            ...item,
            id: mapped.id,
            isbn13: mapped.isbn13,
            isbn10: mapped.isbn10,
            coverUrl: mapped.coverUrl,
            synopsis: mapped.synopsis,
            publisher: mapped.publisher,
            pages: mapped.pages,
            year: mapped.year,
            genres: mapped.genres,
          });
        } else {
          const created = await this.prisma.book.create({
            data: {
              isbn13: safeIsbn13,
              isbn10: safeIsbn10,
              title: safeTitle,
              author: safeAuthor,
              publisher: safePublisher,
              publishedYear: item.year || null,
              pages: item.pages > 0 ? item.pages : 260,
              synopsis: item.synopsis || null,
              coverUrl: safeCoverUrl,
              genres: item.genres ?? [],
              spineColor: item.spineColor.slice(0, 16),
              spineAccent: item.spineAccent.slice(0, 16),
              externalSource: item.source.slice(0, 32),
              externalId: item.externalId?.slice(0, 128) ?? null,
              matchHash,
            },
          });
          saved.push({
            ...item,
            id: created.id,
          });
        }
      } catch {
        // Em caso de corrida de unique isbn13, devolve o item original sem quebrar a busca
        saved.push(item);
      }
    }

    return saved;
  }

  async getCatalogCount(): Promise<number> {
    return this.prisma.book.count();
  }

  async addBook(userId: string | undefined, payload: AddBookPayload): Promise<UserBook> {
    const user = await this.resolveUserRecord(userId ?? payload.userId);
    const matchHash = buildMatchHash(payload.title, payload.author);
    const style = pickFallbackBookStyle(`${payload.title}:${payload.author}`);

    let book = payload.isbn13
      ? await this.prisma.book.findUnique({ where: { isbn13: payload.isbn13 } })
      : null;

    if (!book) {
      book = await this.prisma.book.findFirst({ where: { matchHash } });
    }

    if (!book) {
      book = await this.prisma.book.create({
        data: {
          isbn13: payload.isbn13 ?? null,
          isbn10: payload.isbn10 ?? null,
          title: payload.title,
          author: payload.author,
          publisher: payload.publisher ?? null,
          publishedYear: payload.year ?? null,
          pages: payload.pages ?? 260,
          synopsis: payload.synopsis ?? null,
          coverUrl: payload.coverUrl ?? null,
          genres: payload.genres ?? [],
          spineColor: payload.spineColor ?? style.spineColor,
          spineAccent: payload.spineAccent ?? style.spineAccent,
          externalSource: payload.externalSource ?? null,
          externalId: payload.externalId ?? null,
          workType: payload.workType ?? 'book',
          seriesName: payload.seriesName?.trim() || null,
          seriesOrder: payload.seriesOrder ?? null,
          sourceUrl: payload.sourceUrl?.trim() || null,
          matchHash,
        },
      });
    } else if (!book.coverUrl && payload.coverUrl) {
      book = await this.prisma.book.update({
        where: { id: book.id },
        data: {
          coverUrl: payload.coverUrl,
          pages: book.pages ?? payload.pages ?? null,
        },
      });
    }

    const totalPages = book.pages ?? payload.pages ?? 260;
    const status = payload.status ?? 'want_to_read';
    const currentPage =
      status === 'read' ? totalPages : Math.min(totalPages, Math.max(0, payload.currentPage ?? 0));
    const progressPct = totalPages > 0 ? Math.min(100, (currentPage / totalPages) * 100) : 0;

    const upserted = await this.prisma.userBook.upsert({
      where: { userId_bookId: { userId: user.id, bookId: book.id } },
      update: {
        status: toPrismaStatus(status),
        format: toPrismaFormat(payload.format ?? 'physical'),
        currentPage,
        progressPct,
        rating: payload.rating ?? undefined,
      },
      create: {
        userId: user.id,
        bookId: book.id,
        status: toPrismaStatus(status),
        format: toPrismaFormat(payload.format ?? 'physical'),
        currentPage,
        progressPct,
        rating: payload.rating ?? null,
        readCount: status === 'read' ? 1 : 0,
        isFavorite: (payload.rating ?? 0) >= 5,
        startedAt: status === 'reading' ? new Date() : null,
        finishedAt: status === 'read' ? new Date() : null,
        moods: payload.moods ?? [],
      },
      include: {
        book: true,
        notes: { orderBy: { createdAt: 'desc' } },
      },
    });

    return this.mapUserBook(upserted);
  }

  async updateUserBook(
    userBookId: string,
    payload: UpdateUserBookPayload,
    ownerUserId?: string,
  ): Promise<UserBook | null> {
    const existing = await this.prisma.userBook.findUnique({
      where: { id: userBookId },
      include: { book: true },
    });
    if (!existing) return null;
    if (ownerUserId && existing.userId !== ownerUserId) return null;

    // Exclusividade da posição no Top 4
    if (
      typeof payload.favoriteRank === 'number' &&
      payload.favoriteRank >= 1 &&
      payload.favoriteRank <= 4
    ) {
      await this.prisma.userBook.updateMany({
        where: {
          userId: existing.userId,
          favoriteRank: payload.favoriteRank,
          NOT: { id: userBookId },
        },
        data: { favoriteRank: null },
      });
    }

    const totalPages = existing.book.pages ?? 260;
    const nextStatus = payload.status ?? fromPrismaStatus(existing.status);
    const nextPage =
      payload.currentPage !== undefined
        ? Math.max(0, Math.min(totalPages, payload.currentPage))
        : nextStatus === 'read'
          ? totalPages
          : existing.currentPage;
    const progressPct = totalPages > 0 ? Math.min(100, (nextPage / totalPages) * 100) : 0;

    if (
      payload.coverUrl !== undefined ||
      payload.seriesName !== undefined ||
      payload.seriesOrder !== undefined ||
      payload.workType !== undefined
    ) {
      await this.prisma.book.update({
        where: { id: existing.bookId },
        data: {
          ...(payload.coverUrl !== undefined ? { coverUrl: payload.coverUrl } : {}),
          ...(payload.seriesName !== undefined
            ? { seriesName: payload.seriesName ? payload.seriesName.trim() : null }
            : {}),
          ...(payload.seriesOrder !== undefined ? { seriesOrder: payload.seriesOrder } : {}),
          ...(payload.workType !== undefined ? { workType: payload.workType } : {}),
        },
      });
    }

    const updated = await this.prisma.userBook.update({
      where: { id: userBookId },
      data: {
        status: toPrismaStatus(nextStatus),
        format: payload.format ? toPrismaFormat(payload.format) : undefined,
        currentPage: nextPage,
        progressPct,
        rating: payload.rating !== undefined ? payload.rating : undefined,
        isFavorite:
          payload.favoriteRank && payload.favoriteRank >= 1 ? true : payload.isFavorite,
        favoriteRank: payload.favoriteRank !== undefined ? payload.favoriteRank : undefined,
        review: payload.review !== undefined ? payload.review : undefined,
        reviewHasSpoiler:
          payload.reviewHasSpoiler !== undefined ? payload.reviewHasSpoiler : undefined,
        reviewCriteria:
          payload.reviewCriteria === null
            ? undefined
            : payload.reviewCriteria !== undefined
              ? (payload.reviewCriteria as object)
              : undefined,
        moods: payload.moods !== undefined ? payload.moods : undefined,
        spineColor: payload.spineColor,
        spineAccent: payload.spineAccent,
        readCount: nextStatus === 'read' && existing.readCount === 0 ? 1 : undefined,
        finishedAt:
          payload.finishedAt === null
            ? null
            : payload.finishedAt
              ? new Date(payload.finishedAt)
              : nextStatus === 'read' && !existing.finishedAt
                ? new Date()
                : undefined,
      },
      include: {
        book: true,
        notes: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (nextPage > existing.currentPage) {
      await this.prisma.readingSession.create({
        data: {
          userId: existing.userId,
          userBookId: existing.id,
          startPage: existing.currentPage,
          endPage: nextPage,
        },
      });
    }

    await this.prisma.buddyReadMember.updateMany({
      where: {
        userId: existing.userId,
        buddyRead: { bookId: existing.bookId },
      },
      data: { currentPage: nextPage },
    });

    return this.mapUserBook(updated);
  }

  async deleteUserBook(userBookId: string, ownerUserId?: string): Promise<boolean> {
    try {
      if (ownerUserId) {
        const existing = await this.prisma.userBook.findUnique({
          where: { id: userBookId },
          select: { userId: true },
        });
        if (!existing || existing.userId !== ownerUserId) return false;
      }
      await this.prisma.userBook.delete({ where: { id: userBookId } });
      return true;
    } catch {
      return false;
    }
  }

  async addNote(
    userBookId: string,
    input: AddNoteInput,
    ownerUserId?: string,
  ): Promise<ReadingNote | null> {
    const ub = await this.prisma.userBook.findUnique({ where: { id: userBookId } });
    if (!ub) return null;
    if (ownerUserId && ub.userId !== ownerUserId) return null;

    const note = await this.prisma.readingNote.create({
      data: {
        userId: ub.userId,
        userBookId: ub.id,
        content: input.content,
        page: input.page ?? null,
        isQuote: Boolean(input.isQuote),
        isPrivate: Boolean(input.isPrivate),
        spoilerPage: input.spoilerPage ?? null,
      },
    });

    return {
      id: note.id,
      text: note.content,
      page: note.page ?? undefined,
      isQuote: note.isQuote,
      isPrivate: note.isPrivate,
      spoilerPage: note.spoilerPage ?? undefined,
      isSpoiler: Boolean(note.spoilerPage),
      createdAt: note.createdAt.toISOString().slice(0, 10),
    };
  }

  async deleteNote(noteId: string, ownerUserId?: string): Promise<boolean> {
    try {
      if (ownerUserId) {
        const existing = await this.prisma.readingNote.findUnique({
          where: { id: noteId },
          select: { userId: true },
        });
        if (!existing || existing.userId !== ownerUserId) return false;
      }
      await this.prisma.readingNote.delete({ where: { id: noteId } });
      return true;
    } catch {
      return false;
    }
  }

  async createShelf(
    userId: string | undefined,
    input: {
      name: string;
      description?: string;
      isPublic?: boolean;
      bookendTheme?: string;
      woodTheme?: 'walnut' | 'oak' | 'espresso';
      bookIds?: string[];
    },
  ): Promise<CustomShelf> {
    const user = await this.resolveUserRecord(userId);
    const baseSlug = slugify(input.name);
    const existing = await this.prisma.shelf.findUnique({
      where: { userId_slug: { userId: user.id, slug: baseSlug } },
    });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const count = await this.prisma.shelf.count({ where: { userId: user.id } });
    const uniqueBookIds = input.bookIds ? [...new Set(input.bookIds)] : [];

    const created = await this.prisma.shelf.create({
      data: {
        userId: user.id,
        name: input.name,
        slug,
        description: input.description ?? null,
        isPublic: input.isPublic ?? true,
        bookendTheme: input.bookendTheme ?? 'none',
        woodTheme: input.woodTheme ?? null,
        sortOrder: count,
        ...(uniqueBookIds.length > 0
          ? {
              items: {
                create: uniqueBookIds.map((userBookId, position) => ({ userBookId, position })),
              },
            }
          : {}),
      },
      include: { items: { orderBy: { position: 'asc' } } },
    });

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      description: created.description ?? undefined,
      isPublic: created.isPublic,
      sortOrder: created.sortOrder,
      bookendTheme: created.bookendTheme ?? 'none',
      woodTheme: parseWoodTheme(created.woodTheme),
      bookIds: created.items.map((it) => it.userBookId),
    };
  }

  async updateShelf(
    _userId: string | undefined,
    shelfId: string,
    input: {
      name?: string;
      description?: string | null;
      isPublic?: boolean;
      bookendTheme?: string;
      woodTheme?: 'walnut' | 'oak' | 'espresso' | null;
      bookIds?: string[];
    },
  ): Promise<CustomShelf | null> {
    const existing = await this.prisma.shelf.findUnique({ where: { id: shelfId } });
    if (!existing) return null;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (input.bookIds !== undefined) {
        const uniqueBookIds = [...new Set(input.bookIds)];
        await tx.shelfItem.deleteMany({ where: { shelfId } });
        if (uniqueBookIds.length > 0) {
          await tx.shelfItem.createMany({
            data: uniqueBookIds.map((userBookId, position) => ({
              shelfId,
              userBookId,
              position,
            })),
          });
        }
      }

      return tx.shelf.update({
        where: { id: shelfId },
        data: {
          name: input.name?.trim() ? input.name.trim() : undefined,
          description: input.description !== undefined ? input.description : undefined,
          isPublic: input.isPublic !== undefined ? input.isPublic : undefined,
          bookendTheme: input.bookendTheme !== undefined ? input.bookendTheme : undefined,
          woodTheme: input.woodTheme !== undefined ? input.woodTheme : undefined,
        },
        include: { items: { orderBy: { position: 'asc' } } },
      });
    });

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      description: updated.description ?? undefined,
      isPublic: updated.isPublic,
      sortOrder: updated.sortOrder,
      bookendTheme: updated.bookendTheme ?? 'none',
      woodTheme: parseWoodTheme(updated.woodTheme),
      bookIds: updated.items.map((it) => it.userBookId),
    };
  }

  async reorderShelves(userId: string | undefined, shelfIds: string[]): Promise<CustomShelf[]> {
    const user = await this.resolveUserRecord(userId);
    await this.prisma.$transaction(
      shelfIds.map((id, sortOrder) =>
        this.prisma.shelf.updateMany({
          where: { id, userId: user.id },
          data: { sortOrder },
        }),
      ),
    );

    const rows = await this.prisma.shelf.findMany({
      where: { userId: user.id },
      include: { items: { orderBy: { position: 'asc' } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return rows.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      description: s.description ?? undefined,
      isPublic: s.isPublic,
      sortOrder: s.sortOrder,
      bookendTheme: s.bookendTheme ?? 'none',
      woodTheme: parseWoodTheme(s.woodTheme),
      bookIds: s.items.map((it) => it.userBookId),
    }));
  }

  async deleteShelf(_userId: string | undefined, shelfId: string): Promise<boolean> {
    try {
      await this.prisma.shelf.delete({ where: { id: shelfId } });
      return true;
    } catch {
      return false;
    }
  }

  async toggleBookInShelf(
    shelfId: string,
    userBookId: string,
    ownerUserId?: string,
  ): Promise<CustomShelf | null> {
    const shelf = await this.prisma.shelf.findUnique({
      where: { id: shelfId },
      include: { items: { orderBy: { position: 'asc' } } },
    });
    if (!shelf) return null;
    if (ownerUserId && shelf.userId !== ownerUserId) return null;
    if (ownerUserId) {
      const ub = await this.prisma.userBook.findUnique({
        where: { id: userBookId },
        select: { userId: true },
      });
      if (!ub || ub.userId !== ownerUserId) return null;
    }

    const existing = shelf.items.find((it) => it.userBookId === userBookId);
    if (existing) {
      await this.prisma.shelfItem.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.shelfItem.create({
        data: { shelfId, userBookId, position: shelf.items.length },
      });
    }

    const updated = await this.prisma.shelf.findUnique({
      where: { id: shelfId },
      include: { items: { orderBy: { position: 'asc' } } },
    });
    if (!updated) return null;

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      description: updated.description ?? undefined,
      isPublic: updated.isPublic,
      sortOrder: updated.sortOrder,
      bookendTheme: updated.bookendTheme ?? 'none',
      woodTheme: parseWoodTheme(updated.woodTheme),
      bookIds: updated.items.map((it) => it.userBookId),
    };
  }

  async createBuddyRead(bookId: string, memberUserIds: string[]): Promise<BuddyRead | null> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) return null;

    const existing = await this.prisma.buddyRead.findFirst({
      where: { bookId, isActive: true },
      include: { book: true, members: { include: { user: true } } },
    });
    if (existing) {
      return {
        id: existing.id,
        book: mapPrismaBook(existing.book),
        members: existing.members.map((m) => ({
          id: m.userId,
          name: m.user.name,
          handle: m.user.handle,
          initials: m.user.name.slice(0, 1).toUpperCase(),
          avatarUrl: m.user.avatarUrl ?? undefined,
          color: m.user.handle.includes('ana') ? '#9B7EDE' : '#F2A93B',
          currentPage: m.currentPage,
          lastUpdate: 'sincronizado',
        })),
        lockedNotesCount: 0,
        nextUnlockPage: 0,
        recentReaction: 'Leitura a dois ativa!',
        notes: [],
      };
    }

    // Garante que todos os membros tenham o livro na estante
    for (const uid of memberUserIds) {
      await this.addBook(uid, {
        title: book.title,
        author: book.author,
        isbn13: book.isbn13 ?? undefined,
        pages: book.pages ?? 260,
        publisher: book.publisher ?? undefined,
        coverUrl: book.coverUrl ?? undefined,
        spineColor: book.spineColor,
        status: 'reading',
      });
    }

    const inviteCode = `MRP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const created = await this.prisma.buddyRead.create({
      data: {
        bookId,
        inviteCode,
        members: {
          create: memberUserIds.map((userId) => ({ userId, currentPage: 0 })),
        },
      },
      include: {
        book: true,
        members: { include: { user: true } },
      },
    });

    return {
      id: created.id,
      book: mapPrismaBook(created.book),
      members: created.members.map((m) => ({
        id: m.userId,
        name: m.user.name,
        handle: m.user.handle,
        initials: m.user.name.slice(0, 1).toUpperCase(),
        avatarUrl: m.user.avatarUrl ?? undefined,
        color: m.user.handle.includes('ana') ? '#9B7EDE' : '#F2A93B',
        currentPage: m.currentPage,
        lastUpdate: 'agora',
      })),
      lockedNotesCount: 0,
      nextUnlockPage: 0,
      recentReaction: 'Leitura a dois iniciada!',
      notes: [],
    };
  }

  async logReadingSession(
    userId: string | undefined,
    input: LogSessionInput,
  ): Promise<{ id: string; userBook: UserBook | null }> {
    const user = await this.resolveUserRecord(userId);
    const created = await this.prisma.readingSession.create({
      data: {
        userId: user.id,
        userBookId: input.userBookId,
        startPage: input.startPage,
        endPage: input.endPage,
        durationMinutes: input.durationMinutes,
        note: input.note ?? null,
      },
    });

    const userBook = await this.updateUserBook(input.userBookId, {
      currentPage: input.endPage,
      status: 'reading',
    });

    return { id: created.id, userBook };
  }

  async getReadingStats(userId: string | undefined, year: number): Promise<ReadingStatsResponse> {
    const user = await this.resolveUserRecord(userId);
    const start = new Date(`${year}-01-01T00:00:00.000Z`);
    const end = new Date(`${year + 1}-01-01T00:00:00.000Z`);

    const [readRows, sessions] = await Promise.all([
      this.prisma.userBook.findMany({
        where: {
          userId: user.id,
          status: 'READ',
          finishedAt: { gte: start, lt: end },
        },
        include: { book: true },
        orderBy: { finishedAt: 'asc' },
      }),
      this.prisma.readingSession.findMany({
        where: { userId: user.id, readAt: { gte: start, lt: end } },
      }),
    ]);

    const totalPages = readRows.reduce((s, r) => s + (r.book.pages ?? 0), 0);
    const rated = readRows.filter((r) => r.rating !== null);
    const averageRating =
      rated.length > 0
        ? Math.round(
            (rated.reduce((s, r) => s + (r.rating?.toNumber() ?? 0), 0) / rated.length) * 10,
          ) / 10
        : null;

    const genreCount = new Map<string, number>();
    readRows.forEach((r) => {
      if (Array.isArray(r.book.genres)) {
        r.book.genres.forEach((g) => {
          if (typeof g === 'string' && g.trim()) {
            genreCount.set(g, (genreCount.get(g) ?? 0) + 1);
          }
        });
      }
    });
    const topGenres = Array.from(genreCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({ name, count }));

    const longest = readRows.slice().sort((a, b) => (b.book.pages ?? 0) - (a.book.pages ?? 0))[0];
    const totalMinutes = sessions.reduce((s, item) => s + (item.durationMinutes ?? 0), 0);

    const monthlyCalendar = MONTH_LABELS.map((label, idx) => {
      const month = idx + 1;
      return {
        month,
        label,
        books: readRows
          .filter((r) => r.finishedAt && r.finishedAt.getUTCMonth() + 1 === month)
          .map((r) => ({
            id: r.id,
            title: r.book.title,
            author: r.book.author,
            coverUrl: r.book.coverUrl ?? undefined,
            spineColor: r.spineColor || r.book.spineColor,
            rating: r.rating ? r.rating.toNumber() : null,
            finishedAt: r.finishedAt ? r.finishedAt.toISOString().slice(0, 10) : undefined,
          })),
      };
    });

    return {
      year,
      totalBooks: readRows.length,
      totalPages,
      totalMinutes,
      sessionsCount: sessions.length,
      averageRating,
      topGenres,
      longestBook: longest
        ? { title: longest.book.title, pages: longest.book.pages ?? 0 }
        : undefined,
      monthlyCalendar,
    };
  }

  async importCsvRows(
    userId: string | undefined,
    source: ImportSource,
    fileName: string | undefined,
    rows: ImportPreviewRow[],
    enrichedCount = 0,
  ): Promise<ImportResultSummary> {
    const user = await this.resolveUserRecord(userId);
    let createdCount = 0;
    let updatedCount = 0;
    let failedCount = 0;

    for (const row of rows) {
      try {
        const hash = buildMatchHash(row.title, row.author);
        const existingBook = row.isbn13
          ? await this.prisma.book.findUnique({ where: { isbn13: row.isbn13 } })
          : await this.prisma.book.findFirst({ where: { matchHash: hash } });

        const existingUb = existingBook
          ? await this.prisma.userBook.findUnique({
              where: { userId_bookId: { userId: user.id, bookId: existingBook.id } },
            })
          : null;

        await this.addBook(user.id, {
          title: row.title,
          author: row.author,
          isbn13: row.isbn13,
          pages: row.pages,
          status: row.status,
          format: row.format,
          rating: row.rating,
        });

        if (existingUb) updatedCount += 1;
        else createdCount += 1;
      } catch {
        failedCount += 1;
      }
    }

    await this.prisma.importJob.create({
      data: {
        userId: user.id,
        source: toPrismaImportSource(source),
        status: 'COMPLETED',
        fileName: fileName ?? null,
        totalRows: rows.length,
        createdCount,
        updatedCount,
        failedCount,
        completedAt: new Date(),
      },
    });

    return {
      source,
      totalRows: rows.length,
      createdCount,
      updatedCount,
      failedCount,
      enrichedCount,
    };
  }

  async getHardcoverConnection(
    userId: string | undefined,
  ): Promise<{ status: HardcoverStatus; encryptedToken?: string }> {
    const user = await this.resolveUserRecord(userId);
    const conn = await this.prisma.externalConnection.findUnique({
      where: { userId_provider: { userId: user.id, provider: 'HARDCOVER' } },
    });
    if (!conn) return { status: { connected: false } };
    return {
      status: {
        connected: conn.syncEnabled,
        lastSyncedAt: conn.lastSyncedAt ? conn.lastSyncedAt.toISOString() : undefined,
      },
      encryptedToken: conn.encryptedToken,
    };
  }

  async saveHardcoverConnection(
    userId: string | undefined,
    encryptedToken: string,
  ): Promise<HardcoverStatus> {
    const user = await this.resolveUserRecord(userId);
    await this.prisma.externalConnection.upsert({
      where: { userId_provider: { userId: user.id, provider: 'HARDCOVER' } },
      update: { encryptedToken, syncEnabled: true },
      create: {
        userId: user.id,
        provider: 'HARDCOVER',
        encryptedToken,
        syncEnabled: true,
      },
    });
    return { connected: true };
  }

  async markHardcoverSynced(userId: string | undefined): Promise<void> {
    const user = await this.resolveUserRecord(userId);
    await this.prisma.externalConnection.updateMany({
      where: { userId: user.id, provider: 'HARDCOVER' },
      data: { lastSyncedAt: new Date() },
    });
  }

  private toActor(user: {
    id: string;
    name: string;
    handle: string;
    avatarUrl?: string | null;
  }): FeedActor {
    const palette = ['#F2A93B', '#9B7EDE', '#6BBF8E', '#E07157', '#6BA8DE'];
    let hash = 0;
    for (let i = 0; i < user.handle.length; i += 1) {
      hash = (hash * 31 + user.handle.charCodeAt(i)) >>> 0;
    }
    const accentColor = user.handle.includes('ana')
      ? '#9B7EDE'
      : user.handle.includes('caio')
        ? '#F2A93B'
        : palette[hash % palette.length];

    return {
      id: user.id,
      name: user.name,
      handle: user.handle,
      initials: user.name.slice(0, 1).toUpperCase(),
      avatarUrl: user.avatarUrl ?? undefined,
      accentColor,
    };
  }

  private async hydrateSocialMetadata(
    viewerId: string,
    targets: Array<{ targetType: FeedTargetType; targetId: string }>,
  ) {
    if (targets.length === 0) {
      return {
        likesCount: new Map<string, number>(),
        likedByMe: new Set<string>(),
        commentsMap: new Map<string, FeedCommentItem[]>(),
      };
    }

    const ids = [...new Set(targets.map((t) => t.targetId))];
    const [likes, comments] = await Promise.all([
      this.prisma.feedLike.findMany({ where: { targetId: { in: ids } } }),
      this.prisma.feedComment.findMany({
        where: { targetId: { in: ids } },
        include: { user: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const likesCount = new Map<string, number>();
    const likedByMe = new Set<string>();
    for (const l of likes) {
      const key = `${l.targetType}:${l.targetId}`;
      likesCount.set(key, (likesCount.get(key) ?? 0) + 1);
      if (l.userId === viewerId) likedByMe.add(key);
    }

    const commentsMap = new Map<string, FeedCommentItem[]>();
    for (const c of comments) {
      const key = `${c.targetType}:${c.targetId}`;
      const list = commentsMap.get(key) ?? [];
      list.push({
        id: c.id,
        author: this.toActor(c.user),
        content: c.content,
        hasSpoiler: c.hasSpoiler,
        createdAt: c.createdAt.toISOString(),
      });
      commentsMap.set(key, list);
    }

    return { likesCount, likedByMe, commentsMap };
  }

  async getBookDetails(
    bookIdOrIsbn: string,
    viewerUserId?: string,
  ): Promise<BookDetailsResponse | null> {
    const viewer = await this.resolveUserRecord(viewerUserId);

    const bookRecord = await this.prisma.book.findFirst({
      where: {
        OR: [{ id: bookIdOrIsbn }, { isbn13: bookIdOrIsbn }, { isbn10: bookIdOrIsbn }],
      },
    });
    if (!bookRecord) return null;

    const allUserBooks = await this.prisma.userBook.findMany({
      where: { bookId: bookRecord.id },
      include: {
        user: true,
        book: true,
        notes: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const myRecord = allUserBooks.find((ub) => ub.userId === viewer.id) ?? null;
    const mySessionsRaw = myRecord
      ? await this.prisma.readingSession.findMany({
          where: { userBookId: myRecord.id },
          orderBy: { readAt: 'desc' },
          take: 20,
        })
      : [];

    const ratings = allUserBooks
      .map((ub) => (ub.rating ? ub.rating.toNumber() : null))
      .filter((r): r is number => typeof r === 'number' && r > 0);
    const averageRating =
      ratings.length > 0
        ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
        : null;

    const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: ratings.filter((r) => Math.round(r) === stars).length,
    }));

    const reviewRows = allUserBooks.filter((ub) => Boolean(ub.review?.trim()));
    const social = await this.hydrateSocialMetadata(
      viewer.id,
      reviewRows.map((r) => ({ targetType: 'REVIEW' as const, targetId: r.id })),
    );

    const reviews: CommunityReview[] = reviewRows.map((r) => {
      const key = `REVIEW:${r.id}`;
      const moods = Array.isArray(r.moods)
        ? r.moods.filter((m): m is string => typeof m === 'string')
        : [];
      return {
        userBookId: r.id,
        author: this.toActor(r.user),
        rating: r.rating ? r.rating.toNumber() : null,
        review: r.review!.trim(),
        hasSpoiler: r.reviewHasSpoiler,
        reviewCriteria: parseReviewCriteria(r.reviewCriteria),
        moods,
        finishedAt: r.finishedAt ? r.finishedAt.toISOString().slice(0, 10) : undefined,
        updatedAt: r.updatedAt.toISOString(),
        likesCount: social.likesCount.get(key) ?? 0,
        likedByMe: social.likedByMe.has(key),
        comments: social.commentsMap.get(key) ?? [],
      };
    });

    let seriesBooks: BookDetailsResponse['seriesBooks'] = [];
    if (bookRecord.seriesName) {
      const related = await this.prisma.book.findMany({
        where: { seriesName: bookRecord.seriesName },
        include: { userBooks: { where: { userId: viewer.id } } },
        orderBy: [{ seriesOrder: 'asc' }, { publishedYear: 'asc' }],
      });
      seriesBooks = related.map((rb) => ({
        id: rb.id,
        title: rb.title,
        author: rb.author,
        coverUrl: rb.coverUrl ?? undefined,
        spineColor: rb.spineColor,
        seriesOrder: rb.seriesOrder ? rb.seriesOrder.toNumber() : undefined,
        myStatus: rb.userBooks[0] ? fromPrismaStatus(rb.userBooks[0].status) : undefined,
      }));
    }

    const mySessions: ReadingSessionItem[] = mySessionsRaw.map((s) => ({
      id: s.id,
      startPage: s.startPage,
      endPage: s.endPage,
      durationMinutes: s.durationMinutes ?? undefined,
      note: s.note ?? undefined,
      readAt: s.readAt.toISOString(),
    }));

    return {
      book: mapPrismaBook(bookRecord),
      averageRating,
      ratingsCount: ratings.length,
      readersCount: allUserBooks.length,
      readingNowCount: allUserBooks.filter((ub) => ub.status === 'READING').length,
      ratingDistribution,
      reviews,
      myUserBook: myRecord ? this.mapUserBook(myRecord) : null,
      mySessions,
      seriesBooks,
    };
  }

  async ensureCatalogBook(book: BookSearchResult): Promise<Book> {
    const [saved] = await this.upsertCatalogBooks([book]);
    const record = await this.prisma.book.findUnique({ where: { id: saved.id } });
    if (record) return mapPrismaBook(record);
    return {
      id: saved.id,
      title: saved.title,
      author: saved.author,
      pages: saved.pages,
      year: saved.year,
      publisher: saved.publisher,
      isbn13: saved.isbn13,
      isbn10: saved.isbn10,
      coverUrl: saved.coverUrl,
      genres: saved.genres,
      synopsis: saved.synopsis,
      spineColor: saved.spineColor,
      spineAccent: saved.spineAccent,
      spineTextColor: saved.spineTextColor,
      coverSecondary: saved.coverSecondary,
      coverMotif: saved.coverMotif,
    };
  }

  async getTrendingBooks(): Promise<TrendingBookItem[]> {
    const books = await this.prisma.book.findMany({
      include: { userBooks: true },
      orderBy: { updatedAt: 'desc' },
      take: 30,
    });

    return books
      .map((b) => {
        const mapped = mapPrismaBook(b);
        const ratings = b.userBooks
          .map((ub) => (ub.rating ? ub.rating.toNumber() : null))
          .filter((r): r is number => typeof r === 'number' && r > 0);
        const averageRating =
          ratings.length > 0
            ? Math.round((ratings.reduce((a, c) => a + c, 0) / ratings.length) * 10) / 10
            : null;
        return {
          id: mapped.id,
          title: mapped.title,
          author: mapped.author,
          isbn13: mapped.isbn13,
          isbn10: mapped.isbn10,
          pages: mapped.pages,
          year: mapped.year,
          publisher: mapped.publisher,
          synopsis: mapped.synopsis,
          coverUrl: mapped.coverUrl,
          genres: mapped.genres,
          source: 'local' as const,
          externalId: mapped.id,
          spineColor: mapped.spineColor,
          spineAccent: mapped.spineAccent,
          spineTextColor: mapped.spineTextColor,
          coverSecondary: mapped.coverSecondary,
          coverMotif: mapped.coverMotif,
          averageRating,
          readersCount: b.userBooks.length,
          reviewsCount: b.userBooks.filter((ub) => Boolean(ub.review?.trim())).length,
        };
      })
      .sort((a, b) => b.readersCount - a.readersCount || (b.averageRating ?? 0) - (a.averageRating ?? 0))
      .slice(0, 14);
  }

  async getFeed(viewerUserId: string | undefined, filter: FeedFilter): Promise<FeedItem[]> {
    const viewer = await this.resolveUserRecord(viewerUserId);
    const onlyMine = filter === 'history';
    const onlyFollowing = filter === 'following';
    const onlyTbr = filter === 'tbr';

    let followingIds: string[] = [];
    if (onlyFollowing) {
      const rows = await this.prisma.userFollow.findMany({
        where: { followerId: viewer.id },
        select: { followingId: true },
      });
      followingIds = [viewer.id, ...rows.map((r) => r.followingId)];
    }

    let tbrBookIds: string[] = [];
    if (onlyTbr) {
      const rows = await this.prisma.userBook.findMany({
        where: { userId: viewer.id, status: 'WANT_TO_READ' },
        select: { bookId: true },
      });
      tbrBookIds = rows.map((r) => r.bookId);
      if (tbrBookIds.length === 0) return [];
    }

    const userScope = onlyMine
      ? { userId: viewer.id }
      : onlyFollowing
        ? { userId: { in: followingIds } }
        : {};

    const [reviewRows, sessionRows, noteRows] = await Promise.all([
      filter === 'all' || filter === 'reviews' || onlyMine || onlyFollowing || onlyTbr
        ? this.prisma.userBook.findMany({
            where: {
              ...userScope,
              ...(onlyTbr ? { bookId: { in: tbrBookIds } } : {}),
              OR: [{ review: { not: null } }, { status: 'READ' }],
            },
            include: { user: true, book: true },
            orderBy: { updatedAt: 'desc' },
            take: 25,
          })
        : Promise.resolve([]),
      filter === 'all' || filter === 'progress' || onlyMine || onlyFollowing
        ? this.prisma.readingSession.findMany({
            where: Object.keys(userScope).length > 0 ? userScope : undefined,
            include: { user: true, userBook: { include: { book: true } } },
            orderBy: { readAt: 'desc' },
            take: 25,
          })
        : Promise.resolve([]),
      filter === 'all' || filter === 'quotes' || onlyMine || onlyFollowing || onlyTbr
        ? this.prisma.readingNote.findMany({
            where: {
              ...userScope,
              ...(onlyMine ? {} : { isPrivate: false }),
              ...(onlyTbr ? { userBook: { bookId: { in: tbrBookIds } } } : {}),
            },
            include: { user: true, userBook: { include: { book: true } } },
            orderBy: { createdAt: 'desc' },
            take: 25,
          })
        : Promise.resolve([]),
    ]);

    const targets: Array<{ targetType: FeedTargetType; targetId: string }> = [
      ...reviewRows.map((r) => ({ targetType: 'REVIEW' as const, targetId: r.id })),
      ...sessionRows.map((s) => ({ targetType: 'SESSION' as const, targetId: s.id })),
      ...noteRows.map((n) => ({ targetType: 'NOTE' as const, targetId: n.id })),
    ];
    const social = await this.hydrateSocialMetadata(viewer.id, targets);

    const items: FeedItem[] = [];

    for (const r of reviewRows) {
      const hasReview = Boolean(r.review?.trim());
      if (filter === 'reviews' && !hasReview) continue;
      const key = `REVIEW:${r.id}`;
      const moods = Array.isArray(r.moods)
        ? r.moods.filter((m): m is string => typeof m === 'string')
        : [];
      items.push({
        id: key,
        targetType: 'REVIEW',
        targetId: r.id,
        kind: hasReview ? 'review' : 'finished',
        createdAt: r.updatedAt.toISOString(),
        actor: this.toActor(r.user),
        book: mapPrismaBook(r.book, r.spineColor, r.spineAccent),
        rating: r.rating ? r.rating.toNumber() : null,
        text: hasReview ? r.review!.trim() : undefined,
        hasSpoiler: r.reviewHasSpoiler,
        reviewCriteria: parseReviewCriteria(r.reviewCriteria),
        moods,
        likesCount: social.likesCount.get(key) ?? 0,
        likedByMe: social.likedByMe.has(key),
        comments: social.commentsMap.get(key) ?? [],
      });
    }

    for (const s of sessionRows) {
      const key = `SESSION:${s.id}`;
      items.push({
        id: key,
        targetType: 'SESSION',
        targetId: s.id,
        kind: 'progress',
        createdAt: s.readAt.toISOString(),
        actor: this.toActor(s.user),
        book: mapPrismaBook(s.userBook.book, s.userBook.spineColor, s.userBook.spineAccent),
        startPage: s.startPage,
        endPage: s.endPage,
        durationMinutes: s.durationMinutes ?? undefined,
        text: s.note ?? undefined,
        hasSpoiler: false,
        likesCount: social.likesCount.get(key) ?? 0,
        likedByMe: social.likedByMe.has(key),
        comments: social.commentsMap.get(key) ?? [],
      });
    }

    for (const n of noteRows) {
      const key = `NOTE:${n.id}`;
      items.push({
        id: key,
        targetType: 'NOTE',
        targetId: n.id,
        kind: 'quote',
        createdAt: n.createdAt.toISOString(),
        actor: this.toActor(n.user),
        book: mapPrismaBook(n.userBook.book, n.userBook.spineColor, n.userBook.spineAccent),
        page: n.page ?? undefined,
        text: n.content,
        hasSpoiler: Boolean(n.spoilerPage),
        likesCount: social.likesCount.get(key) ?? 0,
        likedByMe: social.likedByMe.has(key),
        comments: social.commentsMap.get(key) ?? [],
      });
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return items.slice(0, 40);
  }

  async toggleFeedLike(
    userId: string | undefined,
    targetType: FeedTargetType,
    targetId: string,
  ): Promise<{ liked: boolean; likesCount: number }> {
    const user = await this.resolveUserRecord(userId);
    const existing = await this.prisma.feedLike.findUnique({
      where: {
        userId_targetType_targetId: {
          userId: user.id,
          targetType,
          targetId,
        },
      },
    });

    if (existing) {
      await this.prisma.feedLike.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.feedLike.create({
        data: { userId: user.id, targetType, targetId },
      });
    }

    const likesCount = await this.prisma.feedLike.count({
      where: { targetType, targetId },
    });

    return { liked: !existing, likesCount };
  }

  async addFeedComment(
    userId: string | undefined,
    targetType: FeedTargetType,
    targetId: string,
    content: string,
    hasSpoiler: boolean,
  ): Promise<FeedCommentItem> {
    const user = await this.resolveUserRecord(userId);
    const created = await this.prisma.feedComment.create({
      data: {
        userId: user.id,
        targetType,
        targetId,
        content,
        hasSpoiler,
      },
      include: { user: true },
    });

    return {
      id: created.id,
      author: this.toActor(created.user),
      content: created.content,
      hasSpoiler: created.hasSpoiler,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async listBooksMissingCover(limit = 24): Promise<Book[]> {
    const rows = await this.prisma.book.findMany({
      where: { OR: [{ coverUrl: null }, { coverUrl: '' }] },
      take: limit,
    });
    return rows.map((b) => mapPrismaBook(b));
  }

  async updateBookCover(bookId: string, coverUrl: string): Promise<void> {
    await this.prisma.book.update({
      where: { id: bookId },
      data: { coverUrl: coverUrl.slice(0, 1000) },
    });
  }

  async toggleFollow(
    followerId: string,
    targetUserId: string,
  ): Promise<{ following: boolean; followersCount: number }> {
    const existing = await this.prisma.userFollow.findUnique({
      where: { followerId_followingId: { followerId, followingId: targetUserId } },
    });
    if (existing) {
      await this.prisma.userFollow.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.userFollow.create({
        data: { followerId, followingId: targetUserId },
      });
    }
    const followersCount = await this.prisma.userFollow.count({
      where: { followingId: targetUserId },
    });
    return { following: !existing, followersCount };
  }

  private mapPoll(
    poll: {
      id: string;
      question: string;
      createdAt: Date;
      user: { id: string; name: string; handle: string; avatarUrl: string | null };
      options: Array<{
        id: string;
        label: string;
        bookId: string | null;
        book: { id: string; title: string; author: string; coverUrl: string | null; spineColor: string } | null;
        votes: Array<{ userId: string }>;
      }>;
    },
    viewerUserId?: string,
  ): FeedPollItem {
    let totalVotes = 0;
    let myVoteOptionId: string | undefined;
    const options = poll.options.map((o) => {
      const votesCount = o.votes.length;
      totalVotes += votesCount;
      const votedByMe = Boolean(viewerUserId && o.votes.some((v) => v.userId === viewerUserId));
      if (votedByMe) myVoteOptionId = o.id;
      return {
        id: o.id,
        label: o.label,
        bookId: o.bookId ?? undefined,
        book: o.book
          ? {
              id: o.book.id,
              title: o.book.title,
              author: o.book.author,
              coverUrl: o.book.coverUrl ?? undefined,
              spineColor: o.book.spineColor,
            }
          : undefined,
        votesCount,
        votedByMe,
      };
    });
    return {
      id: poll.id,
      question: poll.question,
      author: this.toActor(poll.user),
      createdAt: poll.createdAt.toISOString(),
      totalVotes,
      myVoteOptionId,
      options,
    };
  }

  async listPolls(viewerUserId?: string): Promise<FeedPollItem[]> {
    const rows = await this.prisma.feedPoll.findMany({
      include: {
        user: true,
        options: {
          orderBy: { position: 'asc' },
          include: { book: true, votes: { select: { userId: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });
    return rows.map((p) => this.mapPoll(p, viewerUserId));
  }

  async createPoll(
    userId: string,
    question: string,
    options: { label: string; bookId?: string }[],
  ): Promise<FeedPollItem> {
    const created = await this.prisma.feedPoll.create({
      data: {
        userId,
        question,
        options: {
          create: options.map((opt, idx) => ({
            label: opt.label,
            bookId: opt.bookId ?? null,
            position: idx,
          })),
        },
      },
      include: {
        user: true,
        options: {
          orderBy: { position: 'asc' },
          include: { book: true, votes: { select: { userId: true } } },
        },
      },
    });
    return this.mapPoll(created, userId);
  }

  async votePoll(
    userId: string,
    pollId: string,
    optionId: string,
  ): Promise<FeedPollItem | null> {
    const option = await this.prisma.feedPollOption.findFirst({
      where: { id: optionId, pollId },
    });
    if (!option) return null;

    await this.prisma.feedPollVote.upsert({
      where: { pollId_userId: { pollId, userId } },
      update: { optionId },
      create: { pollId, optionId, userId },
    });

    const poll = await this.prisma.feedPoll.findUnique({
      where: { id: pollId },
      include: {
        user: true,
        options: {
          orderBy: { position: 'asc' },
          include: { book: true, votes: { select: { userId: true } } },
        },
      },
    });
    return poll ? this.mapPoll(poll, userId) : null;
  }

  async deletePoll(userId: string, pollId: string): Promise<boolean> {
    const poll = await this.prisma.feedPoll.findUnique({
      where: { id: pollId },
      select: { userId: true },
    });
    if (!poll || poll.userId !== userId) return false;
    await this.prisma.feedPoll.delete({ where: { id: pollId } });
    return true;
  }

  async listFocusRooms(): Promise<FocusRoomSummary[]> {
    const now = new Date();
    const active = await this.prisma.focusRoomSession.findMany({
      where: { isActive: true, expiresAt: { gt: now } },
      include: { user: true },
      orderBy: { startedAt: 'desc' },
    });

    return DEFAULT_FOCUS_ROOMS.map((room) => ({
      ...room,
      participants: active
        .filter((s) => s.roomName === room.roomName)
        .map((s) => ({
          userId: s.userId,
          actor: this.toActor(s.user),
          bookTitle: s.bookTitle,
          targetMinutes: s.targetMinutes,
          startedAt: s.startedAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
        })),
    }));
  }

  async joinFocusRoom(
    userId: string,
    input: { roomName: string; bookTitle: string; userBookId?: string; targetMinutes: number },
  ): Promise<FocusRoomSummary[]> {
    await this.prisma.focusRoomSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
    const expiresAt = new Date(Date.now() + input.targetMinutes * 60 * 1000);
    await this.prisma.focusRoomSession.create({
      data: {
        userId,
        roomName: input.roomName,
        bookTitle: input.bookTitle,
        userBookId: input.userBookId ?? null,
        targetMinutes: input.targetMinutes,
        expiresAt,
        isActive: true,
      },
    });
    return this.listFocusRooms();
  }

  async leaveFocusRoom(userId: string): Promise<void> {
    await this.prisma.focusRoomSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
  }
}

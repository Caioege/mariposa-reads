import type {
  BookFormat as PrismaBookFormat,
  ImportSource as PrismaImportSource,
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
  BookFormat,
  BookSearchResult,
  BuddyRead,
  BuddyReadNoteItem,
  ImportPreviewRow,
  ImportResultSummary,
  ImportSource,
  LibraryResponse,
  ReadingNote,
  ReadingStatus,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';
import type { AddNoteInput, CreateUserInput, LibraryRepository } from './types';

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

function mapPrismaUser(user: {
  id: string;
  name: string;
  handle: string;
  email: string;
  bio: string | null;
  yearlyGoal: number;
  shelfTheme: string;
}): UserProfile {
  return {
    id: user.id,
    name: user.name,
    handle: user.handle,
    email: user.email,
    bio: user.bio ?? '',
    initials: user.name.slice(0, 1).toUpperCase(),
    accentColor: user.handle.includes('ana') ? '#9B7EDE' : '#F2A93B',
    yearlyGoal: user.yearlyGoal,
    shelfTheme: user.shelfTheme,
    streakDays: 19,
  };
}

function mapPrismaBook(book: {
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
}, overrideSpineColor?: string | null, overrideSpineAccent?: string | null): UserBook['book'] {
  const style = pickFallbackBookStyle(`${book.title}:${book.author}`);
  const spineColor = overrideSpineColor || book.spineColor || style.spineColor;
  const genres = Array.isArray(book.genres)
    ? book.genres.filter((g): g is string => typeof g === 'string')
    : [];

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
  };
}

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
        passwordHash: 'local-only',
        bio: 'Lendo de madrugada sob o abajur.',
      },
    });
  }

  private mapUserBook(row: {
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
  }): UserBook {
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
      customShelves: [],
      moods,
      startedAt: row.startedAt ? row.startedAt.toISOString().slice(0, 10) : undefined,
      finishedAt: row.finishedAt ? row.finishedAt.toISOString().slice(0, 10) : undefined,
      review: row.review ?? undefined,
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

  async listUsers(): Promise<UserProfile[]> {
    const users = await this.prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    return users.map(mapPrismaUser);
  }

  async createUser(input: CreateUserInput): Promise<UserProfile> {
    const handle = input.handle.startsWith('@') ? input.handle : `@${input.handle}`;
    const created = await this.prisma.user.create({
      data: {
        name: input.name,
        handle,
        email: input.email,
        passwordHash: 'local-only',
        bio: input.bio ?? 'Novo leitor no Mariposa.',
        yearlyGoal: input.yearlyGoal ?? 24,
      },
    });
    return mapPrismaUser(created);
  }

  async updateUser(
    id: string,
    input: Partial<Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme'>>,
  ): Promise<UserProfile | null> {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) return null;
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        name: input.name,
        bio: input.bio,
        yearlyGoal: input.yearlyGoal,
        shelfTheme: input.shelfTheme,
      },
    });
    return mapPrismaUser(updated);
  }

  async getLibrary(userId?: string): Promise<LibraryResponse> {
    const user = await this.resolveUserRecord(userId);
    const rows = await this.prisma.userBook.findMany({
      where: { userId: user.id },
      include: {
        book: true,
        notes: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
    });

    const buddyRows = await this.prisma.buddyRead.findMany({
      where: { isActive: true, members: { some: { userId: user.id } } },
      include: {
        book: true,
        members: { include: { user: true } },
      },
    });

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
      books: rows.map((r) => this.mapUserBook(r)),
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
          ...(digits.length >= 10 ? [{ isbn13: digits }] : []),
        ],
      },
      take: 10,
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
          matchHash,
        },
      });
    } else if (!book.coverUrl && payload.coverUrl) {
      book = await this.prisma.book.update({
        where: { id: book.id },
        data: { coverUrl: payload.coverUrl },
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
  ): Promise<UserBook | null> {
    const existing = await this.prisma.userBook.findUnique({
      where: { id: userBookId },
      include: { book: true },
    });
    if (!existing) return null;

    const totalPages = existing.book.pages ?? 260;
    const nextStatus = payload.status ?? fromPrismaStatus(existing.status);
    const nextPage =
      payload.currentPage !== undefined
        ? Math.max(0, Math.min(totalPages, payload.currentPage))
        : nextStatus === 'read'
          ? totalPages
          : existing.currentPage;
    const progressPct = totalPages > 0 ? Math.min(100, (nextPage / totalPages) * 100) : 0;

    if (payload.coverUrl !== undefined) {
      await this.prisma.book.update({
        where: { id: existing.bookId },
        data: { coverUrl: payload.coverUrl },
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
        isFavorite: payload.isFavorite,
        favoriteRank: payload.favoriteRank !== undefined ? payload.favoriteRank : undefined,
        review: payload.review !== undefined ? payload.review : undefined,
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

    // Atualiza progresso em leituras conjuntas (BuddyRead)
    await this.prisma.buddyReadMember.updateMany({
      where: {
        userId: existing.userId,
        buddyRead: { bookId: existing.bookId },
      },
      data: { currentPage: nextPage },
    });

    return this.mapUserBook(updated);
  }

  async deleteUserBook(userBookId: string): Promise<boolean> {
    try {
      await this.prisma.userBook.delete({ where: { id: userBookId } });
      return true;
    } catch {
      return false;
    }
  }

  async addNote(userBookId: string, input: AddNoteInput): Promise<ReadingNote | null> {
    const ub = await this.prisma.userBook.findUnique({ where: { id: userBookId } });
    if (!ub) return null;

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

  async deleteNote(noteId: string): Promise<boolean> {
    try {
      await this.prisma.readingNote.delete({ where: { id: noteId } });
      return true;
    } catch {
      return false;
    }
  }

  async createBuddyRead(bookId: string, memberUserIds: string[]): Promise<BuddyRead | null> {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) return null;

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

  async importCsvRows(
    userId: string | undefined,
    source: ImportSource,
    fileName: string | undefined,
    rows: ImportPreviewRow[],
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
    };
  }
}

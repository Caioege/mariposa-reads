import {
  buildMatchHash,
  darkenHex,
  getContrastTextHex,
  INITIAL_BUDDY_READ,
  INITIAL_USER_BOOKS,
  pickFallbackBookStyle,
} from '@mariposa/shared';
import type {
  AddBookPayload,
  BookSearchResult,
  BuddyRead,
  BuddyReadNoteItem,
  ImportPreviewRow,
  ImportResultSummary,
  ImportSource,
  LibraryResponse,
  ReadingNote,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';
import type { AddNoteInput, CreateUserInput, LibraryRepository } from './types';

function cloneBookList(items: UserBook[]): UserBook[] {
  return items.map((item) => ({
    ...item,
    book: { ...item.book, genres: [...item.book.genres] },
    customShelves: [...item.customShelves],
    moods: [...item.moods],
    notes: item.notes.map((n) => ({ ...n })),
  }));
}

export class MemoryLibraryRepository implements LibraryRepository {
  readonly kind = 'memory' as const;

  private users: UserProfile[] = [
    {
      id: 'u-caio',
      name: 'Caio',
      handle: '@caio.mariposa',
      email: 'caio@mariposa.local',
      bio: 'Lendo de madrugada sob o abajur. Nacionais, ficção especulativa e releituras a dois.',
      initials: 'C',
      accentColor: '#F2A93B',
      yearlyGoal: 24,
      shelfTheme: 'walnut',
      streakDays: 19,
    },
    {
      id: 'u-ana',
      name: 'Ana',
      handle: '@ana.leituras',
      email: 'ana@mariposa.local',
      bio: 'Café quente, post-its coloridos e romances que ficam ecoando por semanas.',
      initials: 'A',
      accentColor: '#9B7EDE',
      yearlyGoal: 30,
      shelfTheme: 'walnut',
      streakDays: 24,
    },
  ];

  private booksByUser = new Map<string, UserBook[]>();
  private buddyReads: BuddyRead[] = [];

  constructor() {
    this.booksByUser.set('u-caio', cloneBookList(INITIAL_USER_BOOKS));

    const anaBooks = cloneBookList(INITIAL_USER_BOOKS.slice(0, 6)).map((item) => {
      if (item.bookId === 'b-torto') {
        return {
          ...item,
          id: 'ana-ub-torto',
          currentPage: 196,
          status: 'reading' as const,
          notes: [
            {
              id: 'br-note-1',
              text: 'A cena da noite da colheita me deixou completamente arrepiada — olha a força da voz da Belonísia aqui.',
              page: 190,
              spoilerPage: 190,
              createdAt: '2026-12-26',
            },
            {
              id: 'br-note-2',
              text: 'Não acredito no que acontece com o pai delas logo depois... me manda mensagem quando chegar aqui!',
              page: 194,
              spoilerPage: 194,
              createdAt: '2026-12-27',
            },
          ],
        };
      }
      return {
        ...item,
        id: `ana-${item.id}`,
      };
    });
    this.booksByUser.set('u-ana', anaBooks);

    this.buddyReads = [
      {
        ...INITIAL_BUDDY_READ,
        book: { ...INITIAL_BUDDY_READ.book },
        members: INITIAL_BUDDY_READ.members.map((m) => ({
          ...m,
          id: m.initials === 'C' ? 'u-caio' : 'u-ana',
        })),
        notes: INITIAL_BUDDY_READ.notes.map((n) => ({ ...n })),
      },
    ];
  }

  private resolveUser(userId?: string): UserProfile {
    if (userId) {
      const found = this.users.find((u) => u.id === userId || u.handle === userId);
      if (found) return found;
    }
    return this.users[0];
  }

  private buildFilteredBuddyReads(viewerId: string): BuddyRead[] {
    return this.buddyReads.map((br) => {
      const syncedMembers = br.members.map((m) => {
        const userShelf = this.booksByUser.get(m.id) ?? [];
        const match = userShelf.find((ub) => ub.bookId === br.book.id);
        return {
          ...m,
          currentPage: match ? match.currentPage : m.currentPage,
        };
      });

      const viewerPage =
        syncedMembers.find((m) => m.id === viewerId)?.currentPage ?? 0;

      const filteredNotes: BuddyReadNoteItem[] = br.notes
        .slice()
        .sort((a, b) => a.page - b.page)
        .map((note) => {
          const unlocked = note.authorId === viewerId || viewerPage >= note.page;
          return {
            ...note,
            unlocked,
            content: unlocked ? note.content : '',
          };
        });

      const locked = filteredNotes.filter((n) => !n.unlocked);
      const nextUnlockPage = locked.length > 0 ? locked[0].page : 0;

      return {
        ...br,
        members: syncedMembers,
        notes: filteredNotes,
        lockedNotesCount: locked.length,
        nextUnlockPage,
        recentReaction:
          locked.length > 0
            ? `${locked.length} nota(s) selada(s) — desbloqueia na pág. ${nextUnlockPage}`
            : 'Todas as notas desta leitura estão desbloqueadas!',
      };
    });
  }

  async listUsers(): Promise<UserProfile[]> {
    return this.users.map((u) => ({ ...u }));
  }

  async createUser(input: CreateUserInput): Promise<UserProfile> {
    const id = `u-${Date.now()}`;
    const handle = input.handle.startsWith('@') ? input.handle : `@${input.handle}`;
    const profile: UserProfile = {
      id,
      name: input.name,
      handle,
      email: input.email,
      bio: input.bio ?? 'Novo leitor no Mariposa.',
      initials: input.name.slice(0, 1).toUpperCase(),
      accentColor: '#6BBF8E',
      yearlyGoal: input.yearlyGoal ?? 24,
      shelfTheme: 'walnut',
      streakDays: 1,
    };
    this.users.push(profile);
    this.booksByUser.set(id, []);
    return profile;
  }

  async updateUser(
    id: string,
    input: Partial<Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme'>>,
  ): Promise<UserProfile | null> {
    const idx = this.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    this.users[idx] = { ...this.users[idx], ...input };
    return { ...this.users[idx] };
  }

  async getLibrary(userId?: string): Promise<LibraryResponse> {
    const user = this.resolveUser(userId);
    const books = this.booksByUser.get(user.id) ?? [];
    return {
      storage: 'memory',
      user: { ...user },
      books: cloneBookList(books),
      buddyReads: this.buildFilteredBuddyReads(user.id),
    };
  }

  async searchLocalBooks(query: string): Promise<BookSearchResult[]> {
    const q = query.toLowerCase().trim();
    const digits = q.replace(/\D/g, '');
    if (!q) return [];
    const seen = new Set<string>();
    const results: BookSearchResult[] = [];

    for (const shelf of this.booksByUser.values()) {
      for (const ub of shelf) {
        const b = ub.book;
        if (seen.has(b.id)) continue;
        const hit =
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          (digits.length >= 10 && (b.isbn13 ?? '').includes(digits));
        if (!hit) continue;
        seen.add(b.id);
        results.push({
          id: b.id,
          title: b.title,
          author: b.author,
          isbn13: b.isbn13,
          isbn10: b.isbn10,
          pages: b.pages,
          year: b.year,
          publisher: b.publisher,
          synopsis: b.synopsis,
          coverUrl: b.coverUrl,
          genres: b.genres,
          source: 'local',
          externalId: b.id,
          spineColor: b.spineColor,
          spineAccent: b.spineAccent,
          spineTextColor: b.spineTextColor,
          coverSecondary: b.coverSecondary,
          coverMotif: b.coverMotif,
        });
      }
    }

    return results;
  }

  async addBook(userId: string | undefined, payload: AddBookPayload): Promise<UserBook> {
    const user = this.resolveUser(userId ?? payload.userId);
    const shelf = this.booksByUser.get(user.id) ?? [];
    const matchHash = buildMatchHash(payload.title, payload.author);

    const existing = shelf.find(
      (ub) =>
        (payload.isbn13 && ub.book.isbn13 === payload.isbn13) ||
        buildMatchHash(ub.book.title, ub.book.author) === matchHash,
    );
    if (existing) {
      return existing;
    }

    const style = pickFallbackBookStyle(`${payload.title}:${payload.author}`);
    const spineColor = payload.spineColor ?? style.spineColor;
    const pages = payload.pages && payload.pages > 0 ? payload.pages : 260;
    const status = payload.status ?? 'want_to_read';
    const currentPage =
      status === 'read' ? pages : Math.min(pages, Math.max(0, payload.currentPage ?? 0));

    const bookId = `b-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newUserBook: UserBook = {
      id: `ub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      bookId,
      book: {
        id: bookId,
        title: payload.title,
        author: payload.author,
        pages,
        year: payload.year ?? new Date().getFullYear(),
        publisher: payload.publisher ?? 'Editora não informada',
        isbn13: payload.isbn13,
        isbn10: payload.isbn10,
        coverUrl: payload.coverUrl,
        externalSource: payload.externalSource,
        externalId: payload.externalId,
        genres: payload.genres ?? [],
        synopsis: payload.synopsis ?? '',
        spineColor,
        spineAccent: payload.spineAccent ?? style.spineAccent,
        spineTextColor: payload.spineTextColor ?? getContrastTextHex(spineColor),
        coverSecondary: payload.coverSecondary ?? darkenHex(spineColor, 0.58),
        coverMotif: payload.coverMotif ?? style.coverMotif,
      },
      status,
      format: payload.format ?? 'physical',
      currentPage,
      rating: payload.rating ?? null,
      readCount: status === 'read' ? 1 : 0,
      isFavorite: (payload.rating ?? 0) >= 5,
      customShelves: [],
      moods: [],
      startedAt: status === 'reading' ? new Date().toISOString().slice(0, 10) : undefined,
      finishedAt: status === 'read' ? new Date().toISOString().slice(0, 10) : undefined,
      notes: [],
    };

    shelf.unshift(newUserBook);
    this.booksByUser.set(user.id, shelf);
    return newUserBook;
  }

  async updateUserBook(
    userBookId: string,
    payload: UpdateUserBookPayload,
  ): Promise<UserBook | null> {
    for (const [userId, shelf] of this.booksByUser.entries()) {
      const idx = shelf.findIndex((ub) => ub.id === userBookId);
      if (idx === -1) continue;

      const current = shelf[idx];
      const nextStatus = payload.status ?? current.status;
      const nextPage =
        payload.currentPage !== undefined
          ? Math.max(0, Math.min(current.book.pages, payload.currentPage))
          : nextStatus === 'read'
            ? current.book.pages
            : current.currentPage;

      const spineColor = payload.spineColor ?? current.book.spineColor;
      const updatedBook = {
        ...current.book,
        spineColor,
        spineAccent: payload.spineAccent ?? current.book.spineAccent,
        spineTextColor: payload.spineColor
          ? getContrastTextHex(spineColor)
          : current.book.spineTextColor,
        coverSecondary: payload.spineColor
          ? darkenHex(spineColor, 0.58)
          : current.book.coverSecondary,
        coverUrl:
          payload.coverUrl === null
            ? undefined
            : payload.coverUrl !== undefined
              ? payload.coverUrl
              : current.book.coverUrl,
      };

      const updated: UserBook = {
        ...current,
        book: updatedBook,
        status: nextStatus,
        format: payload.format ?? current.format,
        currentPage: nextPage,
        rating: payload.rating !== undefined ? payload.rating : current.rating,
        isFavorite: payload.isFavorite ?? current.isFavorite,
        favoriteRank:
          payload.favoriteRank === null
            ? undefined
            : payload.favoriteRank !== undefined
              ? payload.favoriteRank
              : current.favoriteRank,
        review:
          payload.review === null
            ? undefined
            : payload.review !== undefined
              ? payload.review
              : current.review,
        readCount:
          nextStatus === 'read' && current.readCount === 0 ? 1 : current.readCount,
        finishedAt:
          payload.finishedAt === null
            ? undefined
            : payload.finishedAt !== undefined
              ? payload.finishedAt
              : nextStatus === 'read' && !current.finishedAt
                ? new Date().toISOString().slice(0, 10)
                : current.finishedAt,
      };

      shelf[idx] = updated;
      this.booksByUser.set(userId, shelf);

      // Mantém BuddyRead sincronizado
      for (const br of this.buddyReads) {
        if (br.book.id !== updated.bookId) continue;
        const member = br.members.find((m) => m.id === userId);
        if (member) {
          member.currentPage = updated.currentPage;
          member.lastUpdate = 'agora';
        }
      }

      return updated;
    }

    return null;
  }

  async deleteUserBook(userBookId: string): Promise<boolean> {
    for (const [userId, shelf] of this.booksByUser.entries()) {
      const next = shelf.filter((ub) => ub.id !== userBookId);
      if (next.length !== shelf.length) {
        this.booksByUser.set(userId, next);
        return true;
      }
    }
    return false;
  }

  async addNote(userBookId: string, input: AddNoteInput): Promise<ReadingNote | null> {
    for (const [userId, shelf] of this.booksByUser.entries()) {
      const item = shelf.find((ub) => ub.id === userBookId);
      if (!item) continue;

      const note: ReadingNote = {
        id: `n-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        text: input.content,
        page: input.page,
        isQuote: input.isQuote,
        isPrivate: input.isPrivate,
        spoilerPage: input.spoilerPage,
        isSpoiler: Boolean(input.spoilerPage),
        createdAt: new Date().toISOString().slice(0, 10),
      };

      item.notes.unshift(note);
      if (input.isQuote && !item.quote) {
        item.quote = input.content;
      }

      // Se a nota tiver página/spoilerPage e o livro estiver em um BuddyRead, adiciona lá também
      if (!input.isPrivate && (input.spoilerPage || input.page)) {
        const user = this.resolveUser(userId);
        for (const br of this.buddyReads) {
          if (br.book.id !== item.bookId) continue;
          br.notes.push({
            id: note.id,
            authorId: user.id,
            authorName: user.name,
            page: input.spoilerPage ?? input.page ?? item.currentPage,
            unlocked: true,
            content: input.content,
            createdAt: note.createdAt,
          });
        }
      }

      return note;
    }

    return null;
  }

  async deleteNote(noteId: string): Promise<boolean> {
    let removed = false;
    for (const shelf of this.booksByUser.values()) {
      for (const ub of shelf) {
        const before = ub.notes.length;
        ub.notes = ub.notes.filter((n) => n.id !== noteId);
        if (ub.notes.length !== before) removed = true;
      }
    }
    return removed;
  }

  async createBuddyRead(bookId: string, memberUserIds: string[]): Promise<BuddyRead | null> {
    let foundBook: UserBook['book'] | null = null;
    for (const shelf of this.booksByUser.values()) {
      const hit = shelf.find((ub) => ub.bookId === bookId);
      if (hit) {
        foundBook = hit.book;
        break;
      }
    }
    if (!foundBook) return null;

    const members = memberUserIds
      .map((id) => this.users.find((u) => u.id === id))
      .filter((u): u is UserProfile => Boolean(u))
      .map((u) => ({
        id: u.id,
        name: u.name,
        handle: u.handle,
        initials: u.initials,
        color: u.accentColor,
        currentPage: 0,
        lastUpdate: 'agora',
      }));

    const br: BuddyRead = {
      id: `br-${Date.now()}`,
      book: { ...foundBook },
      members,
      lockedNotesCount: 0,
      nextUnlockPage: 0,
      recentReaction: 'Leitura a dois iniciada!',
      notes: [],
    };
    this.buddyReads.unshift(br);
    return br;
  }

  async importCsvRows(
    userId: string | undefined,
    source: ImportSource,
    _fileName: string | undefined,
    rows: ImportPreviewRow[],
  ): Promise<ImportResultSummary> {
    const user = this.resolveUser(userId);
    const shelf = this.booksByUser.get(user.id) ?? [];
    let createdCount = 0;
    let updatedCount = 0;
    let failedCount = 0;

    for (const row of rows) {
      try {
        const hash = buildMatchHash(row.title, row.author);
        const existing = shelf.find(
          (ub) =>
            (row.isbn13 && ub.book.isbn13 === row.isbn13) ||
            buildMatchHash(ub.book.title, ub.book.author) === hash,
        );
        if (existing) {
          existing.status = row.status;
          existing.format = row.format;
          existing.rating = row.rating ?? existing.rating;
          existing.finishedAt = row.finishedAt ?? existing.finishedAt;
          existing.review = row.review ?? existing.review;
          existing.readCount = Math.max(existing.readCount, row.readCount);
          if (row.status === 'read') existing.currentPage = existing.book.pages;
          updatedCount += 1;
        } else {
          await this.addBook(user.id, {
            title: row.title,
            author: row.author,
            isbn13: row.isbn13,
            pages: row.pages,
            status: row.status,
            format: row.format,
            rating: row.rating,
          });
          createdCount += 1;
        }
      } catch {
        failedCount += 1;
      }
    }

    return {
      source,
      totalRows: rows.length,
      createdCount,
      updatedCount,
      failedCount,
    };
  }
}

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
  Book,
  BookDetailsResponse,
  BookSearchResult,
  BuddyRead,
  BuddyReadNoteItem,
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
  ReadingStatsResponse,
  TrendingBookItem,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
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

function cloneBookList(items: UserBook[]): UserBook[] {
  return items.map((item) => ({
    ...item,
    book: { ...item.book, genres: [...item.book.genres] },
    customShelves: [...item.customShelves],
    moods: [...item.moods],
    notes: item.notes.map((n) => ({ ...n })),
  }));
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `prateleira-${Date.now()}`;
}

interface StoredSession {
  id: string;
  userId: string;
  userBookId: string;
  durationMinutes: number;
  readAt: string;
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

  private passwordHashes = new Map<string, string>();
  private oauthLinks = new Map<string, string>(); // `${provider}:${accountId}` -> userId
  private booksByUser = new Map<string, UserBook[]>();
  private catalogCache = new Map<string, BookSearchResult>();
  private shelvesByUser = new Map<string, CustomShelf[]>();
  private sessions: StoredSession[] = [];
  private buddyReads: BuddyRead[] = [];
  private hardcoverByUser = new Map<string, { encryptedToken: string; lastSyncedAt?: string }>();

  constructor() {
    const defaultHash = hashPassword('mariposa123');
    this.passwordHashes.set('u-caio', defaultHash);
    this.passwordHashes.set('u-ana', defaultHash);

    this.booksByUser.set('u-caio', cloneBookList(INITIAL_USER_BOOKS));
    this.shelvesByUser.set('u-caio', [
      {
        id: 'sh-nacionais',
        name: 'Nacionais',
        slug: 'nacionais',
        description: 'Literatura brasileira que aquece o peito',
        isPublic: true,
        sortOrder: 0,
        bookIds: INITIAL_USER_BOOKS.filter((b) => b.customShelves.includes('Nacionais')).map((b) => b.id),
      },
      {
        id: 'sh-casal',
        name: 'Pra ler juntos',
        slug: 'pra-ler-juntos',
        description: 'Fila compartilhada do casal',
        isPublic: true,
        sortOrder: 1,
        bookIds: INITIAL_USER_BOOKS.filter((b) => b.customShelves.includes('Casal')).map((b) => b.id),
      },
    ]);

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
      return { ...item, id: `ana-${item.id}` };
    });
    this.booksByUser.set('u-ana', anaBooks);
    this.shelvesByUser.set('u-ana', []);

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
    return this.buddyReads
      .filter((br) => br.members.some((m) => m.id === viewerId))
      .map((br) => {
        const syncedMembers = br.members.map((m) => {
          const userShelf = this.booksByUser.get(m.id) ?? [];
          const match = userShelf.find((ub) => ub.bookId === br.book.id);
          return {
            ...m,
            currentPage: match ? match.currentPage : m.currentPage,
          };
        });

        const viewerPage = syncedMembers.find((m) => m.id === viewerId)?.currentPage ?? 0;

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

  async getUserById(id: string): Promise<UserProfile | null> {
    const found = this.users.find((u) => u.id === id);
    return found ? { ...found } : null;
  }

  async authenticateUser(identifier: string, password: string): Promise<UserProfile | null> {
    const clean = identifier.trim().toLowerCase();
    const user = this.users.find(
      (u) =>
        (u.email ?? '').toLowerCase() === clean ||
        u.handle.toLowerCase() === clean ||
        u.handle.toLowerCase() === `@${clean}`,
    );
    if (!user) return null;
    const hash = this.passwordHashes.get(user.id) ?? '';
    return verifyPassword(password, hash) ? { ...user } : null;
  }

  async registerUser(input: CreateUserInput & { password: string }): Promise<UserProfile> {
    const handle = input.handle.startsWith('@') ? input.handle : `@${input.handle}`;
    if (
      this.users.some(
        (u) =>
          (u.email ?? '').toLowerCase() === input.email.toLowerCase() ||
          u.handle.toLowerCase() === handle.toLowerCase(),
      )
    ) {
      throw new Error('E-mail ou @handle já cadastrado.');
    }
    const created = await this.createUser(input);
    this.passwordHashes.set(created.id, hashPassword(input.password));
    return created;
  }

  async upsertOAuthUser(input: UpsertOAuthUserInput): Promise<UserProfile> {
    const linkKey = `${input.provider}:${input.providerAccountId}`;
    const linkedId = this.oauthLinks.get(linkKey);
    if (linkedId) {
      const existing = await this.getUserById(linkedId);
      if (existing) return existing;
    }

    if (input.email) {
      const byEmail = this.users.find(
        (u) => (u.email ?? '').toLowerCase() === input.email!.toLowerCase(),
      );
      if (byEmail) {
        this.oauthLinks.set(linkKey, byEmail.id);
        return { ...byEmail };
      }
    }

    const baseName = input.name?.trim() || (input.provider === 'apple' ? 'Leitor Apple' : 'Leitor Google');
    const slugBase = baseName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '') || 'leitor';
    const created = await this.createUser({
      name: baseName,
      handle: `@${slugBase}.${Math.floor(Math.random() * 900 + 100)}`,
      email: input.email || `${input.provider}.${input.providerAccountId.slice(0, 12)}@mariposa.local`,
      bio: `Chegou no Mariposa via ${input.provider === 'apple' ? 'Apple' : 'Google'}.`,
    });
    this.oauthLinks.set(linkKey, created.id);
    return created;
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
    this.shelvesByUser.set(id, []);
    if (input.password) {
      this.passwordHashes.set(id, hashPassword(input.password));
    }
    return profile;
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
    const idx = this.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const { avatarUrl, shelfBookends, ...rest } = input;
    this.users[idx] = {
      ...this.users[idx],
      ...rest,
      ...(shelfBookends !== undefined
        ? { shelfBookends: { ...(this.users[idx].shelfBookends ?? {}), ...shelfBookends } }
        : {}),
      ...(avatarUrl !== undefined ? { avatarUrl: avatarUrl ?? undefined } : {}),
      initials: input.name ? input.name.slice(0, 1).toUpperCase() : this.users[idx].initials,
    };
    return { ...this.users[idx] };
  }

  async getLibrary(userId?: string): Promise<LibraryResponse> {
    const user = this.resolveUser(userId);
    const shelves = (this.shelvesByUser.get(user.id) ?? [])
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((s) => ({
        ...s,
        bookIds: [...s.bookIds],
      }));
    const books = cloneBookList(this.booksByUser.get(user.id) ?? []).map((ub) => ({
      ...ub,
      customShelves: shelves.filter((s) => s.bookIds.includes(ub.id)).map((s) => s.name),
    }));
    return {
      storage: 'memory',
      user: { ...user },
      books,
      shelves,
      buddyReads: this.buildFilteredBuddyReads(user.id),
    };
  }

  async searchLocalBooks(query: string): Promise<BookSearchResult[]> {
    const q = query.toLowerCase().trim();
    const digits = q.replace(/\D/g, '');
    if (!q) return [];
    const seen = new Set<string>();
    const results: BookSearchResult[] = [];

    const checkAndPush = (item: BookSearchResult) => {
      const key = item.isbn13 || buildMatchHash(item.title, item.author);
      if (seen.has(key)) return;
      const hit =
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        (digits.length >= 10 &&
          ((item.isbn13 ?? '').includes(digits) || (item.isbn10 ?? '').includes(digits)));
      if (!hit) return;
      seen.add(key);
      results.push(item);
    };

    for (const shelf of this.booksByUser.values()) {
      for (const ub of shelf) {
        const b = ub.book;
        checkAndPush({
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

    for (const cached of this.catalogCache.values()) {
      checkAndPush(cached);
    }

    return results;
  }

  async findLocalBookByIsbn(isbn: string): Promise<BookSearchResult | null> {
    const digits = isbn.replace(/[^0-9Xx]/g, '').toUpperCase();
    if (digits.length < 10) return null;
    const found = await this.searchLocalBooks(digits);
    return found[0] ?? null;
  }

  async upsertCatalogBooks(books: BookSearchResult[]): Promise<BookSearchResult[]> {
    const saved: BookSearchResult[] = [];
    for (const b of books) {
      const key = b.isbn13 || buildMatchHash(b.title, b.author);
      const prev = this.catalogCache.get(key);
      const merged: BookSearchResult = prev
        ? {
            ...prev,
            coverUrl: prev.coverUrl || b.coverUrl,
            synopsis: prev.synopsis || b.synopsis,
            pages: prev.pages || b.pages,
          }
        : { ...b };
      this.catalogCache.set(key, merged);
      saved.push(merged);
    }
    return saved;
  }

  async getCatalogCount(): Promise<number> {
    const ids = new Set<string>();
    for (const shelf of this.booksByUser.values()) {
      for (const ub of shelf) ids.add(ub.book.isbn13 || buildMatchHash(ub.book.title, ub.book.author));
    }
    for (const key of this.catalogCache.keys()) ids.add(key);
    return ids.size;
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
      if (!existing.book.coverUrl && payload.coverUrl) {
        existing.book.coverUrl = payload.coverUrl;
      }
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
    ownerUserId?: string,
  ): Promise<UserBook | null> {
    for (const [userId, shelf] of this.booksByUser.entries()) {
      if (ownerUserId && userId !== ownerUserId) continue;
      const idx = shelf.findIndex((ub) => ub.id === userBookId);
      if (idx === -1) continue;

      // Garante exclusividade de posição no Top 4
      if (typeof payload.favoriteRank === 'number' && payload.favoriteRank >= 1 && payload.favoriteRank <= 4) {
        shelf.forEach((other) => {
          if (other.id !== userBookId && other.favoriteRank === payload.favoriteRank) {
            other.favoriteRank = undefined;
          }
        });
      }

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
        isFavorite:
          payload.favoriteRank && payload.favoriteRank >= 1
            ? true
            : payload.isFavorite ?? current.isFavorite,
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
        readCount: nextStatus === 'read' && current.readCount === 0 ? 1 : current.readCount,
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

  async deleteUserBook(userBookId: string, ownerUserId?: string): Promise<boolean> {
    for (const [userId, shelf] of this.booksByUser.entries()) {
      if (ownerUserId && userId !== ownerUserId) continue;
      const next = shelf.filter((ub) => ub.id !== userBookId);
      if (next.length !== shelf.length) {
        this.booksByUser.set(userId, next);
        return true;
      }
    }
    return false;
  }

  async addNote(
    userBookId: string,
    input: AddNoteInput,
    ownerUserId?: string,
  ): Promise<ReadingNote | null> {
    for (const [userId, shelf] of this.booksByUser.entries()) {
      if (ownerUserId && userId !== ownerUserId) continue;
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

  async deleteNote(noteId: string, ownerUserId?: string): Promise<boolean> {
    let removed = false;
    for (const [userId, shelf] of this.booksByUser.entries()) {
      if (ownerUserId && userId !== ownerUserId) continue;
      for (const ub of shelf) {
        const before = ub.notes.length;
        ub.notes = ub.notes.filter((n) => n.id !== noteId);
        if (ub.notes.length !== before) removed = true;
      }
    }
    return removed;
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
    const user = this.resolveUser(userId);
    const list = this.shelvesByUser.get(user.id) ?? [];
    const shelf: CustomShelf = {
      id: `sh-${Date.now()}`,
      name: input.name,
      slug: slugify(input.name),
      description: input.description,
      isPublic: input.isPublic ?? true,
      sortOrder: list.length,
      bookendTheme: input.bookendTheme ?? 'none',
      woodTheme: input.woodTheme,
      bookIds: input.bookIds ? [...new Set(input.bookIds)] : [],
    };
    list.push(shelf);
    this.shelvesByUser.set(user.id, list);
    return { ...shelf, bookIds: [...shelf.bookIds] };
  }

  async updateShelf(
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
  ): Promise<CustomShelf | null> {
    const user = this.resolveUser(userId);
    const list = this.shelvesByUser.get(user.id) ?? [];
    const shelf = list.find((s) => s.id === shelfId);
    if (!shelf) return null;

    if (input.name !== undefined && input.name.trim()) {
      shelf.name = input.name.trim();
      shelf.slug = slugify(shelf.name);
    }
    if (input.description !== undefined) {
      shelf.description = input.description ?? undefined;
    }
    if (input.isPublic !== undefined) {
      shelf.isPublic = input.isPublic;
    }
    if (input.bookendTheme !== undefined) {
      shelf.bookendTheme = input.bookendTheme;
    }
    if (input.woodTheme !== undefined) {
      shelf.woodTheme = input.woodTheme ?? undefined;
    }
    if (input.bookIds !== undefined) {
      shelf.bookIds = [...new Set(input.bookIds)];
    }
    return { ...shelf, bookIds: [...shelf.bookIds] };
  }

  async reorderShelves(userId: string | undefined, shelfIds: string[]): Promise<CustomShelf[]> {
    const user = this.resolveUser(userId);
    const list = this.shelvesByUser.get(user.id) ?? [];
    shelfIds.forEach((id, idx) => {
      const match = list.find((s) => s.id === id);
      if (match) match.sortOrder = idx;
    });
    list.sort((a, b) => a.sortOrder - b.sortOrder);
    list.forEach((s, idx) => {
      s.sortOrder = idx;
    });
    this.shelvesByUser.set(user.id, list);
    return list.map((s) => ({ ...s, bookIds: [...s.bookIds] }));
  }

  async deleteShelf(userId: string | undefined, shelfId: string): Promise<boolean> {
    const user = this.resolveUser(userId);
    const list = this.shelvesByUser.get(user.id) ?? [];
    const next = list.filter((s) => s.id !== shelfId);
    if (next.length === list.length) return false;
    this.shelvesByUser.set(user.id, next);
    return true;
  }

  async toggleBookInShelf(
    shelfId: string,
    userBookId: string,
    ownerUserId?: string,
  ): Promise<CustomShelf | null> {
    for (const [userId, list] of this.shelvesByUser.entries()) {
      if (ownerUserId && userId !== ownerUserId) continue;
      const shelf = list.find((s) => s.id === shelfId);
      if (!shelf) continue;
      if (ownerUserId) {
        const userShelfBooks = this.booksByUser.get(ownerUserId) ?? [];
        if (!userShelfBooks.some((ub) => ub.id === userBookId)) return null;
      }
      if (shelf.bookIds.includes(userBookId)) {
        shelf.bookIds = shelf.bookIds.filter((id) => id !== userBookId);
      } else {
        shelf.bookIds.push(userBookId);
      }
      return { ...shelf, bookIds: [...shelf.bookIds] };
    }
    return null;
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

    const existing = this.buddyReads.find((br) => br.book.id === bookId);
    if (existing) return existing;

    for (const uid of memberUserIds) {
      await this.addBook(uid, {
        title: foundBook.title,
        author: foundBook.author,
        isbn13: foundBook.isbn13,
        pages: foundBook.pages,
        publisher: foundBook.publisher,
        coverUrl: foundBook.coverUrl,
        spineColor: foundBook.spineColor,
        status: 'reading',
      });
    }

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

  async logReadingSession(
    userId: string | undefined,
    input: LogSessionInput,
  ): Promise<{ id: string; userBook: UserBook | null }> {
    const user = this.resolveUser(userId);
    const id = `sess-${Date.now()}`;
    this.sessions.push({
      id,
      userId: user.id,
      userBookId: input.userBookId,
      durationMinutes: input.durationMinutes,
      readAt: new Date().toISOString(),
    });
    const updated = await this.updateUserBook(input.userBookId, {
      currentPage: input.endPage,
      status: 'reading',
    });
    return { id, userBook: updated };
  }

  async getReadingStats(userId: string | undefined, year: number): Promise<ReadingStatsResponse> {
    const user = this.resolveUser(userId);
    const shelf = this.booksByUser.get(user.id) ?? [];
    const readInYear = shelf.filter(
      (b) => b.status === 'read' && (b.finishedAt ?? '').startsWith(String(year)),
    );
    const totalPages = readInYear.reduce((s, b) => s + b.book.pages, 0);
    const rated = readInYear.filter((b) => typeof b.rating === 'number' && b.rating > 0);
    const averageRating =
      rated.length > 0
        ? Math.round((rated.reduce((s, b) => s + (b.rating ?? 0), 0) / rated.length) * 10) / 10
        : null;

    const genreCount = new Map<string, number>();
    readInYear.forEach((b) => {
      b.book.genres.forEach((g) => genreCount.set(g, (genreCount.get(g) ?? 0) + 1));
    });
    const topGenres = Array.from(genreCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({ name, count }));

    const longest = readInYear.slice().sort((a, b) => b.book.pages - a.book.pages)[0];
    const userSessions = this.sessions.filter(
      (s) => s.userId === user.id && s.readAt.startsWith(String(year)),
    );
    const totalMinutes = userSessions.reduce((s, item) => s + item.durationMinutes, 0);

    const monthlyCalendar = MONTH_LABELS.map((label, idx) => {
      const month = idx + 1;
      const prefix = `${year}-${String(month).padStart(2, '0')}`;
      return {
        month,
        label,
        books: readInYear
          .filter((b) => (b.finishedAt ?? '').startsWith(prefix))
          .map((b) => ({
            id: b.id,
            title: b.book.title,
            author: b.book.author,
            coverUrl: b.book.coverUrl,
            spineColor: b.book.spineColor,
            rating: b.rating,
            finishedAt: b.finishedAt,
          })),
      };
    });

    return {
      year,
      totalBooks: readInYear.length,
      totalPages,
      totalMinutes,
      sessionsCount: userSessions.length,
      averageRating,
      topGenres,
      longestBook: longest
        ? { title: longest.book.title, pages: longest.book.pages }
        : undefined,
      monthlyCalendar,
    };
  }

  async importCsvRows(
    userId: string | undefined,
    source: ImportSource,
    _fileName: string | undefined,
    rows: ImportPreviewRow[],
    enrichedCount = 0,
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
      enrichedCount,
    };
  }

  async getHardcoverConnection(
    userId: string | undefined,
  ): Promise<{ status: HardcoverStatus; encryptedToken?: string }> {
    const user = this.resolveUser(userId);
    const conn = this.hardcoverByUser.get(user.id);
    if (!conn) return { status: { connected: false } };
    return {
      status: { connected: true, lastSyncedAt: conn.lastSyncedAt },
      encryptedToken: conn.encryptedToken,
    };
  }

  async saveHardcoverConnection(
    userId: string | undefined,
    encryptedToken: string,
  ): Promise<HardcoverStatus> {
    const user = this.resolveUser(userId);
    this.hardcoverByUser.set(user.id, { encryptedToken });
    return { connected: true };
  }

  async markHardcoverSynced(userId: string | undefined): Promise<void> {
    const user = this.resolveUser(userId);
    const existing = this.hardcoverByUser.get(user.id);
    if (existing) {
      existing.lastSyncedAt = new Date().toISOString();
    }
  }

  private toActor(user: UserProfile): FeedActor {
    return {
      id: user.id,
      name: user.name,
      handle: user.handle,
      initials: user.initials,
      accentColor: user.accentColor,
    };
  }

  async getBookDetails(
    bookIdOrIsbn: string,
    viewerUserId?: string,
  ): Promise<BookDetailsResponse | null> {
    const viewer = this.resolveUser(viewerUserId);
    let foundBook: Book | null = null;

    for (const shelf of this.booksByUser.values()) {
      const hit = shelf.find(
        (ub) => ub.bookId === bookIdOrIsbn || ub.book.isbn13 === bookIdOrIsbn,
      );
      if (hit) {
        foundBook = hit.book;
        break;
      }
    }
    if (!foundBook) return null;

    const myUb = (this.booksByUser.get(viewer.id) ?? []).find(
      (ub) => ub.bookId === foundBook!.id,
    );

    const allMatches: Array<{ user: UserProfile; ub: UserBook }> = [];
    for (const user of this.users) {
      const ub = (this.booksByUser.get(user.id) ?? []).find(
        (x) => x.bookId === foundBook!.id,
      );
      if (ub) allMatches.push({ user, ub });
    }

    const ratings = allMatches
      .map((m) => m.ub.rating)
      .filter((r): r is number => typeof r === 'number' && r > 0);
    const averageRating =
      ratings.length > 0
        ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
        : null;

    const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: ratings.filter((r) => Math.round(r) === stars).length,
    }));

    return {
      book: foundBook,
      averageRating,
      ratingsCount: ratings.length,
      readersCount: allMatches.length,
      readingNowCount: allMatches.filter((m) => m.ub.status === 'reading').length,
      ratingDistribution,
      reviews: allMatches
        .filter((m) => Boolean(m.ub.review))
        .map((m) => ({
          userBookId: m.ub.id,
          author: this.toActor(m.user),
          rating: m.ub.rating,
          review: m.ub.review!,
          hasSpoiler: Boolean(m.ub.reviewHasSpoiler),
          finishedAt: m.ub.finishedAt,
          updatedAt: m.ub.finishedAt ?? new Date().toISOString().slice(0, 10),
          likesCount: 0,
          likedByMe: false,
          comments: [],
        })),
      myUserBook: myUb ?? null,
      mySessions: [],
    };
  }

  async ensureCatalogBook(book: BookSearchResult): Promise<Book> {
    await this.upsertCatalogBooks([book]);
    return {
      id: book.id,
      title: book.title,
      author: book.author,
      pages: book.pages,
      year: book.year,
      publisher: book.publisher,
      isbn13: book.isbn13,
      isbn10: book.isbn10,
      coverUrl: book.coverUrl,
      externalSource: book.source,
      externalId: book.externalId,
      genres: book.genres,
      synopsis: book.synopsis,
      spineColor: book.spineColor,
      spineAccent: book.spineAccent,
      spineTextColor: book.spineTextColor,
      coverSecondary: book.coverSecondary,
      coverMotif: book.coverMotif,
    };
  }

  async getTrendingBooks(): Promise<TrendingBookItem[]> {
    const first = this.booksByUser.get(this.users[0].id) ?? [];
    return first.slice(0, 10).map((ub) => ({
      id: ub.book.id,
      title: ub.book.title,
      author: ub.book.author,
      isbn13: ub.book.isbn13,
      pages: ub.book.pages,
      year: ub.book.year,
      publisher: ub.book.publisher,
      synopsis: ub.book.synopsis,
      coverUrl: ub.book.coverUrl,
      genres: ub.book.genres,
      source: 'local',
      spineColor: ub.book.spineColor,
      spineAccent: ub.book.spineAccent,
      spineTextColor: ub.book.spineTextColor,
      coverSecondary: ub.book.coverSecondary,
      coverMotif: ub.book.coverMotif,
      averageRating: ub.rating,
      readersCount: 1,
      reviewsCount: ub.review ? 1 : 0,
    }));
  }

  async getFeed(_viewerUserId: string | undefined, filter: FeedFilter): Promise<FeedItem[]> {
    const items: FeedItem[] = [];
    for (const user of this.users) {
      const shelf = this.booksByUser.get(user.id) ?? [];
      for (const ub of shelf) {
        if (ub.review && (filter === 'all' || filter === 'reviews')) {
          items.push({
            id: `REVIEW:${ub.id}`,
            targetType: 'REVIEW',
            targetId: ub.id,
            kind: 'review',
            createdAt: ub.finishedAt ?? new Date().toISOString(),
            actor: this.toActor(user),
            book: ub.book,
            rating: ub.rating,
            text: ub.review,
            hasSpoiler: Boolean(ub.reviewHasSpoiler),
            likesCount: 0,
            likedByMe: false,
            comments: [],
          });
        }
      }
    }
    return items.slice(0, 30);
  }

  async toggleFeedLike(
    _userId: string | undefined,
    _targetType: FeedTargetType,
    _targetId: string,
  ): Promise<{ liked: boolean; likesCount: number }> {
    return { liked: true, likesCount: 1 };
  }

  async addFeedComment(
    userId: string | undefined,
    _targetType: FeedTargetType,
    _targetId: string,
    content: string,
    hasSpoiler: boolean,
  ): Promise<FeedCommentItem> {
    const user = this.resolveUser(userId);
    return {
      id: `cmt-${Date.now()}`,
      author: this.toActor(user),
      content,
      hasSpoiler,
      createdAt: new Date().toISOString(),
    };
  }

  async listBooksMissingCover(): Promise<Book[]> {
    return [];
  }

  async updateBookCover(): Promise<void> {
    // noop em memória
  }

  async toggleFollow(): Promise<{ following: boolean; followersCount: number }> {
    return { following: true, followersCount: 1 };
  }

  async listPolls(): Promise<FeedPollItem[]> {
    return [];
  }

  async createPoll(
    userId: string,
    question: string,
    options: { label: string; bookId?: string }[],
  ): Promise<FeedPollItem> {
    const user = this.resolveUser(userId);
    return {
      id: `poll-${Date.now()}`,
      question,
      author: this.toActor(user),
      createdAt: new Date().toISOString(),
      totalVotes: 0,
      options: options.map((o, i) => ({
        id: `opt-${i}`,
        label: o.label,
        bookId: o.bookId,
        votesCount: 0,
        votedByMe: false,
      })),
    };
  }

  async votePoll(): Promise<FeedPollItem | null> {
    return null;
  }

  async deletePoll(): Promise<boolean> {
    return true;
  }

  async listFocusRooms(): Promise<FocusRoomSummary[]> {
    return [
      { roomName: 'Corujão Literário', description: 'Para quem lê madrugada adentro', targetMinutes: 25, participants: [] },
      { roomName: 'Sprint 25 min', description: 'Foco rápido sem celular', targetMinutes: 25, participants: [] },
      { roomName: 'Clube de Fantasia', description: 'Dragões, magia e mundos densos', targetMinutes: 45, participants: [] },
    ];
  }

  async joinFocusRoom(): Promise<FocusRoomSummary[]> {
    return this.listFocusRooms();
  }

  async leaveFocusRoom(): Promise<void> {
    // noop em memória
  }
}

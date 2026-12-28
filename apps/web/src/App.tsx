import React, { useCallback, useEffect, useState } from 'react';
import { Maximize2, Minimize2, Moon, Smartphone, Sun } from './components/icons';
import { INITIAL_BUDDY_READ, INITIAL_USER_BOOKS, USER_PROFILE } from '@mariposa/shared';
import type {
  AddBookPayload,
  ApiHealth,
  BuddyRead,
  CustomShelf,
  LibraryResponse,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';
import {
  addBookToLibrary,
  addReadingNote,
  createBuddyRead,
  createShelf,
  deleteShelf,
  deleteUserBook,
  getHealth,
  getLibrary,
  getMe,
  getStoredToken,
  listUsers,
  logReadingSession,
  reorderShelves,
  toggleBookInShelf,
  updateShelf,
  updateUserBook,
  updateUserProfile,
} from './lib/api';
import { BottomNav } from './components/BottomNav';
import type { AppTab } from './components/BottomNav';
import { HomeTab } from './components/HomeTab';
import { FeedTab } from './components/FeedTab';
import { ExploreTab } from './components/ExploreTab';
import { ProfileShelfTab } from './components/ProfileShelfTab';
import { MoreTab } from './components/MoreTab';
import { BookProfileSheet } from './components/BookProfileSheet';
import { ShareCardStudio } from './components/ShareCardStudio';
import { ReadingTimerSheet } from './components/ReadingTimerSheet';
import { StatsRetrospectiveSheet } from './components/StatsRetrospectiveSheet';
import { AuthSheet } from './components/AuthSheet';
import { EditProfileSheet } from './components/EditProfileSheet';
import { ShelfEditorSheet } from './components/ShelfEditorSheet';

const FALLBACK_USER: UserProfile = {
  id: 'u-caio',
  name: USER_PROFILE.name,
  handle: USER_PROFILE.handle,
  bio: USER_PROFILE.bio,
  initials: 'C',
  accentColor: '#F2A93B',
  yearlyGoal: USER_PROFILE.yearlyGoal,
  shelfTheme: 'walnut',
  streakDays: USER_PROFILE.streakDays,
};

function readInitialQueryParams() {
  if (typeof window === 'undefined') {
    return {
      tab: 'home' as AppTab,
      moreSection: 'import' as 'import' | 'brand',
      theme: 'dark' as 'dark' | 'light',
      studio: false,
      bare: false,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab');
  let tab: AppTab = 'home';
  let moreSection: 'import' | 'brand' = 'import';
  if (rawTab === 'feed') tab = 'feed';
  else if (rawTab === 'explore' || rawTab === 'search') tab = 'explore';
  else if (rawTab === 'shelf') tab = 'shelf';
  else if (rawTab === 'brand') {
    tab = 'more';
    moreSection = 'brand';
  } else if (rawTab === 'import' || rawTab === 'more') {
    tab = 'more';
    moreSection = 'import';
  }

  return {
    tab,
    moreSection,
    theme: params.get('theme') === 'light' ? ('light' as const) : ('dark' as const),
    studio: params.get('studio') === '1',
    bare: params.get('bare') === '1',
  };
}

export const App: React.FC = () => {
  const initialParams = readInitialQueryParams();
  const [theme, setTheme] = useState<'dark' | 'light'>(initialParams.theme);
  const [framed, setFramed] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>(initialParams.tab);

  const [health, setHealth] = useState<ApiHealth | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([FALLBACK_USER]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(FALLBACK_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [books, setBooks] = useState<UserBook[]>(INITIAL_USER_BOOKS);
  const [shelves, setShelves] = useState<CustomShelf[]>([]);
  const [buddyReads, setBuddyReads] = useState<BuddyRead[]>([INITIAL_BUDDY_READ]);

  // Unified full book profile modal (by bookId / isbn)
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [timerBook, setTimerBook] = useState<UserBook | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [shelfEditorOpen, setShelfEditorOpen] = useState(false);
  const [editingShelf, setEditingShelf] = useState<CustomShelf | null>(null);
  const [cardStudioBookId, setCardStudioBookId] = useState<string | undefined>(
    initialParams.studio ? INITIAL_USER_BOOKS[0]?.id : undefined,
  );
  const [cardStudioOpen, setCardStudioOpen] = useState(initialParams.studio);
  const [toast, setToast] = useState<string | null>(null);
  const isBare = initialParams.bare;

  const applyLibrary = useCallback((lib: LibraryResponse) => {
    setCurrentUser(lib.user);
    setBooks(lib.books);
    setShelves(lib.shelves ?? []);
    setBuddyReads(lib.buddyReads ?? []);
  }, []);

  const refreshLibrary = useCallback(
    async (userId?: string) => {
      try {
        const lib = await getLibrary(userId);
        applyLibrary(lib);
      } catch {
        // Fallback offline
      }
    },
    [applyLibrary],
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [h, uList] = await Promise.all([getHealth(), listUsers()]);
        if (!active) return;
        setHealth(h);
        if (uList.length > 0) setUsers(uList);

        let initialUserId: string | undefined;
        if (getStoredToken()) {
          try {
            const me = await getMe();
            if (!active) return;
            initialUserId = me.id;
            setIsAuthenticated(true);
          } catch {
            // token antigo/inválido
          }
        }
        const lib = await getLibrary(initialUserId);
        if (!active) return;
        applyLibrary(lib);
      } catch {
        // Continua com dados locais
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [applyLibrary]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0F0D14' : '#FAF6EE');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-shelf', currentUser.shelfTheme || 'walnut');
  }, [currentUser.shelfTheme]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const handleSwitchUser = async (userId: string) => {
    await refreshLibrary(userId);
    const target = users.find((u) => u.id === userId);
    if (target) setToast(`Perfil ativo: ${target.name} (${target.handle})`);
  };

  const handleAddBook = async (payload: AddBookPayload) => {
    const created = await addBookToLibrary({ ...payload, userId: currentUser.id });
    setToast(`“${created.book.title}” adicionado à estante!`);
    await refreshLibrary(currentUser.id);
  };

  const handlePatchBook = async (userBookId: string, patch: UpdateUserBookPayload) => {
    try {
      await updateUserBook(userBookId, patch);
      await refreshLibrary(currentUser.id);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar alteração.');
    }
  };

  const handleDeleteBook = async (userBookId: string) => {
    try {
      await deleteUserBook(userBookId);
      setBooks((prev) => prev.filter((b) => b.id !== userBookId));
      setToast('Livro removido da estante.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao remover livro.');
    }
  };

  const handleAddNote = async (
    userBookId: string,
    payload: { content: string; page?: number; isQuote?: boolean; spoilerPage?: number },
  ) => {
    try {
      await addReadingNote(userBookId, payload);
      await refreshLibrary(currentUser.id);
      setToast(
        payload.spoilerPage
          ? `Nota selada até pág. ${payload.spoilerPage}!`
          : 'Guardado no seu diário!',
      );
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar nota.');
    }
  };

  const handleQuickProgress = async (userBookId: string, deltaPages: number) => {
    const item = books.find((b) => b.id === userBookId);
    if (!item) return;
    const nextPage = Math.min(item.book.pages, item.currentPage + deltaPages);
    const finished = nextPage >= item.book.pages;
    await handlePatchBook(userBookId, {
      currentPage: nextPage,
      status: finished ? 'read' : 'reading',
      finishedAt: finished ? new Date().toISOString().slice(0, 10) : undefined,
    });
    setToast(
      finished
        ? `Você terminou “${item.book.title}”!`
        : `+${deltaPages} pág. em “${item.book.title}”`,
    );
  };

  const handleSaveShelf = async (payload: {
    id?: string;
    name: string;
    description?: string;
    isPublic: boolean;
    bookIds: string[];
  }) => {
    try {
      if (payload.id) {
        await updateShelf(payload.id, {
          userId: currentUser.id,
          name: payload.name,
          description: payload.description ?? null,
          isPublic: payload.isPublic,
          bookIds: payload.bookIds,
        });
        setToast(`Prateleira “${payload.name}” atualizada!`);
      } else {
        await createShelf({
          userId: currentUser.id,
          name: payload.name,
          description: payload.description,
          isPublic: payload.isPublic,
          bookIds: payload.bookIds,
        });
        setToast(`Prateleira “${payload.name}” criada!`);
      }
      await refreshLibrary(currentUser.id);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar prateleira.');
    }
  };

  const handleReorderShelves = async (shelfIds: string[]) => {
    try {
      const updated = await reorderShelves(currentUser.id, shelfIds);
      setShelves(updated);
      setToast('Ordem das prateleiras salva!');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao reordenar prateleiras.');
    }
  };

  const handleDeleteShelf = async (shelfId: string) => {
    try {
      await deleteShelf(shelfId, currentUser.id);
      await refreshLibrary(currentUser.id);
      setToast('Prateleira removida.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao remover prateleira.');
    }
  };

  const handleToggleShelf = async (shelfId: string, userBookId: string) => {
    try {
      await toggleBookInShelf(shelfId, userBookId);
      await refreshLibrary(currentUser.id);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao atualizar prateleira.');
    }
  };

  const handleStartBuddyRead = async (bookId: string) => {
    if (users.length < 2) {
      setToast('Crie uma segunda conta (parceiro) para ler a dois!');
      return;
    }
    try {
      await createBuddyRead(
        bookId,
        users.slice(0, 2).map((u) => u.id),
      );
      await refreshLibrary(currentUser.id);
      setActiveBookId(null);
      setActiveTab('home');
      setToast('Leitura a Dois ativada! Progresso sincronizado.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao iniciar Leitura a Dois.');
    }
  };

  const handleSaveSession = async (payload: {
    userBookId: string;
    startPage: number;
    endPage: number;
    durationMinutes: number;
    note?: string;
  }) => {
    try {
      await logReadingSession({ ...payload, userId: currentUser.id });
      await refreshLibrary(currentUser.id);
      setToast(`Sessão de ${payload.durationMinutes} min salva no diário!`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar sessão.');
    }
  };

  const handleSaveProfile = async (
    patch: Partial<Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme'>>,
  ) => {
    try {
      const updated = await updateUserProfile(currentUser.id, patch);
      setCurrentUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setToast('Perfil e estante atualizados!');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    }
  };

  const openCardStudio = (userBookId?: string) => {
    setActiveBookId(null);
    setCardStudioBookId(userBookId ?? books[0]?.id);
    setCardStudioOpen(true);
  };

  return (
    <div className={`desktop-stage ${isBare ? 'bare' : ''}`}>
      {!isBare && (
        <div className={`stage-toolbar ${framed ? '' : 'expanded'}`}>
          <div className="stage-toolbar-group">
            <Smartphone size={14} color="var(--accent-amber)" />
            <span>
              <strong>Mariposa</strong> — {health?.storage === 'mysql' ? 'MySQL 8.0' : 'Full-Stack API'}
            </span>
          </div>
          <div className="stage-toolbar-group">
            <button type="button" className="stage-pill-btn" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
              {theme === 'dark' ? 'Papel' : 'Meia-Noite'}
            </button>
            <button
              type="button"
              className="stage-pill-btn"
              onClick={() => setFramed((v) => !v)}
            >
              {framed ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
              {framed ? 'Expandir' : 'Celular'}
            </button>
          </div>
        </div>
      )}

      <div className={`app-frame ${isBare ? 'bare' : framed ? 'framed' : 'expanded'}`}>
        {toast && <div className="toast-banner">{toast}</div>}

        <main className="app-scroll">
          {activeTab === 'home' && (
            <HomeTab
              theme={theme}
              onToggleTheme={toggleTheme}
              user={currentUser}
              users={users}
              onSwitchUser={handleSwitchUser}
              health={health}
              books={books}
              buddyReads={buddyReads}
              onSelectBook={(item) => setActiveBookId(item.bookId)}
              onQuickProgress={handleQuickProgress}
              onOpenTimer={(item) => setTimerBook(item)}
              onOpenStats={() => setStatsOpen(true)}
              onOpenAuth={() => setAuthOpen(true)}
              onOpenSearch={() => setActiveTab('explore')}
              onGoToShelf={() => setActiveTab('shelf')}
            />
          )}

          {activeTab === 'feed' && (
            <FeedTab
              user={currentUser}
              onOpenBook={(bookId) => setActiveBookId(bookId)}
              onToast={(msg) => setToast(msg)}
            />
          )}

          {activeTab === 'explore' && (
            <ExploreTab
              onOpenBook={(bookId) => setActiveBookId(bookId)}
              onQuickAdd={handleAddBook}
              onToast={(msg) => setToast(msg)}
            />
          )}

          {activeTab === 'shelf' && (
            <ProfileShelfTab
              user={currentUser}
              books={books}
              shelves={shelves}
              onSelectBook={(item) => setActiveBookId(item.bookId)}
              onOpenCardStudio={openCardStudio}
              onOpenSearch={() => setActiveTab('explore')}
              onOpenEditProfile={() => setEditProfileOpen(true)}
              onOpenStats={() => setStatsOpen(true)}
              onOpenNewShelf={() => {
                setEditingShelf(null);
                setShelfEditorOpen(true);
              }}
              onEditShelf={(shelf) => {
                setEditingShelf(shelf);
                setShelfEditorOpen(true);
              }}
              onReorderShelves={handleReorderShelves}
            />
          )}

          {activeTab === 'more' && (
            <MoreTab
              initialSection={initialParams.moreSection}
              theme={theme}
              onToggleTheme={toggleTheme}
              userId={currentUser.id}
              onLibraryReplaced={(lib) => {
                applyLibrary(lib);
                setActiveTab('shelf');
              }}
              onToast={(msg) => setToast(msg)}
            />
          )}
        </main>

        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

        {activeBookId && (
          <BookProfileSheet
            bookId={activeBookId}
            currentUser={currentUser}
            shelves={shelves}
            onClose={() => setActiveBookId(null)}
            onAddBook={handleAddBook}
            onPatch={handlePatchBook}
            onAddNote={handleAddNote}
            onToggleShelf={handleToggleShelf}
            onStartBuddyRead={handleStartBuddyRead}
            onOpenTimer={(item) => {
              setActiveBookId(null);
              setTimerBook(item);
            }}
            onDelete={handleDeleteBook}
            onCreateCard={(item) => openCardStudio(item.id)}
            onToast={(msg) => setToast(msg)}
          />
        )}

        {timerBook && (
          <ReadingTimerSheet
            item={timerBook}
            onClose={() => setTimerBook(null)}
            onSaveSession={handleSaveSession}
          />
        )}

        {statsOpen && (
          <StatsRetrospectiveSheet
            user={currentUser}
            onClose={() => setStatsOpen(false)}
            onToast={(msg) => setToast(msg)}
          />
        )}

        {authOpen && (
          <AuthSheet
            currentUser={currentUser}
            users={users}
            isAuthenticated={isAuthenticated}
            onAuthenticated={async (user) => {
              setIsAuthenticated(true);
              const uList = await listUsers();
              setUsers(uList);
              await refreshLibrary(user.id);
            }}
            onSwitchUser={handleSwitchUser}
            onLogout={() => {
              setIsAuthenticated(false);
              setToast('Sessão encerrada.');
            }}
            onClose={() => setAuthOpen(false)}
            onToast={(msg) => setToast(msg)}
          />
        )}

        {editProfileOpen && (
          <EditProfileSheet
            user={currentUser}
            onSave={handleSaveProfile}
            onClose={() => setEditProfileOpen(false)}
          />
        )}

        {shelfEditorOpen && (
          <ShelfEditorSheet
            shelf={editingShelf}
            books={books}
            onSave={handleSaveShelf}
            onDelete={handleDeleteShelf}
            onClose={() => {
              setShelfEditorOpen(false);
              setEditingShelf(null);
            }}
          />
        )}

        {cardStudioOpen && (
          <ShareCardStudio
            books={books}
            handle={currentUser.handle}
            initialBookId={cardStudioBookId}
            onClose={() => setCardStudioOpen(false)}
            onToast={(msg) => setToast(msg)}
          />
        )}
      </div>
    </div>
  );
};

export default App;

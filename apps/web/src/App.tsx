import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HeartHandshake, X } from './components/icons';
import type {
  AddBookPayload,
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
  getLibrary,
  getMe,
  getStoredToken,
  listUsers,
  logReadingSession,
  removeUserAvatar,
  reorderShelves,
  setStoredToken,
  toggleBookInShelf,
  updateShelf,
  updateUserBook,
  updateUserProfile,
  uploadUserAvatar,
} from './lib/api';
import { BottomNav } from './components/BottomNav';
import type { AppTab } from './components/BottomNav';
import { HomeTab } from './components/HomeTab';
import { FeedTab } from './components/FeedTab';
import { ExploreTab } from './components/ExploreTab';
import { ProfileShelfTab } from './components/ProfileShelfTab';
import { MoreTab } from './components/MoreTab';
import { BrandSystemTab } from './components/BrandSystemTab';
import { BrandMark } from './components/BrandLogo';
import { WelcomeAuthScreen } from './components/WelcomeAuthScreen';
import { BookProfileSheet } from './components/BookProfileSheet';
import { ShareCardStudio } from './components/ShareCardStudio';
import { ReadingTimerSheet } from './components/ReadingTimerSheet';
import { StatsRetrospectiveSheet } from './components/StatsRetrospectiveSheet';
import { EditProfileSheet } from './components/EditProfileSheet';
import { ShelfEditorSheet } from './components/ShelfEditorSheet';
import { SkoobMigrationWizard } from './components/SkoobMigrationWizard';
import { UserAvatar } from './components/UserAvatar';
import { useScrollLock } from './lib/scrollLock';

function readInitialQueryParams() {
  if (typeof window === 'undefined') {
    return {
      tab: 'home' as AppTab,
      moreSection: 'account' as 'account' | 'import',
      theme: null as 'dark' | 'light' | null,
      devBrand: false,
      bare: false,
    };
  }
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab');
  let tab: AppTab = 'home';
  let moreSection: 'account' | 'import' = 'account';
  if (rawTab === 'feed') tab = 'feed';
  else if (rawTab === 'explore' || rawTab === 'search') tab = 'explore';
  else if (rawTab === 'shelf') tab = 'shelf';
  else if (rawTab === 'import') {
    tab = 'more';
    moreSection = 'import';
  } else if (rawTab === 'more' || rawTab === 'account') {
    tab = 'more';
    moreSection = 'account';
  }

  const rawTheme = params.get('theme');
  return {
    tab,
    moreSection,
    theme: rawTheme === 'light' ? ('light' as const) : rawTheme === 'dark' ? ('dark' as const) : null,
    devBrand: params.get('dev') === 'brand',
    bare: params.get('bare') === '1',
  };
}

function readInitialTheme(queryTheme: 'dark' | 'light' | null): 'dark' | 'light' {
  if (queryTheme) return queryTheme;
  try {
    const saved = window.localStorage.getItem('mariposa_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignora
  }
  return 'dark';
}

export const App: React.FC = () => {
  const initialParams = readInitialQueryParams();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => readInitialTheme(initialParams.theme));
  const [activeTab, setActiveTab] = useState<AppTab>(initialParams.tab);
  const [moreSection, setMoreSection] = useState<'account' | 'import'>(initialParams.moreSection);

  const [authStatus, setAuthStatus] = useState<'checking' | 'guest' | 'authenticated'>('checking');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [books, setBooks] = useState<UserBook[]>([]);
  const [shelves, setShelves] = useState<CustomShelf[]>([]);
  const [buddyReads, setBuddyReads] = useState<BuddyRead[]>([]);

  // Unified full book profile modal (by bookId / isbn)
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [timerBook, setTimerBook] = useState<UserBook | null>(null);
  const [timerRoom, setTimerRoom] = useState<string | undefined>(undefined);
  const [statsOpen, setStatsOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [shelfEditorOpen, setShelfEditorOpen] = useState(false);
  const [editingShelf, setEditingShelf] = useState<CustomShelf | null>(null);
  const [skoobWizardOpen, setSkoobWizardOpen] = useState(false);
  const [exploreInitialQuery, setExploreInitialQuery] = useState<string | undefined>(undefined);
  const [buddyInviteBookId, setBuddyInviteBookId] = useState<string | null>(null);
  const [cardStudioBookId, setCardStudioBookId] = useState<string | undefined>(undefined);
  const [cardStudioOpen, setCardStudioOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  // Evita que a BottomNav suba/quebre sobre o teclado virtual no iOS Safari
  // e reseta qualquer deslocamento externo ao fechar o teclado.
  useEffect(() => {
    const isTextControl = (el: Element | null): boolean => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (tag === 'INPUT') {
        const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
        return !['checkbox', 'radio', 'range', 'button', 'submit', 'color', 'file'].includes(type);
      }
      return (el as HTMLElement).isContentEditable;
    };

    const vv = window.visualViewport;
    let blurTimer: number | undefined;

    const syncKeyboardState = () => {
      const focused = isTextControl(document.activeElement);
      const shrunk = vv ? vv.height < window.innerHeight - 130 : false;
      if (focused && shrunk) {
        document.documentElement.dataset.keyboard = 'open';
      } else if (!focused) {
        delete document.documentElement.dataset.keyboard;
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      if (blurTimer) window.clearTimeout(blurTimer);
      if (isTextControl(e.target as Element | null)) {
        window.setTimeout(syncKeyboardState, 120);
      }
    };

    const onFocusOut = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (!isTextControl(document.activeElement)) {
          delete document.documentElement.dataset.keyboard;
          if (window.scrollY !== 0 || window.scrollX !== 0) {
            window.scrollTo(0, 0);
          }
        }
      }, 80);
    };

    vv?.addEventListener('resize', syncKeyboardState);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);

    return () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      vv?.removeEventListener('resize', syncKeyboardState);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      delete document.documentElement.dataset.keyboard;
    };
  }, []);

  const applyLibrary = useCallback(
    (lib: LibraryResponse) => {
      setCurrentUser(lib.user);
      setBooks(lib.books);
      setShelves(lib.shelves ?? []);
      setBuddyReads(lib.buddyReads ?? []);
      if (!initialParams.theme && (lib.user.theme === 'dark' || lib.user.theme === 'light')) {
        setTheme(lib.user.theme);
      }
    },
    [initialParams.theme],
  );

  const refreshLibrary = useCallback(async () => {
    try {
      const lib = await getLibrary();
      applyLibrary(lib);
    } catch {
      // ignora em caso de erro temporário de rede
    }
  }, [applyLibrary]);

  const loadAuthenticatedSession = useCallback(async () => {
    const [uList, lib] = await Promise.all([listUsers(), getLibrary()]);
    setUsers(uList);
    applyLibrary(lib);
    setAuthStatus('authenticated');
  }, [applyLibrary]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      if (!getStoredToken()) {
        if (active) setAuthStatus('guest');
        return;
      }
      try {
        await getMe();
        if (!active) return;
        await loadAuthenticatedSession();
      } catch {
        setStoredToken(null);
        if (active) setAuthStatus('guest');
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, [loadAuthenticatedSession]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('mariposa_theme', theme);
    } catch {
      // ignora
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0F0D14' : '#FAF6EE');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-shelf', currentUser?.shelfTheme || 'walnut');
  }, [currentUser?.shelfTheme]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const toggleTheme = () => {
    const next: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (authStatus === 'authenticated' && currentUser) {
      setCurrentUser((prev) => (prev ? { ...prev, theme: next } : prev));
      updateUserProfile(currentUser.id, { theme: next })
        .then((updated) => {
          setCurrentUser(updated);
          setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        })
        .catch(() => {
          // Já salvo localmente no navegador; tenta sincronizar na próxima alteração
        });
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setCurrentUser(null);
    setBooks([]);
    setShelves([]);
    setBuddyReads([]);
    setUsers([]);
    setActiveBookId(null);
    setCardStudioOpen(false);
    setActiveTab('home');
    setAuthStatus('guest');
  };

  const handleAuthenticated = async (user: UserProfile) => {
    setCurrentUser(user);
    await loadAuthenticatedSession();
    setToast(`Bem-vindo ao Mariposa, ${user.name}!`);
  };

  const handleAddBook = async (payload: AddBookPayload) => {
    const created = await addBookToLibrary(payload);
    setToast(`“${created.book.title}” adicionado à estante!`);
    await refreshLibrary();
  };

  const handlePatchBook = async (userBookId: string, patch: UpdateUserBookPayload) => {
    try {
      await updateUserBook(userBookId, patch);
      await refreshLibrary();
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
      await refreshLibrary();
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
    bookendTheme?: string;
    woodTheme?: 'walnut' | 'oak' | 'espresso' | null;
    bookIds: string[];
  }) => {
    try {
      if (payload.id) {
        await updateShelf(payload.id, {
          name: payload.name,
          description: payload.description ?? null,
          isPublic: payload.isPublic,
          bookendTheme: payload.bookendTheme,
          woodTheme: payload.woodTheme,
          bookIds: payload.bookIds,
        });
        setToast(`Prateleira “${payload.name}” atualizada!`);
      } else {
        await createShelf({
          name: payload.name,
          description: payload.description,
          isPublic: payload.isPublic,
          bookendTheme: payload.bookendTheme,
          woodTheme: payload.woodTheme ?? undefined,
          bookIds: payload.bookIds,
        });
        setToast(`Prateleira “${payload.name}” criada!`);
      }
      await refreshLibrary();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar prateleira.');
    }
  };

  const handleUpdateShelfStyle = async (
    shelfId: string,
    patch: { bookendTheme?: string; woodTheme?: 'walnut' | 'oak' | 'espresso' | null },
  ) => {
    setShelves((prev) =>
      prev.map((s) =>
        s.id === shelfId
          ? {
              ...s,
              ...(patch.bookendTheme !== undefined ? { bookendTheme: patch.bookendTheme } : {}),
              ...(patch.woodTheme !== undefined ? { woodTheme: patch.woodTheme ?? undefined } : {}),
            }
          : s,
      ),
    );
    try {
      await updateShelf(shelfId, patch);
      setToast('Estilo da prateleira salvo!');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao atualizar estilo.');
      await refreshLibrary();
    }
  };

  const handleUpdatePredefinedBookend = async (shelfKey: string, bookendTheme: string) => {
    if (!currentUser) return;
    const nextMap = { ...(currentUser.shelfBookends ?? {}), [shelfKey]: bookendTheme };
    setCurrentUser((prev) => (prev ? { ...prev, shelfBookends: nextMap } : prev));
    try {
      const updated = await updateUserProfile(currentUser.id, {
        shelfBookends: { [shelfKey]: bookendTheme },
      });
      setCurrentUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setToast(bookendTheme === 'none' ? 'Aparador removido.' : 'Aparador aplicado nesta estante!');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar aparador.');
    }
  };

  const handleReorderShelves = async (shelfIds: string[]) => {
    if (!currentUser) return;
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
      await deleteShelf(shelfId);
      await refreshLibrary();
      setToast('Prateleira removida.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao remover prateleira.');
    }
  };

  const handleToggleShelf = async (shelfId: string, userBookId: string) => {
    try {
      await toggleBookInShelf(shelfId, userBookId);
      await refreshLibrary();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao atualizar prateleira.');
    }
  };

  const handleStartBuddyRead = async (bookId: string) => {
    const others = users.filter((u) => u.id !== currentUser?.id);
    if (others.length === 0) {
      setToast('Convide alguém para criar conta no Mariposa e ler junto com você!');
      return;
    }
    setActiveBookId(null);
    setBuddyInviteBookId(bookId);
  };

  const handleConfirmBuddyRead = async (partnerUserId: string) => {
    if (!buddyInviteBookId || !currentUser) return;
    try {
      await createBuddyRead(buddyInviteBookId, [currentUser.id, partnerUserId]);
      await refreshLibrary();
      setBuddyInviteBookId(null);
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
      await logReadingSession(payload);
      await refreshLibrary();
      setToast(`Sessão de ${payload.durationMinutes} min salva no diário!`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar sessão.');
    }
  };

  const handleSaveProfile = async (
    patch: Partial<
      Pick<UserProfile, 'name' | 'bio' | 'yearlyGoal' | 'shelfTheme' | 'bookendTheme'>
    >,
  ) => {
    if (!currentUser) return;
    try {
      const updated = await updateUserProfile(currentUser.id, patch);
      setCurrentUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setToast('Perfil e estante atualizados!');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    }
  };

  const handleUploadAvatar = async (dataUrl: string) => {
    if (!currentUser) return;
    const updated = await uploadUserAvatar(currentUser.id, dataUrl);
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    setToast('Foto de perfil atualizada!');
  };

  const handleRemoveAvatar = async () => {
    if (!currentUser) return;
    const updated = await removeUserAvatar(currentUser.id);
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    setToast('Foto de perfil removida.');
  };

  const handleUpdateShelfTheme = async (shelfTheme: UserProfile['shelfTheme']) => {
    await handleSaveProfile({ shelfTheme });
  };

  const handleUpdateBookendTheme = async (bookendTheme: string) => {
    if (!currentUser) return;
    setCurrentUser((prev) => (prev ? { ...prev, bookendTheme } : prev));
    try {
      const updated = await updateUserProfile(currentUser.id, { bookendTheme });
      setCurrentUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setToast(bookendTheme === 'none' ? 'Aparador removido.' : 'Aparador aplicado na estante!');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao salvar aparador.');
    }
  };

  const openCardStudio = (userBookId?: string) => {
    if (books.length === 0) {
      setToast('Adicione um livro na estante primeiro para criar um Card.');
      return;
    }
    setActiveBookId(null);
    setCardStudioBookId(userBookId ?? books[0]?.id);
    setCardStudioOpen(true);
  };

  const otherReaders = users.filter((u) => u.id !== currentUser?.id);

  // Bloqueia rolagem do fundo para sheets sem useSheetGesture
  useScrollLock(Boolean(buddyInviteBookId || statsOpen || shelfEditorOpen));

  // Rota oculta de desenvolvedor (?dev=brand)
  if (initialParams.devBrand) {
    return (
      <div className={`desktop-stage ${initialParams.bare ? 'bare' : ''}`}>
        <div className={`app-frame ${initialParams.bare ? 'bare' : 'framed'}`}>
          {toast && <div className="toast-banner">{toast}</div>}
          <main className="app-scroll">
            <BrandSystemTab
              theme={theme}
              onToggleTheme={toggleTheme}
              onToast={(msg) => setToast(msg)}
            />
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className={`desktop-stage ${initialParams.bare ? 'bare' : ''}`}>
      <div className={`app-frame ${initialParams.bare ? 'bare' : 'framed'}`}>
        {toast && <div className="toast-banner">{toast}</div>}

        {authStatus === 'checking' && (
          <div className="welcome-loading">
            <BrandMark size={48} variant={theme} />
            <span className="serif" style={{ fontSize: 18, color: 'var(--text-secondary)' }}>
              Acendendo o abajur…
            </span>
          </div>
        )}

        {authStatus === 'guest' && (
          <main className="app-scroll" style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}>
            <WelcomeAuthScreen
              theme={theme}
              onToggleTheme={toggleTheme}
              onAuthenticated={handleAuthenticated}
            />
          </main>
        )}

        {authStatus === 'authenticated' && currentUser && (
          <>
            <main className="app-scroll" ref={scrollRef}>
              <div key={activeTab} className="tab-stage">
              {activeTab === 'home' && (
                <HomeTab
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  user={currentUser}
                  books={books}
                  buddyReads={buddyReads}
                  onSelectBook={(item) => setActiveBookId(item.bookId)}
                  onQuickProgress={handleQuickProgress}
                  onOpenTimer={(item, roomName) => {
                    setTimerRoom(roomName);
                    setTimerBook(item);
                  }}
                  onOpenStats={() => setStatsOpen(true)}
                  onOpenAccount={() => {
                    setMoreSection('account');
                    setActiveTab('more');
                  }}
                  onOpenSearch={() => setActiveTab('explore')}
                  onOpenSkoobWizard={() => setSkoobWizardOpen(true)}
                  onGoToImport={() => {
                    setMoreSection('import');
                    setActiveTab('more');
                  }}
                  onGoToShelf={() => setActiveTab('shelf')}
                />
              )}

              {activeTab === 'feed' && (
                <FeedTab
                  user={currentUser}
                  users={users}
                  books={books}
                  onUsersChange={setUsers}
                  onOpenBook={(bookId) => setActiveBookId(bookId)}
                  onToast={(msg) => setToast(msg)}
                />
              )}

              {activeTab === 'explore' && (
                <ExploreTab
                  initialQuery={exploreInitialQuery}
                  onConsumeInitialQuery={() => setExploreInitialQuery(undefined)}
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
                  onUpdateShelfStyle={handleUpdateShelfStyle}
                  onUpdatePredefinedBookend={handleUpdatePredefinedBookend}
                  onUpdateShelfTheme={handleUpdateShelfTheme}
                  onSearchAuthor={(author) => {
                    setExploreInitialQuery(author);
                    setActiveTab('explore');
                  }}
                  onOpenSkoobWizard={() => setSkoobWizardOpen(true)}
                />
              )}

              {activeTab === 'more' && (
                <MoreTab
                  key={moreSection}
                  initialSection={moreSection}
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  user={currentUser}
                  onLibraryReplaced={(lib) => {
                    applyLibrary(lib);
                    setActiveTab('shelf');
                  }}
                  onOpenEditProfile={() => setEditProfileOpen(true)}
                  onOpenStats={() => setStatsOpen(true)}
                  onOpenSkoobWizard={() => setSkoobWizardOpen(true)}
                  onUpdateShelfTheme={handleUpdateShelfTheme}
                  onUpdateBookendTheme={handleUpdateBookendTheme}
                  onLogout={handleLogout}
                  onToast={(msg) => setToast(msg)}
                />
              )}
              </div>
            </main>

            <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

            {activeBookId && (
              <BookProfileSheet
                bookId={activeBookId}
                currentUser={currentUser}
                shelves={shelves}
                onClose={() => setActiveBookId(null)}
                onSelectOtherBook={(otherId) => setActiveBookId(otherId)}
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

            {buddyInviteBookId && (
              <div className="sheet-overlay" onClick={() => setBuddyInviteBookId(null)}>
                <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
                  <div className="sheet-handle" />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <HeartHandshake size={18} color="var(--accent-iris)" />
                      <h2 className="serif" style={{ margin: 0, fontSize: 19 }}>
                        Ler a Dois
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setBuddyInviteBookId(null)}
                      aria-label="Fechar"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    Escolha com quem você quer acompanhar esse livro sem spoilers:
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {otherReaders.map((reader) => (
                      <button
                        key={reader.id}
                        type="button"
                        className="surface-card"
                        onClick={() => handleConfirmBuddyRead(reader.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '10px 12px',
                          textAlign: 'left',
                          width: '100%',
                        }}
                      >
                        <UserAvatar
                          name={reader.name}
                          initials={reader.initials}
                          avatarUrl={reader.avatarUrl}
                          accentColor={reader.accentColor || '#9B7EDE'}
                          size={36}
                        />
                        <span style={{ flex: 1 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{reader.name}</div>
                          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {reader.handle}
                          </div>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {timerBook && (
              <ReadingTimerSheet
                item={timerBook}
                initialRoomName={timerRoom}
                onClose={() => {
                  setTimerBook(null);
                  setTimerRoom(undefined);
                }}
                onSaveSession={handleSaveSession}
              />
            )}

            {skoobWizardOpen && (
              <SkoobMigrationWizard
                onComplete={(lib) => {
                  applyLibrary(lib);
                  setActiveTab('shelf');
                }}
                onClose={() => setSkoobWizardOpen(false)}
                onToast={(msg) => setToast(msg)}
              />
            )}

            {statsOpen && (
              <StatsRetrospectiveSheet
                user={currentUser}
                onClose={() => setStatsOpen(false)}
                onToast={(msg) => setToast(msg)}
              />
            )}

            {editProfileOpen && (
              <EditProfileSheet
                user={currentUser}
                onSave={handleSaveProfile}
                onUploadAvatar={handleUploadAvatar}
                onRemoveAvatar={handleRemoveAvatar}
                onClose={() => setEditProfileOpen(false)}
                onToast={(msg) => setToast(msg)}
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
          </>
        )}
      </div>
    </div>
  );
};

export default App;

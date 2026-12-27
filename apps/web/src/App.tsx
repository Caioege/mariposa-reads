import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Moon, Smartphone, Sun } from 'lucide-react';
import { INITIAL_BUDDY_READ, INITIAL_USER_BOOKS } from '@mariposa/shared';
import type { UserBook } from '@mariposa/shared';
import { BottomNav } from './components/BottomNav';
import type { AppTab } from './components/BottomNav';
import { HomeTab } from './components/HomeTab';
import { ProfileShelfTab } from './components/ProfileShelfTab';
import { ImportHubTab } from './components/ImportHubTab';
import { BrandSystemTab } from './components/BrandSystemTab';
import { BookDetailSheet } from './components/BookDetailSheet';
import { ShareCardStudio } from './components/ShareCardStudio';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [framed, setFramed] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [books, setBooks] = useState<UserBook[]>(INITIAL_USER_BOOKS);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [cardStudioBookId, setCardStudioBookId] = useState<string | undefined>(undefined);
  const [cardStudioOpen, setCardStudioOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0F0D14' : '#FAF6EE');
    }
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const selectedBook = books.find((b) => b.id === selectedBookId) ?? null;

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const handleUpdateBook = (updated: UserBook) => {
    setBooks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleQuickProgress = (userBookId: string, deltaPages: number) => {
    setBooks((prev) =>
      prev.map((item) => {
        if (item.id !== userBookId) return item;
        const nextPage = Math.min(item.book.pages, item.currentPage + deltaPages);
        const finished = nextPage >= item.book.pages;
        setToast(
          finished
            ? `Você terminou "${item.book.title}"! 🎉`
            : `+${deltaPages} pág. em "${item.book.title}"`,
        );
        return {
          ...item,
          currentPage: nextPage,
          status: finished ? 'read' : 'reading',
          finishedAt: finished ? new Date().toISOString().slice(0, 10) : item.finishedAt,
        };
      }),
    );
  };

  const handleImportBooks = (newBooks: UserBook[]) => {
    setBooks((prev) => [...newBooks, ...prev]);
    setActiveTab('shelf');
  };

  const openCardStudio = (bookId?: string) => {
    setSelectedBookId(null);
    setCardStudioBookId(bookId ?? books[0]?.id);
    setCardStudioOpen(true);
  };

  return (
    <div className="desktop-stage">
      {/* Discreet desktop preview toolbar */}
      <div className={`stage-toolbar ${framed ? '' : 'expanded'}`}>
        <div className="stage-toolbar-group">
          <Smartphone size={14} color="var(--accent-amber)" />
          <span>
            <strong>Mariposa</strong> — protótipo mobile-first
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

      {/* App Shell */}
      <div className={`app-frame ${framed ? 'framed' : 'expanded'}`}>
        {toast && <div className="toast-banner">{toast}</div>}

        <main className="app-scroll">
          {activeTab === 'home' && (
            <HomeTab
              theme={theme}
              onToggleTheme={toggleTheme}
              books={books}
              buddyRead={INITIAL_BUDDY_READ}
              onSelectBook={(item) => setSelectedBookId(item.id)}
              onQuickProgress={handleQuickProgress}
              onGoToShelf={() => setActiveTab('shelf')}
            />
          )}

          {activeTab === 'shelf' && (
            <ProfileShelfTab
              books={books}
              onSelectBook={(item) => setSelectedBookId(item.id)}
              onOpenCardStudio={openCardStudio}
            />
          )}

          {activeTab === 'import' && (
            <ImportHubTab
              onImportBooks={handleImportBooks}
              onToast={(msg) => setToast(msg)}
            />
          )}

          {activeTab === 'brand' && (
            <BrandSystemTab
              theme={theme}
              onToggleTheme={toggleTheme}
              onToast={(msg) => setToast(msg)}
            />
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenCardStudio={() => openCardStudio(books[0]?.id)}
        />

        {selectedBook && (
          <BookDetailSheet
            item={selectedBook}
            onClose={() => setSelectedBookId(null)}
            onUpdate={handleUpdateBook}
            onCreateCard={(item) => openCardStudio(item.id)}
          />
        )}

        {cardStudioOpen && (
          <ShareCardStudio
            books={books}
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

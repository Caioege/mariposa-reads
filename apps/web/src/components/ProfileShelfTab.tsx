import React, { useMemo, useState } from 'react';
import { LayoutGrid, Library, Plus, Sparkles, Star } from 'lucide-react';
import { SHELF_DEFINITIONS } from '@mariposa/shared';
import type { ShelfDefinition, UserBook, UserProfile } from '@mariposa/shared';
import { BookCover } from './BookCover';
import { Bookshelf3D } from './Bookshelf3D';

interface ProfileShelfTabProps {
  user: UserProfile;
  books: UserBook[];
  onSelectBook: (item: UserBook) => void;
  onOpenCardStudio: (bookId?: string) => void;
  onOpenSearch: () => void;
}

export const ProfileShelfTab: React.FC<ProfileShelfTabProps> = ({
  user,
  books,
  onSelectBook,
  onOpenCardStudio,
  onOpenSearch,
}) => {
  const [activeShelf, setActiveShelf] = useState<ShelfDefinition['filter']>('all');
  const [viewMode, setViewMode] = useState<'spines' | 'covers'>('spines');

  const top4 = useMemo(
    () =>
      books
        .filter((b) => b.favoriteRank && b.favoriteRank >= 1 && b.favoriteRank <= 4)
        .sort((a, b) => (a.favoriteRank ?? 9) - (b.favoriteRank ?? 9))
        .slice(0, 4),
    [books],
  );

  const filteredBooks = useMemo(() => {
    switch (activeShelf) {
      case 'favorites':
        return books.filter((b) => b.isFavorite);
      case 'reading':
        return books.filter((b) => b.status === 'reading');
      case 'want_to_read':
        return books.filter((b) => b.status === 'want_to_read');
      case 'read_2026':
        return books.filter((b) => b.status === 'read' && (b.finishedAt ?? '').startsWith('2026'));
      default:
        return books;
    }
  }, [books, activeShelf]);

  const readTotal = books.filter((b) => b.status === 'read').length;
  const pagesTotal = books.reduce(
    (sum, b) => sum + (b.status === 'read' ? b.book.pages : b.currentPage),
    0,
  );

  return (
    <div>
      {/* Instagrammable Profile Header */}
      <section
        className="surface-card"
        style={{
          padding: 16,
          background:
            'radial-gradient(circle at 82% -10%, var(--accent-amber-soft), transparent 55%), radial-gradient(circle at 12% 110%, var(--accent-iris-soft), transparent 55%), var(--bg-surface)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background:
                user.initials === 'A'
                  ? 'linear-gradient(145deg, #BFA8F5, #6D4FC2)'
                  : 'linear-gradient(145deg, #FFCA6B, #E07157)',
              color: user.initials === 'A' ? '#FFFFFF' : '#18120D',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-display)',
              fontSize: 24,
              fontWeight: 700,
              boxShadow: '0 0 0 3px var(--bg-surface), 0 0 0 5px var(--accent-amber-soft)',
              flexShrink: 0,
            }}
          >
            {user.initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <h1 className="serif" style={{ margin: 0, fontSize: 22, letterSpacing: '-0.02em' }}>
                {user.name}
              </h1>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '5px 10px', minHeight: 30, fontSize: 11.5 }}
                  onClick={onOpenSearch}
                >
                  <Plus size={13} /> Livro
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '5px 10px', minHeight: 30, fontSize: 11.5 }}
                  onClick={() => onOpenCardStudio(top4[0]?.id)}
                >
                  <Sparkles size={13} color="var(--accent-amber)" />
                </button>
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--accent-amber)', fontWeight: 600 }}>
              {user.handle}
            </div>
          </div>
        </div>

        <p style={{ margin: '11px 0 0', fontSize: 12.5, lineHeight: 1.45, color: 'var(--text-secondary)' }}>
          {user.bio}
        </p>

        <div className="stats-strip">
          <div className="stat-box">
            <div className="stat-value tabular">{readTotal}</div>
            <div className="stat-label">Lidos</div>
          </div>
          <div className="stat-box">
            <div className="stat-value tabular">{(pagesTotal / 1000).toFixed(1)}k</div>
            <div className="stat-label">Páginas</div>
          </div>
          <div className="stat-box">
            <div className="stat-value tabular">{user.streakDays}d</div>
            <div className="stat-label">Sequência</div>
          </div>
        </div>
      </section>

      {/* Top 4 Letterboxd-style */}
      {top4.length > 0 && (
        <>
          <div className="section-header">
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Star size={16} color="var(--accent-amber)" fill="var(--accent-amber)" />
              Top 4 Favoritos
            </h2>
            <span className="section-subtitle">estilo Letterboxd</span>
          </div>

          <div className="top4-grid">
            {top4.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectBook(item)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  padding: 0,
                  textAlign: 'left',
                }}
                title={item.book.title}
              >
                <BookCover book={item.book} size="xs" />
              </button>
            ))}
          </div>
        </>
      )}

      {/* Estante Virtual */}
      <div className="section-header" style={{ marginTop: 24 }}>
        <div>
          <h2 className="section-title">Estante Virtual</h2>
          <span className="section-subtitle">
            {filteredBooks.length} livros • toque numa lombada
          </span>
        </div>

        <div
          style={{
            display: 'inline-flex',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 999,
            padding: 3,
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('spines')}
            aria-label="Ver lombadas"
            style={{
              border: 'none',
              borderRadius: 999,
              padding: '5px 9px',
              background: viewMode === 'spines' ? 'var(--accent-amber)' : 'transparent',
              color: viewMode === 'spines' ? 'var(--accent-amber-contrast)' : 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <Library size={15} />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('covers')}
            aria-label="Ver capas"
            style={{
              border: 'none',
              borderRadius: 999,
              padding: '5px 9px',
              background: viewMode === 'covers' ? 'var(--accent-amber)' : 'transparent',
              color: viewMode === 'covers' ? 'var(--accent-amber-contrast)' : 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <LayoutGrid size={15} />
          </button>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 4 }}>
        {SHELF_DEFINITIONS.map((shelf) => (
          <button
            key={shelf.id}
            type="button"
            className={`chip ${activeShelf === shelf.filter ? 'active' : ''}`}
            onClick={() => setActiveShelf(shelf.filter)}
          >
            {shelf.name}
          </button>
        ))}
      </div>

      <Bookshelf3D
        books={filteredBooks}
        viewMode={viewMode}
        onSelectBook={onSelectBook}
      />
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  FolderPlus,
  Layers,
  LayoutGrid,
  Library,
  Lock,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
} from './icons';
import { SHELF_DEFINITIONS } from '@mariposa/shared';
import type { CustomShelf, UserBook, UserProfile } from '@mariposa/shared';
import { BookCover } from './BookCover';
import { Bookshelf3D } from './Bookshelf3D';

interface ProfileShelfTabProps {
  user: UserProfile;
  books: UserBook[];
  shelves: CustomShelf[];
  onSelectBook: (item: UserBook) => void;
  onOpenCardStudio: (bookId?: string) => void;
  onOpenSearch: () => void;
  onOpenEditProfile: () => void;
  onOpenStats: () => void;
  onOpenNewShelf: () => void;
  onEditShelf: (shelf: CustomShelf) => void;
  onReorderShelves: (shelfIds: string[]) => Promise<void>;
}

export const ProfileShelfTab: React.FC<ProfileShelfTabProps> = ({
  user,
  books,
  shelves,
  onSelectBook,
  onOpenCardStudio,
  onOpenSearch,
  onOpenEditProfile,
  onOpenStats,
  onOpenNewShelf,
  onEditShelf,
  onReorderShelves,
}) => {
  const [activeFilter, setActiveFilter] = useState<string>('stacked');
  const [viewMode, setViewMode] = useState<'spines' | 'covers'>('spines');

  const top4 = useMemo(
    () =>
      books
        .filter((b) => b.favoriteRank && b.favoriteRank >= 1 && b.favoriteRank <= 4)
        .sort((a, b) => (a.favoriteRank ?? 9) - (b.favoriteRank ?? 9))
        .slice(0, 4),
    [books],
  );

  const bookMap = useMemo(() => {
    const map = new Map<string, UserBook>();
    books.forEach((b) => map.set(b.id, b));
    return map;
  }, [books]);

  const orderedCustomShelves = useMemo(
    () => shelves.slice().sort((a, b) => a.sortOrder - b.sortOrder),
    [shelves],
  );

  const selectedCustomShelf =
    orderedCustomShelves.find((s) => `custom:${s.id}` === activeFilter) ?? null;

  const filteredBooks = useMemo(() => {
    if (selectedCustomShelf) {
      return selectedCustomShelf.bookIds
        .map((id) => bookMap.get(id))
        .filter((b): b is UserBook => Boolean(b));
    }
    switch (activeFilter) {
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
  }, [books, bookMap, activeFilter, selectedCustomShelf]);

  const predefinedRows = useMemo(
    () =>
      [
        {
          id: 'reading',
          name: 'Lendo agora',
          desc: 'Na mesa de cabeceira',
          items: books.filter((b) => b.status === 'reading'),
        },
        {
          id: 'favorites',
          name: 'Favoritos',
          desc: 'Os intocáveis',
          items: books.filter((b) => b.isFavorite),
        },
        {
          id: 'want_to_read',
          name: 'Fila / TBR',
          desc: 'Próximas noites',
          items: books.filter((b) => b.status === 'want_to_read'),
        },
      ].filter((row) => row.items.length > 0),
    [books],
  );

  const readTotal = books.filter((b) => b.status === 'read').length;
  const pagesTotal = books.reduce(
    (sum, b) => sum + (b.status === 'read' ? b.book.pages : b.currentPage),
    0,
  );

  const moveShelfOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedCustomShelves.length) return;
    const ids = orderedCustomShelves.map((s) => s.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    await onReorderShelves(ids);
  };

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
              background: `linear-gradient(145deg, ${user.accentColor || '#F2A93B'}, #6D4FC2)`,
              color: '#FFFFFF',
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <h1 className="serif" style={{ margin: 0, fontSize: 22, letterSpacing: '-0.02em' }}>
                {user.name}
              </h1>
              <div style={{ display: 'flex', gap: 5 }}>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 32, height: 32 }}
                  onClick={onOpenEditProfile}
                  title="Editar perfil e madeira da estante"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 32, height: 32 }}
                  onClick={onOpenStats}
                  title="Retrospectiva e calendário"
                >
                  <Calendar size={14} color="var(--accent-iris)" />
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '5px 10px', minHeight: 32, fontSize: 11.5 }}
                  onClick={onOpenSearch}
                >
                  <Plus size={13} /> Livro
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
          <button
            type="button"
            className="stat-box"
            onClick={() => onOpenCardStudio(top4[0]?.id)}
            style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
          >
            <Sparkles size={18} color="var(--accent-amber)" />
            <div className="stat-label">Gerar Card</div>
          </button>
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
            <span className="section-subtitle">toque no livro para editar</span>
          </div>

          <div className="top4-grid">
            {top4.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectBook(item)}
                style={{ border: 'none', background: 'transparent', padding: 0, textAlign: 'left' }}
                title={item.book.title}
              >
                <BookCover book={item.book} size="xs" />
              </button>
            ))}
          </div>
        </>
      )}

      {/* Estante Virtual header */}
      <div className="section-header" style={{ marginTop: 24 }}>
        <div>
          <h2 className="section-title">Estante Virtual</h2>
          <span className="section-subtitle">
            {activeFilter === 'stacked'
              ? `${orderedCustomShelves.length} personalizada(s) · ${predefinedRows.length} padrão`
              : `${filteredBooks.length} livros · toque numa lombada`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '5px 10px', minHeight: 32, fontSize: 11.5 }}
            onClick={onOpenNewShelf}
          >
            <FolderPlus size={14} color="var(--accent-amber)" />
            Nova
          </button>
          {activeFilter !== 'stacked' && (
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
          )}
        </div>
      </div>

      {/* Filter chips */}
      <div className="chip-row" style={{ marginBottom: 8 }}>
        <button
          type="button"
          className={`chip ${activeFilter === 'stacked' ? 'active' : ''}`}
          onClick={() => setActiveFilter('stacked')}
        >
          <Layers size={12} /> Andares
        </button>
        {SHELF_DEFINITIONS.map((shelf) => (
          <button
            key={shelf.id}
            type="button"
            className={`chip ${activeFilter === shelf.filter ? 'active' : ''}`}
            onClick={() => setActiveFilter(shelf.filter)}
          >
            {shelf.name}
          </button>
        ))}
        {orderedCustomShelves.map((shelf) => (
          <button
            key={shelf.id}
            type="button"
            className={`chip ${activeFilter === `custom:${shelf.id}` ? 'active' : ''}`}
            onClick={() => setActiveFilter(`custom:${shelf.id}`)}
          >
            {!shelf.isPublic && <Lock size={11} />}
            {shelf.name} ({shelf.bookIds.length})
          </button>
        ))}
      </div>

      {activeFilter === 'stacked' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Custom shelves first (user-curated floors!) */}
          {orderedCustomShelves.map((shelf, idx) => {
            const shelfBooks = shelf.bookIds
              .map((id) => bookMap.get(id))
              .filter((b): b is UserBook => Boolean(b));

            return (
              <section key={shelf.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="serif" style={{ fontSize: 16, fontWeight: 600 }}>
                        {shelf.name}
                      </span>
                      {!shelf.isPublic && (
                        <span className="tag-badge" style={{ fontSize: 10 }}>
                          <Lock size={10} /> Privada
                        </span>
                      )}
                      <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {shelfBooks.length}
                      </span>
                    </div>
                    {shelf.description && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {shelf.description}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 28, height: 28 }}
                      disabled={idx === 0}
                      onClick={() => moveShelfOrder(idx, -1)}
                      title="Subir andar"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 28, height: 28 }}
                      disabled={idx === orderedCustomShelves.length - 1}
                      onClick={() => moveShelfOrder(idx, 1)}
                      title="Descer andar"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '4px 9px', minHeight: 28, fontSize: 11 }}
                      onClick={() => onEditShelf(shelf)}
                    >
                      <SlidersHorizontal size={12} /> Organizar
                    </button>
                  </div>
                </div>

                {shelfBooks.length > 0 ? (
                  <Bookshelf3D
                    books={shelfBooks}
                    viewMode="spines"
                    singleRow
                    onSelectBook={onSelectBook}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onEditShelf(shelf)}
                    style={{
                      width: '100%',
                      marginTop: 8,
                      padding: '16px 12px',
                      borderRadius: 14,
                      border: '1px dashed var(--border-strong)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    Prateleira vazia — toque para adicionar livros
                  </button>
                )}
              </section>
            );
          })}

          {/* Predefined shelves */}
          {predefinedRows.length === 0 && orderedCustomShelves.length === 0 && (
            <section
              className="surface-card"
              style={{ textAlign: 'center', padding: '24px 18px' }}
            >
              <Library size={26} color="var(--accent-amber)" style={{ marginBottom: 8 }} />
              <div className="serif" style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>
                Sua estante está pronta
              </div>
              <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Adicione seu primeiro livro para ver as lombadas reais ganharem vida na prateleira.
              </p>
              <button type="button" className="btn-primary" onClick={onOpenSearch}>
                <Plus size={14} /> Adicionar primeiro livro
              </button>
            </section>
          )}
          {predefinedRows.map((row) => (
            <section key={row.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                <div>
                  <span className="serif" style={{ fontSize: 16, fontWeight: 600 }}>
                    {row.name}
                  </span>{' '}
                  <span className="tag-badge" style={{ fontSize: 10, marginLeft: 4 }}>
                    Padrão
                  </span>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{row.desc}</div>
                </div>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: 11.5 }}
                  onClick={() => setActiveFilter(row.id)}
                >
                  Ver tudo ({row.items.length})
                </button>
              </div>
              <Bookshelf3D
                books={row.items}
                viewMode="spines"
                singleRow
                onSelectBook={onSelectBook}
              />
            </section>
          ))}

          {/* CTA create another */}
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', borderStyle: 'dashed', minHeight: 42 }}
            onClick={onOpenNewShelf}
          >
            <FolderPlus size={15} color="var(--accent-amber)" />
            Criar nova prateleira personalizada
          </button>
        </div>
      ) : (
        <>
          {selectedCustomShelf && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, fontSize: 12 }}>
              <span style={{ color: 'var(--text-secondary)' }}>
                {selectedCustomShelf.description || 'Prateleira personalizada'}
              </span>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '4px 10px', minHeight: 28, fontSize: 11.5 }}
                onClick={() => onEditShelf(selectedCustomShelf)}
              >
                <SlidersHorizontal size={12} /> Organizar / + Livros
              </button>
            </div>
          )}

          <Bookshelf3D
            books={filteredBooks}
            viewMode={viewMode}
            onSelectBook={onSelectBook}
          />
        </>
      )}
    </div>
  );
};

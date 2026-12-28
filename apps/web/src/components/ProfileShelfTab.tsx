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
  Palette,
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
import { UserAvatar } from './UserAvatar';
import {
  BOOKEND_OPTIONS,
  BookendPreview,
  getBookendOption,
  WOOD_OPTIONS,
} from './ShelfBookend';

type WoodId = 'walnut' | 'oak' | 'espresso';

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
  onUpdateShelfStyle: (
    shelfId: string,
    patch: { bookendTheme?: string; woodTheme?: WoodId | null },
  ) => Promise<void>;
  onUpdatePredefinedBookend: (shelfKey: string, bookendTheme: string) => Promise<void>;
  onUpdateShelfTheme: (shelfTheme: WoodId) => Promise<void>;
  onSearchAuthor?: (author: string) => void;
  onOpenSkoobWizard?: () => void;
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function normalizeWood(raw?: string | null): WoodId {
  if (raw === 'oak' || raw === 'espresso' || raw === 'walnut') return raw;
  return 'walnut';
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
  onUpdateShelfStyle,
  onUpdatePredefinedBookend,
  onUpdateShelfTheme,
  onSearchAuthor,
  onOpenSkoobWizard,
}) => {
  const [activeFilter, setActiveFilter] = useState<string>('stacked');
  const [viewMode, setViewMode] = useState<'spines' | 'covers'>('spines');
  const [showWoodPicker, setShowWoodPicker] = useState(false);
  // Qual prateleira está com o seletor rápido de aparador/madeira aberto ("custom:<id>" ou "pre:<key>")
  const [styleOpenKey, setStyleOpenKey] = useState<string | null>(null);

  const defaultWood = normalizeWood(user.shelfTheme);
  const shelfBookendsMap = user.shelfBookends ?? {};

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

  const authorsMap = useMemo(() => {
    const groups = new Map<string, UserBook[]>();
    books.forEach((ub) => {
      const key = ub.book.author.trim();
      const arr = groups.get(key) ?? [];
      arr.push(ub);
      groups.set(key, arr);
    });
    return Array.from(groups.entries())
      .map(([author, items]) => {
        const rated = items
          .map((i) => i.rating)
          .filter((r): r is number => typeof r === 'number' && r > 0);
        const avg = rated.length > 0 ? rated.reduce((a, b) => a + b, 0) / rated.length : null;
        return {
          author,
          items,
          readCount: items.filter((i) => i.status === 'read').length,
          avgRating: avg,
        };
      })
      .sort((a, b) => b.items.length - a.items.length || a.author.localeCompare(b.author));
  }, [books]);

  const monthlyGroups = useMemo(() => {
    const map = new Map<
      string,
      { label: string; sortKey: string; items: UserBook[]; pages: number }
    >();
    books
      .filter((b) => b.status === 'read' && b.finishedAt)
      .forEach((ub) => {
        const m = ub.finishedAt!.match(/^(\d{4})-(\d{2})/);
        if (!m) return;
        const key = `${m[1]}-${m[2]}`;
        const monthLabel = `${MONTH_NAMES[Math.max(0, Math.min(11, Number(m[2]) - 1))]} ${m[1]}`;
        const entry = map.get(key) ?? { label: monthLabel, sortKey: key, items: [], pages: 0 };
        entry.items.push(ub);
        entry.pages += ub.book.pages;
        map.set(key, entry);
      });
    return Array.from(map.values()).sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [books]);

  const moveShelfOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedCustomShelves.length) return;
    const ids = orderedCustomShelves.map((s) => s.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    await onReorderShelves(ids);
  };

  const renderInlineStyleDrawer = (options: {
    title: string;
    currentBookend: string;
    onPickBookend: (id: string) => void;
    woodValue?: WoodId | null;
    onPickWood?: (wood: WoodId | null) => void;
  }) => (
    <div className="shelf-style-drawer">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Sparkles size={12} color="var(--accent-amber)" />
          {options.title}
        </span>
        <span className="section-subtitle">{getBookendOption(options.currentBookend).saga}</span>
      </div>

      <div className="chip-row" style={{ gap: 6 }}>
        {BOOKEND_OPTIONS.map((opt) => {
          const active = options.currentBookend === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              className={`bookend-chip ${active ? 'active' : ''}`}
              onClick={() => options.onPickBookend(opt.id)}
            >
              <BookendPreview theme={opt.id} />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {options.onPickWood && (
        <div style={{ marginTop: 10, paddingTop: 9, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Madeira desta prateleira
          </div>
          <div className="wood-pill-row">
            <button
              type="button"
              className={`wood-pill-btn ${!options.woodValue ? 'active' : ''}`}
              onClick={() => options.onPickWood!(null)}
            >
              Padrão
            </button>
            {WOOD_OPTIONS.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`wood-pill-btn ${options.woodValue === w.id ? 'active' : ''}`}
                onClick={() => options.onPickWood!(w.id)}
              >
                <span className="wood-dot" style={{ background: w.swatch }} />
                {w.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const getBookendForPredefined = (key: string) => shelfBookendsMap[key] || 'none';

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
          <button
            type="button"
            onClick={onOpenEditProfile}
            aria-label="Trocar foto e editar perfil"
            title="Toque para trocar sua foto de perfil"
            style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', flexShrink: 0 }}
          >
            <UserAvatar
              name={user.name}
              initials={user.initials}
              avatarUrl={user.avatarUrl}
              accentColor={user.accentColor}
              size={58}
              ring
            />
          </button>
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
                  title="Editar perfil"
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
            <div className="stat-value tabular">
              {pagesTotal >= 1000 ? `${(pagesTotal / 1000).toFixed(1)}k` : String(pagesTotal)}
            </div>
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
      <div className="section-header" style={{ marginTop: 22 }}>
        <div>
          <h2 className="section-title">Estante Virtual</h2>
          <span className="section-subtitle">
            {activeFilter === 'stacked'
              ? `${orderedCustomShelves.length} personalizada(s) · ${predefinedRows.length} padrão`
              : activeFilter === 'authors'
                ? `${authorsMap.length} ${authorsMap.length === 1 ? 'autor' : 'autores'} na estante`
                : activeFilter === 'monthly'
                  ? `${monthlyGroups.length} ${monthlyGroups.length === 1 ? 'mês' : 'meses'} com leituras`
                  : `${filteredBooks.length} ${filteredBooks.length === 1 ? 'livro' : 'livros'} · toque numa lombada`}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{
              padding: '5px 9px',
              minHeight: 32,
              fontSize: 11.5,
              borderColor: showWoodPicker ? 'var(--accent-amber)' : undefined,
            }}
            onClick={() => setShowWoodPicker((v) => !v)}
            title="Madeira padrão da estante"
          >
            <Palette size={13} color="var(--accent-amber)" />
            Madeira
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '5px 10px', minHeight: 32, fontSize: 11.5 }}
            onClick={onOpenNewShelf}
          >
            <FolderPlus size={14} color="var(--accent-amber)" />
            Nova
          </button>
          {activeFilter !== 'stacked' && activeFilter !== 'authors' && activeFilter !== 'monthly' && (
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

      {showWoodPicker && (
        <div className="shelf-style-drawer" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700 }}>Madeira padrão das estantes</span>
            <span className="section-subtitle">cada prateleira pode variar</span>
          </div>
          <div className="wood-pill-row">
            {WOOD_OPTIONS.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`wood-pill-btn ${defaultWood === w.id ? 'active' : ''}`}
                onClick={() => onUpdateShelfTheme(w.id)}
              >
                <span className="wood-dot" style={{ background: w.swatch }} />
                {w.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filter chips */}
      <div className="chip-row" style={{ marginBottom: 10 }}>
        <button
          type="button"
          className={`chip ${activeFilter === 'stacked' ? 'active' : ''}`}
          onClick={() => setActiveFilter('stacked')}
        >
          <Layers size={12} /> Andares
        </button>
        <button
          type="button"
          className={`chip ${activeFilter === 'authors' ? 'active' : ''}`}
          onClick={() => setActiveFilter('authors')}
        >
          Autores ({authorsMap.length})
        </button>
        <button
          type="button"
          className={`chip ${activeFilter === 'monthly' ? 'active' : ''}`}
          onClick={() => setActiveFilter('monthly')}
        >
          <Calendar size={12} /> Por mês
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* Prateleiras personalizadas (com aparador e madeira próprios!) */}
          {orderedCustomShelves.map((shelf, idx) => {
            const shelfBooks = shelf.bookIds
              .map((id) => bookMap.get(id))
              .filter((b): b is UserBook => Boolean(b));
            const shelfKey = `custom:${shelf.id}`;
            const isStyleOpen = styleOpenKey === shelfKey;
            const currentBookend = shelf.bookendTheme || 'none';
            const bookendMeta = getBookendOption(currentBookend);

            return (
              <section key={shelf.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className="serif" style={{ fontSize: 16.5, fontWeight: 600 }}>
                        {shelf.name}
                      </span>
                      {!shelf.isPublic && (
                        <span className="tag-badge" style={{ fontSize: 9.5 }}>
                          <Lock size={9} /> Privada
                        </span>
                      )}
                      <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {shelfBooks.length}
                      </span>
                    </div>
                    {shelf.description && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 1 }}>
                        {shelf.description}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 26, height: 26 }}
                      disabled={idx === 0}
                      onClick={() => moveShelfOrder(idx, -1)}
                      title="Subir andar"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 26, height: 26 }}
                      disabled={idx === orderedCustomShelves.length - 1}
                      onClick={() => moveShelfOrder(idx, 1)}
                      title="Descer andar"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>

                {/* Ações rápidas da prateleira */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`shelf-action-chip ${isStyleOpen || currentBookend !== 'none' ? 'active' : ''}`}
                    onClick={() => setStyleOpenKey(isStyleOpen ? null : shelfKey)}
                  >
                    <Sparkles size={11} color="var(--accent-amber)" />
                    {currentBookend !== 'none' ? bookendMeta.label : 'Aparador'}
                  </button>
                  <button
                    type="button"
                    className="shelf-action-chip"
                    onClick={() => onEditShelf(shelf)}
                  >
                    <SlidersHorizontal size={11} /> Organizar
                  </button>
                  {shelf.woodTheme && (
                    <span className="shelf-action-chip" style={{ cursor: 'default' }}>
                      <span
                        className="wood-dot"
                        style={{
                          background: WOOD_OPTIONS.find((w) => w.id === shelf.woodTheme)?.swatch,
                        }}
                      />
                      {WOOD_OPTIONS.find((w) => w.id === shelf.woodTheme)?.label}
                    </span>
                  )}
                </div>

                {isStyleOpen &&
                  renderInlineStyleDrawer({
                    title: `Aparador de “${shelf.name}”`,
                    currentBookend,
                    onPickBookend: (id) => onUpdateShelfStyle(shelf.id, { bookendTheme: id }),
                    woodValue: shelf.woodTheme ?? null,
                    onPickWood: (wood) => onUpdateShelfStyle(shelf.id, { woodTheme: wood }),
                  })}

                {shelfBooks.length > 0 ? (
                  <Bookshelf3D
                    books={shelfBooks}
                    viewMode="spines"
                    singleRow
                    bookendTheme={currentBookend}
                    woodTheme={shelf.woodTheme}
                    onSelectBook={onSelectBook}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onEditShelf(shelf)}
                    style={{
                      width: '100%',
                      marginTop: 6,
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

          {/* Empty state quando não há nenhum livro */}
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
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="btn-primary" onClick={onOpenSearch}>
                  <Plus size={14} /> Adicionar primeiro livro
                </button>
                {onOpenSkoobWizard && (
                  <button type="button" className="btn-secondary" onClick={onOpenSkoobWizard}>
                    Migrar do Skoob
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Prateleiras padrão (cada uma com seu próprio aparador!) */}
          {predefinedRows.map((row) => {
            const shelfKey = `pre:${row.id}`;
            const isStyleOpen = styleOpenKey === shelfKey;
            const currentBookend = getBookendForPredefined(row.id);
            const bookendMeta = getBookendOption(currentBookend);

            return (
              <section key={row.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <div>
                    <span className="serif" style={{ fontSize: 16.5, fontWeight: 600 }}>
                      {row.name}
                    </span>{' '}
                    <span className="tag-badge" style={{ fontSize: 9.5, marginLeft: 3 }}>
                      Padrão
                    </span>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{row.desc}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <button
                      type="button"
                      className={`shelf-action-chip ${isStyleOpen || currentBookend !== 'none' ? 'active' : ''}`}
                      onClick={() => setStyleOpenKey(isStyleOpen ? null : shelfKey)}
                    >
                      <Sparkles size={11} color="var(--accent-amber)" />
                      {currentBookend !== 'none' ? bookendMeta.label : 'Aparador'}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ fontSize: 11.5, padding: '4px 6px' }}
                      onClick={() => setActiveFilter(row.id)}
                    >
                      Ver ({row.items.length})
                    </button>
                  </div>
                </div>

                {isStyleOpen &&
                  renderInlineStyleDrawer({
                    title: `Aparador de “${row.name}”`,
                    currentBookend,
                    onPickBookend: (id) => onUpdatePredefinedBookend(row.id, id),
                  })}

                <Bookshelf3D
                  books={row.items}
                  viewMode="spines"
                  singleRow
                  bookendTheme={currentBookend}
                  onSelectBook={onSelectBook}
                />
              </section>
            );
          })}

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
      ) : activeFilter === 'authors' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
          {authorsMap.length === 0 ? (
            <div className="surface-card" style={{ textAlign: 'center', padding: 24, fontSize: 13, color: 'var(--text-secondary)' }}>
              Adicione livros para montar seu mapa de autores.
            </div>
          ) : (
            authorsMap.map((group) => (
              <section key={group.author} className="surface-card" style={{ padding: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="serif" style={{ fontSize: 16, fontWeight: 600 }}>
                      {group.author}
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {group.readCount}/{group.items.length} lido(s)
                      {group.avgRating ? ` · média ★ ${group.avgRating.toFixed(1)}` : ''}
                    </div>
                  </div>
                  {onSearchAuthor && (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ fontSize: 11, color: 'var(--accent-amber)' }}
                      onClick={() => onSearchAuthor(group.author)}
                    >
                      Explorar mais →
                    </button>
                  )}
                </div>
                <div className="chip-row" style={{ gap: 8 }}>
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectBook(item)}
                      style={{ border: 'none', background: 'transparent', padding: 0, width: 58, flexShrink: 0 }}
                    >
                      <BookCover book={item.book} size="xs" />
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      ) : activeFilter === 'monthly' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
          {monthlyGroups.length === 0 ? (
            <div className="surface-card" style={{ textAlign: 'center', padding: 24, fontSize: 13, color: 'var(--text-secondary)' }}>
              Conclua um livro com data para ver sua linha do tempo mensal.
            </div>
          ) : (
            monthlyGroups.map((group) => (
              <section key={group.sortKey} className="surface-card" style={{ padding: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div className="serif" style={{ fontSize: 16, fontWeight: 600 }}>
                    {group.label}
                  </div>
                  <span className="tag-badge amber mono">
                    {group.items.length} {group.items.length === 1 ? 'livro' : 'livros'} · {group.pages.toLocaleString('pt-BR')} pág.
                  </span>
                </div>
                <div className="chip-row" style={{ gap: 8 }}>
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectBook(item)}
                      style={{ border: 'none', background: 'transparent', padding: 0, width: 58, flexShrink: 0 }}
                    >
                      <BookCover book={item.book} size="xs" />
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      ) : (
        <>
          {selectedCustomShelf ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                  {selectedCustomShelf.description || 'Prateleira personalizada'}
                </span>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    type="button"
                    className={`shelf-action-chip ${styleOpenKey === `custom:${selectedCustomShelf.id}` || (selectedCustomShelf.bookendTheme && selectedCustomShelf.bookendTheme !== 'none') ? 'active' : ''}`}
                    onClick={() =>
                      setStyleOpenKey(
                        styleOpenKey === `custom:${selectedCustomShelf.id}`
                          ? null
                          : `custom:${selectedCustomShelf.id}`,
                      )
                    }
                  >
                    <Sparkles size={11} color="var(--accent-amber)" />
                    {getBookendOption(selectedCustomShelf.bookendTheme).id !== 'none'
                      ? getBookendOption(selectedCustomShelf.bookendTheme).label
                      : 'Aparador'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '4px 10px', minHeight: 28, fontSize: 11.5 }}
                    onClick={() => onEditShelf(selectedCustomShelf)}
                  >
                    <SlidersHorizontal size={12} /> Organizar
                  </button>
                </div>
              </div>
              {styleOpenKey === `custom:${selectedCustomShelf.id}` &&
                renderInlineStyleDrawer({
                  title: `Aparador de “${selectedCustomShelf.name}”`,
                  currentBookend: selectedCustomShelf.bookendTheme || 'none',
                  onPickBookend: (id) =>
                    onUpdateShelfStyle(selectedCustomShelf.id, { bookendTheme: id }),
                  woodValue: selectedCustomShelf.woodTheme ?? null,
                  onPickWood: (wood) =>
                    onUpdateShelfStyle(selectedCustomShelf.id, { woodTheme: wood }),
                })}
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
              <button
                type="button"
                className={`shelf-action-chip ${styleOpenKey === `pre:${activeFilter}` || getBookendForPredefined(activeFilter) !== 'none' ? 'active' : ''}`}
                onClick={() =>
                  setStyleOpenKey(
                    styleOpenKey === `pre:${activeFilter}` ? null : `pre:${activeFilter}`,
                  )
                }
              >
                <Sparkles size={11} color="var(--accent-amber)" />
                {getBookendForPredefined(activeFilter) !== 'none'
                  ? getBookendOption(getBookendForPredefined(activeFilter)).label
                  : 'Aparador desta vista'}
              </button>
            </div>
          )}

          {!selectedCustomShelf &&
            styleOpenKey === `pre:${activeFilter}` &&
            renderInlineStyleDrawer({
              title: 'Aparador desta prateleira',
              currentBookend: getBookendForPredefined(activeFilter),
              onPickBookend: (id) => onUpdatePredefinedBookend(activeFilter, id),
            })}

          <Bookshelf3D
            books={filteredBooks}
            viewMode={viewMode}
            bookendTheme={
              selectedCustomShelf
                ? selectedCustomShelf.bookendTheme || 'none'
                : getBookendForPredefined(activeFilter)
            }
            woodTheme={selectedCustomShelf?.woodTheme}
            onSelectBook={onSelectBook}
          />
        </>
      )}
    </div>
  );
};

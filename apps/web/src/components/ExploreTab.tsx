import React, { useEffect, useState } from 'react';
import {
  Camera,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Star,
  TrendingUp,
} from './icons';
import type {
  AddBookPayload,
  BookSearchResult,
  TrendingBookItem,
} from '@mariposa/shared';
import {
  ensureCatalogBook,
  getCoverProxyUrl,
  getTrendingBooks,
  searchBooks,
} from '../lib/api';
import { extractSpineColorsFromCover } from '../lib/colorExtract';
import { BookCover } from './BookCover';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { ManualWorkSheet } from './ManualWorkSheet';

interface ExploreTabProps {
  initialQuery?: string;
  onConsumeInitialQuery?: () => void;
  onOpenBook: (bookId: string) => void;
  onQuickAdd: (payload: AddBookPayload) => Promise<void>;
  onToast: (msg: string) => void;
}

const SUGGESTIONS = [
  'Torto Arado',
  'O Hobbit',
  'Jantar Secreto',
  '9786580309313',
  'Senhor dos Anéis',
  'Véspera',
];

const SOURCE_LABELS: Record<BookSearchResult['source'], string> = {
  local: 'No acervo',
  brasilapi: 'BrasilAPI',
  apple: 'Apple Books',
  google: 'Google Books',
  openlibrary: 'Open Library',
  hybrid: 'BrasilAPI + Google',
};

export const ExploreTab: React.FC<ExploreTabProps> = ({
  initialQuery,
  onConsumeInitialQuery,
  onOpenBook,
  onQuickAdd,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [trending, setTrending] = useState<TrendingBookItem[]>([]);
  const [searchMeta, setSearchMeta] = useState<{ fromLocalCount: number; fetchedOnlineCount: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    getTrendingBooks()
      .then(setTrending)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialQuery && initialQuery.trim().length >= 2) {
      runSearch(initialQuery);
      onConsumeInitialQuery?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const runSearch = async (term: string, fresh = false) => {
    const clean = term.trim();
    if (clean.length < 2) {
      setSearched(false);
      setResults([]);
      return;
    }
    setQuery(clean);
    setLoading(true);
    setSearched(true);
    try {
      const data = await searchBooks(clean, { fresh });
      setResults(data.results);
      setSearchMeta({
        fromLocalCount: data.fromLocalCount,
        fetchedOnlineCount: data.fetchedOnlineCount,
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Erro ao buscar livros.');
    } finally {
      setLoading(false);
    }
  };

  const openDetailsForResult = async (book: BookSearchResult) => {
    setBusyId(book.id);
    try {
      const ensured = await ensureCatalogBook(book);
      onOpenBook(ensured.id);
    } catch {
      onOpenBook(book.id);
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickAddResult = async (e: React.MouseEvent, book: BookSearchResult) => {
    e.stopPropagation();
    setBusyId(`add-${book.id}`);
    try {
      let spineColor = book.spineColor;
      let spineAccent = book.spineAccent;
      let spineTextColor = book.spineTextColor;
      let coverSecondary = book.coverSecondary;

      const proxied = getCoverProxyUrl(book.coverUrl);
      if (proxied) {
        const extracted = await extractSpineColorsFromCover(proxied);
        if (extracted) {
          spineColor = extracted.spineColor;
          spineAccent = extracted.spineAccent;
          spineTextColor = extracted.spineTextColor;
          coverSecondary = extracted.coverSecondary;
        }
      }

      await onQuickAdd({
        title: book.title,
        author: book.author,
        isbn13: book.isbn13,
        isbn10: book.isbn10,
        pages: book.pages,
        year: book.year,
        publisher: book.publisher,
        synopsis: book.synopsis,
        coverUrl: book.coverUrl,
        genres: book.genres,
        externalSource: book.source,
        externalId: book.externalId,
        spineColor,
        spineAccent,
        spineTextColor,
        coverSecondary,
        coverMotif: book.coverMotif,
        status: 'want_to_read',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <header style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <h1 className="serif" style={{ margin: 0, fontSize: 25, letterSpacing: '-0.025em' }}>
            Explorar
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Sinopses, notas e obras sem ISBN
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          style={{ minHeight: 34, padding: '5px 11px', fontSize: 11.5, flexShrink: 0 }}
          onClick={() => setManualOpen(true)}
        >
          <Plus size={13} color="var(--accent-amber)" /> Manual / Fic
        </button>
      </header>

      {/* Search bar + camera scanner */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
        style={{ display: 'flex', gap: 6, marginBottom: 10 }}
      >
        <div style={{ position: 'relative', flex: 1 }}>
          <Search
            size={16}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Título, autor ou ISBN..."
            style={{
              width: '100%',
              padding: '11px 12px 11px 36px',
              borderRadius: 14,
              border: '1px solid var(--border-strong)',
              background: 'var(--bg-surface)',
              fontSize: 13.5,
            }}
          />
        </div>
        <button
          type="button"
          className="icon-btn"
          style={{ width: 42, height: 42, borderRadius: 14, flexShrink: 0 }}
          onClick={() => setScannerOpen(true)}
          title="Escanear código de barras (ISBN)"
        >
          <Camera size={18} color="var(--accent-amber)" />
        </button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <Loader2 size={16} className="spin" /> : 'Ir'}
        </button>
      </form>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="chip"
            style={{ padding: '5px 11px', fontSize: 11.5 }}
            onClick={() => runSearch(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {/* SEARCH RESULTS */}
      {searched ? (
        loading ? (
          <div style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)', fontSize: 13 }}>
            Buscando no seu MySQL e nas APIs públicas…
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {searchMeta && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 10px',
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                }}
              >
                <span>
                  {searchMeta.fetchedOnlineCount > 0
                    ? `⚡ ${searchMeta.fetchedOnlineCount} novo(s) salvo(s) no MySQL`
                    : `⚡ Direto do cache MySQL (${searchMeta.fromLocalCount})`}
                </span>
                {searchMeta.fetchedOnlineCount === 0 && (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: '2px 7px', fontSize: 11, color: 'var(--accent-amber)' }}
                    onClick={() => runSearch(query, true)}
                  >
                    Buscar mais nas APIs
                  </button>
                )}
              </div>
            )}

            {results.map((book) => (
              <article
                key={book.id}
                onClick={() => openDetailsForResult(book)}
                className="surface-card"
                style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer' }}
              >
                <div style={{ width: 54, flexShrink: 0 }}>
                  <BookCover
                    book={{
                      id: book.id,
                      title: book.title,
                      author: book.author,
                      pages: book.pages,
                      year: book.year,
                      publisher: book.publisher,
                      genres: book.genres,
                      synopsis: book.synopsis,
                      coverUrl: book.coverUrl,
                      spineColor: book.spineColor,
                      spineAccent: book.spineAccent,
                      spineTextColor: book.spineTextColor,
                      coverSecondary: book.coverSecondary,
                      coverMotif: book.coverMotif,
                    }}
                    size="xs"
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="serif" style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.18 }}>
                    {book.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {book.author}
                  </div>
                  {book.synopsis && (
                    <div
                      style={{
                        fontSize: 11.5,
                        color: 'var(--text-muted)',
                        marginTop: 4,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {book.synopsis}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 5, marginTop: 6, flexWrap: 'wrap' }}>
                    <span className="tag-badge amber" style={{ fontSize: 10 }}>
                      {SOURCE_LABELS[book.source]}
                    </span>
                    <span className="tag-badge mono" style={{ fontSize: 10 }}>
                      {book.pages} pág.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 34, height: 34, flexShrink: 0, color: 'var(--accent-amber)' }}
                  disabled={busyId === `add-${book.id}`}
                  onClick={(e) => handleQuickAddResult(e, book)}
                  title="Adicionar rápido na fila"
                >
                  {busyId === `add-${book.id}` ? <Loader2 size={14} className="spin" /> : <Plus size={16} />}
                </button>
              </article>
            ))}

            {results.length === 0 && (
              <div className="surface-card" style={{ textAlign: 'center', padding: 26 }}>
                Nenhum livro encontrado para “{query}”.
              </div>
            )}
          </div>
        )
      ) : (
        /* DISCOVERY SHOWCASE */
        <div>
          <div className="section-header" style={{ marginTop: 6 }}>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <TrendingUp size={17} color="var(--accent-amber)" /> Em alta na comunidade
            </h2>
            <span className="section-subtitle">toque p/ resenhas</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 10,
            }}
          >
            {trending.slice(0, 10).map((b) => (
              <button
                key={b.id}
                type="button"
                className="surface-card"
                onClick={() => onOpenBook(b.id)}
                style={{
                  padding: 10,
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  cursor: 'pointer',
                  minWidth: 0,
                  width: '100%',
                  overflow: 'hidden',
                }}
              >
                <BookCover
                  book={{
                    id: b.id,
                    title: b.title,
                    author: b.author,
                    pages: b.pages,
                    year: b.year,
                    publisher: b.publisher,
                    genres: b.genres,
                    synopsis: b.synopsis,
                    coverUrl: b.coverUrl,
                    spineColor: b.spineColor,
                    spineAccent: b.spineAccent,
                    spineTextColor: b.spineTextColor,
                    coverSecondary: b.coverSecondary,
                    coverMotif: b.coverMotif,
                  }}
                  size="sm"
                />
                <div style={{ minWidth: 0, width: '100%' }}>
                  <div
                    className="serif"
                    style={{
                      fontSize: 13.5,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {b.title}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {b.author}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 5, fontSize: 10.5, gap: 4 }}>
                    <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--accent-amber)', fontWeight: 700, flexShrink: 0 }}>
                      <Star size={10} fill="var(--accent-amber)" color="var(--accent-amber)" />
                      {b.averageRating ? b.averageRating.toFixed(1) : '—'}
                    </span>
                    <span style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {b.reviewsCount > 0
                        ? `${b.reviewsCount} ${b.reviewsCount === 1 ? 'resenha' : 'resenhas'}`
                        : `${b.readersCount} ${b.readersCount === 1 ? 'leitor' : 'leitores'}`}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {trending.length === 0 && (
            <div className="surface-card" style={{ textAlign: 'center', padding: 26 }}>
              <Sparkles size={20} color="var(--accent-amber)" />
              <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Busque seu primeiro livro acima para popular a comunidade.
              </p>
            </div>
          )}
        </div>
      )}

      {scannerOpen && (
        <BarcodeScannerModal
          onClose={() => setScannerOpen(false)}
          onDetected={(isbn) => {
            setScannerOpen(false);
            onToast(`ISBN detectado: ${isbn}`);
            runSearch(isbn);
          }}
        />
      )}

      {manualOpen && (
        <ManualWorkSheet
          onSave={onQuickAdd}
          onClose={() => setManualOpen(false)}
          onToast={onToast}
        />
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { BookPlus, Camera, Loader2, Search, X } from './icons';
import type {
  AddBookPayload,
  BookSearchResult,
  ReadingStatus,
} from '@mariposa/shared';
import { getCoverProxyUrl, searchBooks } from '../lib/api';
import { extractSpineColorsFromCover } from '../lib/colorExtract';
import { BarcodeScannerModal } from './BarcodeScannerModal';

interface SearchAddSheetProps {
  onClose: () => void;
  onAddBook: (payload: AddBookPayload) => Promise<void>;
  onToast: (msg: string) => void;
}

const SUGGESTIONS = [
  'O Hobbit',
  'Jantar Secreto',
  'Véspera',
  '9786580309313',
  'A Cabeça do Santo',
  'Saboroso Cadáver',
];

const SOURCE_LABELS: Record<BookSearchResult['source'], string> = {
  local: 'Já no acervo',
  brasilapi: 'BrasilAPI',
  apple: 'Apple Books',
  google: 'Google Books',
  openlibrary: 'Open Library',
  hybrid: 'BrasilAPI + Google',
};

export const SearchAddSheet: React.FC<SearchAddSheetProps> = ({
  onClose,
  onAddBook,
  onToast,
}) => {
  const [mode, setMode] = useState<'search' | 'manual'>('search');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<ReadingStatus>('want_to_read');
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [searchMeta, setSearchMeta] = useState<{ fromLocalCount: number; fetchedOnlineCount: number } | null>(null);
  const [searched, setSearched] = useState(false);

  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthor, setManualAuthor] = useState('');
  const [manualPages, setManualPages] = useState('280');
  const [manualPublisher, setManualPublisher] = useState('');
  const [manualCover, setManualCover] = useState('');
  const [manualIsbn, setManualIsbn] = useState('');

  const runSearch = async (term: string, fresh = false) => {
    const clean = term.trim();
    if (clean.length < 2) return;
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
      setResults([]);
      setSearchMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectResult = async (book: BookSearchResult) => {
    setAddingId(book.id);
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

      await onAddBook({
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
        status,
      });
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Não foi possível adicionar.');
    } finally {
      setAddingId(null);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim() || !manualAuthor.trim()) {
      onToast('Preencha título e autor.');
      return;
    }
    setAddingId('manual');
    try {
      await onAddBook({
        title: manualTitle.trim(),
        author: manualAuthor.trim(),
        pages: Math.max(1, Number(manualPages) || 250),
        publisher: manualPublisher.trim() || 'Independente',
        coverUrl: manualCover.trim() || undefined,
        isbn13:
          manualIsbn.replace(/\D/g, '').length === 13
            ? manualIsbn.replace(/\D/g, '')
            : undefined,
        status,
        externalSource: 'manual',
      });
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Falha ao cadastrar livro.');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet-panel full" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 className="serif" style={{ margin: 0, fontSize: 20 }}>
              Adicionar livro
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              BrasilAPI ISBN + Google Books + Open Library
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
          <button
            type="button"
            className={`chip ${mode === 'search' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => setMode('search')}
          >
            Buscar nas APIs
          </button>
          <button
            type="button"
            className={`chip ${mode === 'manual' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => setMode('manual')}
          >
            Cadastro manual
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)', marginRight: 2 }}>Salvar em:</span>
          {(
            [
              { value: 'reading', label: 'Lendo' },
              { value: 'want_to_read', label: 'Fila / TBR' },
              { value: 'read', label: 'Lido' },
            ] as { value: ReadingStatus; label: string }[]
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatus(opt.value)}
              className={`tag-badge ${status === opt.value ? 'amber' : ''}`}
              style={{
                border: status === opt.value ? '1px solid var(--accent-amber)' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
                padding: '5px 10px',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {mode === 'search' ? (
          <>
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
                  placeholder="Título, autor ou ISBN"
                  style={{
                    width: '100%',
                    padding: '11px 12px 11px 36px',
                    borderRadius: 14,
                    border: '1px solid var(--border-strong)',
                    background: 'var(--bg-elevated)',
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
                aria-label="Escanear código de barras"
              >
                <Camera size={18} color="var(--accent-amber)" />
              </button>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? <Loader2 size={16} className="spin" /> : 'Buscar'}
              </button>
            </form>

            <div className="chip-row" style={{ marginBottom: 12 }}>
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

            {loading && (
              <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--text-secondary)', fontSize: 13 }}>
                Consultando BrasilAPI, Google Books e Open Library…
              </div>
            )}

            {!loading && searched && results.length === 0 && (
              <div className="surface-card" style={{ textAlign: 'center', padding: 24 }}>
                <p style={{ margin: 0, fontSize: 13.5 }}>Nenhum resultado encontrado para “{query}”.</p>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    setManualTitle(query);
                    setMode('manual');
                  }}
                >
                  Cadastrar manualmente
                </button>
              </div>
            )}

            {!loading && results.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 16 }}>
                {searchMeta && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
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
                        : `⚡ Resposta direta do cache MySQL (${searchMeta.fromLocalCount})`}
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
                {results.map((book) => {
                  const proxied = getCoverProxyUrl(book.coverUrl);
                  return (
                    <article
                      key={book.id}
                      className="surface-card"
                      style={{ padding: 11, display: 'flex', gap: 11, alignItems: 'center' }}
                    >
                      <div
                        style={{
                          width: 48,
                          height: 72,
                          borderRadius: 6,
                          overflow: 'hidden',
                          background: book.spineColor,
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: book.spineTextColor,
                          fontSize: 9,
                          padding: 4,
                          textAlign: 'center',
                        }}
                      >
                        {proxied ? (
                          <img
                            src={proxied}
                            alt={book.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <span className="serif">{book.title.slice(0, 18)}</span>
                        )}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.2 }}>
                          {book.title}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {book.author}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 5 }}>
                          <span className="tag-badge amber" style={{ fontSize: 10 }}>
                            {SOURCE_LABELS[book.source]}
                          </span>
                          <span className="tag-badge mono" style={{ fontSize: 10 }}>
                            {book.pages} pág.
                          </span>
                          {book.isbn13 && (
                            <span className="tag-badge mono" style={{ fontSize: 10 }}>
                              {book.isbn13}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '7px 11px', minHeight: 34, fontSize: 12, flexShrink: 0 }}
                        disabled={addingId === book.id}
                        onClick={() => handleSelectResult(book)}
                      >
                        {addingId === book.id ? (
                          <Loader2 size={14} className="spin" />
                        ) : (
                          <>
                            <BookPlus size={14} /> Add
                          </>
                        )}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="textarea-mariposa"
              style={{ minHeight: 42, resize: 'none' }}
              placeholder="Título do livro *"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
            />
            <input
              className="textarea-mariposa"
              style={{ minHeight: 42, resize: 'none' }}
              placeholder="Autor(a) *"
              value={manualAuthor}
              onChange={(e) => setManualAuthor(e.target.value)}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input
                className="textarea-mariposa"
                style={{ minHeight: 42, resize: 'none' }}
                placeholder="Páginas"
                type="number"
                value={manualPages}
                onChange={(e) => setManualPages(e.target.value)}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 42, resize: 'none' }}
                placeholder="ISBN-13 (opcional)"
                value={manualIsbn}
                onChange={(e) => setManualIsbn(e.target.value)}
              />
            </div>
            <input
              className="textarea-mariposa"
              style={{ minHeight: 42, resize: 'none' }}
              placeholder="Editora (opcional)"
              value={manualPublisher}
              onChange={(e) => setManualPublisher(e.target.value)}
            />
            <input
              className="textarea-mariposa"
              style={{ minHeight: 42, resize: 'none' }}
              placeholder="URL da capa (Google/Open Library/Amazon)"
              value={manualCover}
              onChange={(e) => setManualCover(e.target.value)}
            />
            <button type="submit" className="btn-primary" disabled={addingId === 'manual'}>
              <BookPlus size={15} /> Salvar na estante
            </button>
          </form>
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
      </div>
    </div>
  );
};

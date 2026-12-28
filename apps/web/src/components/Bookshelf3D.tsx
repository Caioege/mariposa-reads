import React, { useState } from 'react';
import { computeSpineMetrics } from '@mariposa/design-tokens';
import type { UserBook } from '@mariposa/shared';
import { getCoverProxyUrl } from '../lib/api';
import { BookCover } from './BookCover';
import { StarRating } from './StarRating';
import { ShelfBookend } from './ShelfBookend';

interface Bookshelf3DProps {
  books: UserBook[];
  viewMode: 'spines' | 'covers';
  singleRow?: boolean;
  bookendTheme?: string;
  onSelectBook: (item: UserBook) => void;
}

function chunkBooks<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

function shortAuthor(author: string): string {
  const parts = author.trim().split(/\s+/);
  return parts[parts.length - 1] ?? author;
}

export const Bookshelf3D: React.FC<Bookshelf3DProps> = ({
  books,
  viewMode,
  singleRow = false,
  bookendTheme = 'none',
  onSelectBook,
}) => {
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({});

  if (books.length === 0) {
    return (
      <div
        className="surface-card"
        style={{ textAlign: 'center', padding: '32px 18px', marginTop: 12 }}
      >
        <p className="serif" style={{ margin: 0, fontSize: 18 }}>
          Sua estante ainda está silenciosa.
        </p>
        <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
          Escolha outra prateleira ou busque novos livros na aba Explorar.
        </p>
      </div>
    );
  }

  if (viewMode === 'covers') {
    return (
      <div className="covers-grid">
        {books.map((item) => (
          <button
            key={item.id}
            type="button"
            className="cover-grid-card"
            onClick={() => onSelectBook(item)}
          >
            <BookCover book={item.book} size="sm" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {item.book.title}
              </span>
              {item.rating ? (
                <StarRating value={item.rating} size={10} />
              ) : (
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  {item.status === 'reading'
                    ? `${Math.round((item.currentPage / item.book.pages) * 100)}% lido`
                    : `${item.book.pages} pág.`}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>
    );
  }

  const hasBookend = Boolean(bookendTheme && bookendTheme !== 'none');
  const shelves = singleRow ? [books] : chunkBooks(books, hasBookend ? 6 : 7);

  return (
    <div className="shelf-stack">
      {shelves.map((rowBooks, shelfIndex) => (
        <div key={shelfIndex} className="shelf-unit">
          <div className={`shelf-books-row ${hasBookend ? 'with-bookends' : ''}`}>
            {hasBookend && <ShelfBookend theme={bookendTheme} side="left" />}
            {rowBooks.map((item, idx) => {
              const metrics = computeSpineMetrics(item.book.pages, item.book.id);
              const rawProxied = getCoverProxyUrl(item.book.coverUrl);
              const proxiedCover = rawProxied && !failedUrls[rawProxied] ? rawProxied : undefined;
              const isLastOnPartialShelf =
                !hasBookend &&
                shelfIndex === shelves.length - 1 &&
                idx === rowBooks.length - 1 &&
                rowBooks.length <= 6 &&
                rowBooks.length >= 2;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`book-spine ${isLastOnPartialShelf ? 'tilted' : ''} ${
                    proxiedCover ? 'has-real-cover' : ''
                  }`}
                  onClick={() => onSelectBook(item)}
                  aria-label={`${item.book.title}, de ${item.book.author}`}
                  title={`${item.book.title} • ${item.book.pages} pág.`}
                  style={{
                    width: Math.max(metrics.width, proxiedCover ? 34 : metrics.width),
                    height: metrics.height,
                    background: `linear-gradient(90deg, ${item.book.coverSecondary} 0%, ${item.book.spineColor} 28%, ${item.book.spineColor} 78%, ${item.book.coverSecondary} 100%)`,
                    color: proxiedCover ? '#FAF5EE' : item.book.spineTextColor,
                  }}
                >
                  {/* Arte real da capa refletida na lombada */}
                  {proxiedCover && (
                    <>
                      <span
                        className="spine-cover-bg"
                        style={{ backgroundImage: `url("${proxiedCover}")` }}
                      />
                      <span className="spine-cover-scrim" />
                    </>
                  )}

                  {item.isFavorite && <span className="spine-ribbon" />}
                  {item.status === 'reading' && !item.isFavorite && (
                    <span className="spine-reading-dot" />
                  )}

                  <span
                    className="spine-band"
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      background: item.book.spineAccent,
                      opacity: metrics.bandPattern === 'minimal' ? 0.35 : 0.78,
                    }}
                  />

                  <span
                    className="spine-title"
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      fontSize: metrics.width >= 42 ? 12 : 10.5,
                      textShadow: proxiedCover ? '0 1px 4px rgba(0,0,0,0.92)' : undefined,
                    }}
                  >
                    {item.book.title}
                  </span>

                  {/* Miniatura da capa real embutida na base da lombada */}
                  {proxiedCover ? (
                    <span className="spine-mini-cover">
                      <img
                        src={proxiedCover}
                        alt=""
                        loading="lazy"
                        onError={() =>
                          setFailedUrls((prev) =>
                            prev[proxiedCover] ? prev : { ...prev, [proxiedCover]: true },
                          )
                        }
                      />
                    </span>
                  ) : (
                    <span
                      className="spine-author"
                      style={{ position: 'relative', zIndex: 2, color: item.book.spineAccent }}
                    >
                      {shortAuthor(item.book.author)}
                    </span>
                  )}

                  <span
                    className="spine-band"
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      background: item.book.spineAccent,
                      opacity: metrics.bandPattern === 'framed' ? 0.85 : 0.45,
                      marginTop: 3,
                    }}
                  />
                </button>
              );
            })}
            {hasBookend && <ShelfBookend theme={bookendTheme} side="right" />}
          </div>
          <div className="shelf-plank-top" />
          <div className="shelf-plank-front" />
        </div>
      ))}
    </div>
  );
};

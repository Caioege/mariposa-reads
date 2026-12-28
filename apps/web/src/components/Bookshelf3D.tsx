import React from 'react';
import { computeSpineMetrics } from '@mariposa/design-tokens';
import type { UserBook } from '@mariposa/shared';
import { BookCover } from './BookCover';
import { StarRating } from './StarRating';

interface Bookshelf3DProps {
  books: UserBook[];
  viewMode: 'spines' | 'covers';
  singleRow?: boolean;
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
  onSelectBook,
}) => {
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
          Escolha outra prateleira ou importe seus livros do Skoob / Goodreads.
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

  // No modo andar único (singleRow), mantém tudo na mesma ripa horizontal rolável
  const shelves = singleRow ? [books] : chunkBooks(books, 7);

  return (
    <div className="shelf-stack">
      {shelves.map((rowBooks, shelfIndex) => (
        <div key={shelfIndex} className="shelf-unit">
          <div className="shelf-books-row">
            {rowBooks.map((item, idx) => {
              const metrics = computeSpineMetrics(item.book.pages, item.book.id);
              const isLastOnPartialShelf =
                shelfIndex === shelves.length - 1 &&
                idx === rowBooks.length - 1 &&
                rowBooks.length <= 6 &&
                rowBooks.length >= 2;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`book-spine ${isLastOnPartialShelf ? 'tilted' : ''}`}
                  onClick={() => onSelectBook(item)}
                  aria-label={`${item.book.title}, de ${item.book.author}`}
                  title={`${item.book.title} • ${item.book.pages} pág.`}
                  style={{
                    width: metrics.width,
                    height: metrics.height,
                    background: `linear-gradient(90deg, ${item.book.coverSecondary} 0%, ${item.book.spineColor} 28%, ${item.book.spineColor} 78%, ${item.book.coverSecondary} 100%)`,
                    color: item.book.spineTextColor,
                  }}
                >
                  {item.isFavorite && <span className="spine-ribbon" />}
                  {item.status === 'reading' && !item.isFavorite && (
                    <span className="spine-reading-dot" />
                  )}

                  {/* Faixas superiores */}
                  <span
                    className="spine-band"
                    style={{
                      background: item.book.spineAccent,
                      opacity: metrics.bandPattern === 'minimal' ? 0.3 : 0.72,
                    }}
                  />
                  {metrics.bandPattern === 'double' && (
                    <span
                      className="spine-band"
                      style={{
                        background: item.book.spineAccent,
                        marginTop: 3,
                        height: 1,
                        opacity: 0.48,
                      }}
                    />
                  )}

                  <span
                    className="spine-title"
                    style={{
                      fontSize: metrics.width >= 42 ? 12 : 10.5,
                    }}
                  >
                    {item.book.title}
                  </span>

                  <span
                    className="spine-author"
                    style={{ color: item.book.spineAccent }}
                  >
                    {shortAuthor(item.book.author)}
                  </span>

                  <span
                    className="spine-band"
                    style={{
                      background: item.book.spineAccent,
                      opacity: metrics.bandPattern === 'framed' ? 0.85 : 0.45,
                      marginTop: 3,
                    }}
                  />
                </button>
              );
            })}
          </div>
          <div className="shelf-plank-top" />
          <div className="shelf-plank-front" />
        </div>
      ))}
    </div>
  );
};

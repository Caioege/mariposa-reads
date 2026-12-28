import React, { useEffect, useState } from 'react';
import type { Book } from '@mariposa/shared';
import { getCoverProxyUrl } from '../lib/api';

interface BookCoverProps {
  book: Book;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  xs: { title: 9.5, author: 7, padding: 6 },
  sm: { title: 11.5, author: 8, padding: 9 },
  md: { title: 14, author: 9.5, padding: 12 },
  lg: { title: 17, author: 11, padding: 14 },
};

function renderMotif(book: Book) {
  const accent = book.spineAccent;
  switch (book.coverMotif) {
    case 'sunburst':
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.28 }}>
          <circle cx="60" cy="82" r="24" fill={accent} />
          <path d="M60 18v26M22 46l18 18M98 46L80 64M12 82h20M88 82h20" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.26 }}>
          <path d="M0 78 Q30 62 60 78 T120 78 V120 H0 Z" fill={accent} />
          <path d="M0 94 Q30 78 60 94 T120 94 V120 H0 Z" fill={accent} opacity="0.55" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.3 }}>
          <circle cx="72" cy="70" r="24" fill={accent} />
          <circle cx="82" cy="64" r="20" fill={book.spineColor} />
          <circle cx="30" cy="48" r="2" fill={accent} />
          <circle cx="46" cy="96" r="1.8" fill={accent} />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.26 }}>
          <path d="M26 120 V68 A34 34 0 0 1 94 68 V120" fill="none" stroke={accent} strokeWidth="3" />
          <path d="M40 120 V72 A20 20 0 0 1 80 72 V120" fill={accent} opacity="0.45" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.28 }}>
          <polygon points="60,40 94,74 60,108 26,74" fill="none" stroke={accent} strokeWidth="2.5" />
          <circle cx="60" cy="74" r="10" fill={accent} />
        </svg>
      );
    case 'botanical':
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.28 }}>
          <path d="M60 116 C60 80 56 64 60 44" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="44" cy="76" rx="14" ry="7" transform="rotate(-28 44 76)" fill={accent} />
          <ellipse cx="76" cy="64" rx="14" ry="7" transform="rotate(28 76 64)" fill={accent} />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.22 }}>
          <path d="M24 62h72M24 82h72M24 102h72M44 48v64M76 48v64" stroke={accent} strokeWidth="2" />
          <circle cx="60" cy="72" r="14" fill={accent} opacity="0.65" />
        </svg>
      );
    case 'horizon':
    default:
      return (
        <svg viewBox="0 0 120 120" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.3 }}>
          <circle cx="60" cy="74" r="18" fill={accent} />
          <path d="M0 90 L38 72 L72 86 L120 68 V120 H0 Z" fill={book.coverSecondary} />
          <path d="M0 98 L46 84 L92 98 L120 88 V120 H0 Z" fill={accent} opacity="0.45" />
        </svg>
      );
  }
}

export const BookCover: React.FC<BookCoverProps> = ({ book, size = 'md', className }) => {
  const cfg = SIZES[size];
  const lastAuthorWord = book.author.split(' ').slice(-1)[0];
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [book.coverUrl]);

  const proxiedUrl = !imgFailed ? getCoverProxyUrl(book.coverUrl) : undefined;

  if (proxiedUrl) {
    return (
      <div
        className={`editorial-cover ${className ?? ''}`}
        style={{
          background: book.coverSecondary,
          position: 'relative',
        }}
      >
        <img
          src={proxiedUrl}
          alt={`Capa de ${book.title}`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 4,
            background: 'linear-gradient(90deg, rgba(255,255,255,0.28), rgba(0,0,0,0.08))',
            pointerEvents: 'none',
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`editorial-cover ${className ?? ''}`}
      style={{
        background: `linear-gradient(155deg, ${book.spineColor} 0%, ${book.coverSecondary} 100%)`,
        color: book.spineTextColor,
        padding: cfg.padding,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {renderMotif(book)}

      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          background: 'rgba(255,255,255,0.14)',
        }}
      />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <div
          className="serif"
          style={{
            fontSize: cfg.title,
            fontWeight: 600,
            lineHeight: 1.08,
            letterSpacing: '-0.02em',
            display: '-webkit-box',
            WebkitLineClamp: size === 'xs' ? 3 : 4,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {book.title}
        </div>
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 4,
        }}
      >
        <span
          style={{
            fontSize: cfg.author,
            fontWeight: 700,
            letterSpacing: '0.07em',
            textTransform: 'uppercase',
            opacity: 0.86,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {size === 'xs' ? lastAuthorWord : book.author}
        </span>
      </div>
    </div>
  );
};

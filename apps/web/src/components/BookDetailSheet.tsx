import React, { useState } from 'react';
import {
  BookOpen,
  Heart,
  Share2,
  X,
  Quote,
  Sparkles,
  Check,
} from 'lucide-react';
import type { ReadingStatus, UserBook } from '@mariposa/shared';
import { BookCover } from './BookCover';
import { StarRating } from './StarRating';

interface BookDetailSheetProps {
  item: UserBook;
  onClose: () => void;
  onUpdate: (updated: UserBook) => void;
  onCreateCard: (item: UserBook) => void;
}

const STATUS_OPTIONS: { value: ReadingStatus; label: string }[] = [
  { value: 'want_to_read', label: 'Na fila' },
  { value: 'reading', label: 'Lendo' },
  { value: 'read', label: 'Lido' },
  { value: 'dnf', label: 'Larguei' },
];

export const BookDetailSheet: React.FC<BookDetailSheetProps> = ({
  item,
  onClose,
  onUpdate,
  onCreateCard,
}) => {
  const [noteInput, setNoteInput] = useState('');
  const pct = Math.min(100, Math.round((item.currentPage / item.book.pages) * 100));

  const setStatus = (status: ReadingStatus) => {
    const nextPage = status === 'read' ? item.book.pages : item.currentPage;
    onUpdate({
      ...item,
      status,
      currentPage: nextPage,
      readCount: status === 'read' && item.readCount === 0 ? 1 : item.readCount,
      finishedAt:
        status === 'read' && !item.finishedAt
          ? new Date().toISOString().slice(0, 10)
          : item.finishedAt,
    });
  };

  const bumpPage = (delta: number) => {
    const nextPage = Math.max(0, Math.min(item.book.pages, item.currentPage + delta));
    const nextStatus =
      nextPage >= item.book.pages ? 'read' : nextPage > 0 ? 'reading' : item.status;
    onUpdate({ ...item, currentPage: nextPage, status: nextStatus });
  };

  const addNote = () => {
    const text = noteInput.trim();
    if (!text) return;
    onUpdate({
      ...item,
      quote: item.quote ?? text,
      notes: [
        {
          id: `note-${Date.now()}`,
          text,
          page: item.currentPage > 0 ? item.currentPage : undefined,
          isQuote: true,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...item.notes,
      ],
    });
    setNoteInput('');
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        {/* Header */}
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <div style={{ width: 92, flexShrink: 0 }}>
            <BookCover book={item.book} size="sm" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <h2
                className="serif"
                style={{ margin: 0, fontSize: 20, lineHeight: 1.12, letterSpacing: '-0.02em' }}
              >
                {item.book.title}
              </h2>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32, flexShrink: 0 }}
                onClick={onClose}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: '4px 0 8px', fontSize: 13, color: 'var(--text-secondary)' }}>
              {item.book.author}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <span className="tag-badge mono">{item.book.pages} pág.</span>
              <span className="tag-badge">{item.book.publisher}</span>
              <span className="tag-badge">{item.book.year}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{
                  padding: '6px 11px',
                  minHeight: 32,
                  fontSize: 12,
                  borderColor: item.isFavorite ? 'var(--accent-terracotta)' : undefined,
                  color: item.isFavorite ? 'var(--accent-terracotta)' : undefined,
                }}
                onClick={() => onUpdate({ ...item, isFavorite: !item.isFavorite })}
              >
                <Heart
                  size={14}
                  fill={item.isFavorite ? 'currentColor' : 'none'}
                />
                {item.isFavorite ? 'Favorito' : 'Favoritar'}
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '6px 12px', minHeight: 32, fontSize: 12 }}
                onClick={() => onCreateCard(item)}
              >
                <Share2 size={14} />
                Criar Card
              </button>
            </div>
          </div>
        </div>

        {/* Status selector */}
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
            Prateleira / Status
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {STATUS_OPTIONS.map((opt) => {
              const active = item.status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  style={{
                    border: `1px solid ${active ? 'transparent' : 'var(--border-subtle)'}`,
                    borderRadius: 12,
                    padding: '8px 6px',
                    fontSize: 12,
                    fontWeight: 600,
                    background: active ? 'var(--accent-amber)' : 'var(--bg-elevated)',
                    color: active ? 'var(--accent-amber-contrast)' : 'var(--text-secondary)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Progress slider */}
        <div
          style={{
            marginTop: 16,
            padding: 13,
            borderRadius: 16,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
              <BookOpen size={14} color="var(--accent-amber)" />
              Progresso
            </span>
            <span className="mono" style={{ fontSize: 12, color: 'var(--accent-amber)', fontWeight: 600 }}>
              {item.currentPage}/{item.book.pages} ({pct}%)
            </span>
          </div>
          <input
            type="range"
            className="mariposa-range"
            min={0}
            max={item.book.pages}
            value={item.currentPage}
            onChange={(e) => {
              const next = Number(e.target.value);
              onUpdate({
                ...item,
                currentPage: next,
                status: next >= item.book.pages ? 'read' : next > 0 ? 'reading' : 'want_to_read',
              });
            }}
          />
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {[10, 25, 50].map((inc) => (
              <button
                key={inc}
                type="button"
                className="btn-secondary"
                style={{ flex: 1, minHeight: 32, fontSize: 11.5 }}
                onClick={() => bumpPage(inc)}
              >
                +{inc} pág.
              </button>
            ))}
            <button
              type="button"
              className="btn-secondary"
              style={{ flex: 1, minHeight: 32, fontSize: 11.5, color: 'var(--accent-sage)' }}
              onClick={() => setStatus('read')}
            >
              <Check size={13} />
              Terminei
            </button>
          </div>
        </div>

        {/* Rating */}
        <div
          style={{
            marginTop: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 13px',
            borderRadius: 14,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontSize: 12.5, fontWeight: 600 }}>Sua avaliação (meia-estrela)</span>
          <StarRating
            value={item.rating}
            onChange={(rating) => onUpdate({ ...item, rating: rating || null })}
            size={20}
          />
        </div>

        {/* Synopsis */}
        <p style={{ margin: '16px 0 0', fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
          {item.book.synopsis}
        </p>

        {/* Quote highlight */}
        {item.quote && (
          <div
            style={{
              marginTop: 14,
              padding: 13,
              borderRadius: 14,
              borderLeft: '3px solid var(--accent-iris)',
              background: 'var(--accent-iris-soft)',
            }}
          >
            <Quote size={14} color="var(--accent-iris)" style={{ marginBottom: 4 }} />
            <p className="serif" style={{ margin: 0, fontSize: 14, fontStyle: 'italic', lineHeight: 1.45 }}>
              “{item.quote}”
            </p>
          </div>
        )}

        {/* Quick quote / note */}
        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
            Salvar citação ou nota rápida
          </div>
          <textarea
            className="textarea-mariposa"
            placeholder="Um trecho que te marcou ou impressão sem spoiler..."
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            style={{ marginTop: 8, width: '100%' }}
            onClick={addNote}
          >
            <Sparkles size={14} color="var(--accent-amber)" />
            Guardar no diário
          </button>
        </div>

        {item.notes.length > 0 && (
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {item.notes.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, color: 'var(--text-muted)', fontSize: 11 }}>
                  <span>{n.isQuote ? 'Citação' : 'Nota'}</span>
                  <span className="mono">{n.page ? `pág. ${n.page}` : n.createdAt}</span>
                </div>
                <div>{n.text}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

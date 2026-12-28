import React, { useState } from 'react';
import {
  BookOpen,
  Heart,
  Share2,
  X,
  Quote,
  Sparkles,
  Check,
  Palette,
  Trash2,
  Lock,
  Timer,
  HeartHandshake,
  Star,
} from 'lucide-react';
import type {
  BookFormat,
  CustomShelf,
  ReadingStatus,
  UpdateUserBookPayload,
  UserBook,
} from '@mariposa/shared';
import { BookCover } from './BookCover';
import { StarRating } from './StarRating';

interface BookDetailSheetProps {
  item: UserBook;
  shelves: CustomShelf[];
  onClose: () => void;
  onPatch: (userBookId: string, patch: UpdateUserBookPayload) => Promise<void>;
  onAddNote: (
    userBookId: string,
    payload: { content: string; page?: number; isQuote?: boolean; spoilerPage?: number },
  ) => Promise<void>;
  onToggleShelf: (shelfId: string, userBookId: string) => Promise<void>;
  onStartBuddyRead: (bookId: string) => Promise<void>;
  onOpenTimer: (item: UserBook) => void;
  onDelete: (userBookId: string) => Promise<void>;
  onCreateCard: (item: UserBook) => void;
}

const STATUS_OPTIONS: { value: ReadingStatus; label: string }[] = [
  { value: 'want_to_read', label: 'Na fila' },
  { value: 'reading', label: 'Lendo' },
  { value: 'read', label: 'Lido' },
  { value: 'dnf', label: 'Larguei' },
];

const FORMAT_OPTIONS: { value: BookFormat; label: string }[] = [
  { value: 'physical', label: 'Físico' },
  { value: 'ebook', label: 'E-book' },
  { value: 'audiobook', label: 'Audio' },
];

const SPINE_SWATCHES = [
  '#8B3A2B',
  '#B56E2C',
  '#1E2D3D',
  '#2B5B4B',
  '#4A315A',
  '#C46C7B',
  '#2E6378',
  '#3A2E47',
  '#5B6250',
  '#9E322D',
];

export const BookDetailSheet: React.FC<BookDetailSheetProps> = ({
  item,
  shelves,
  onClose,
  onPatch,
  onAddNote,
  onToggleShelf,
  onStartBuddyRead,
  onOpenTimer,
  onDelete,
  onCreateCard,
}) => {
  const [noteInput, setNoteInput] = useState('');
  const [sealSpoiler, setSealSpoiler] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [coverDraft, setCoverDraft] = useState(item.book.coverUrl ?? '');
  const [sliderPage, setSliderPage] = useState(item.currentPage);

  const pct = Math.min(100, Math.round((sliderPage / item.book.pages) * 100));

  const setStatus = async (status: ReadingStatus) => {
    const nextPage = status === 'read' ? item.book.pages : sliderPage;
    setSliderPage(nextPage);
    await onPatch(item.id, {
      status,
      currentPage: nextPage,
      finishedAt:
        status === 'read' && !item.finishedAt
          ? new Date().toISOString().slice(0, 10)
          : undefined,
    });
  };

  const bumpPage = async (delta: number) => {
    const nextPage = Math.max(0, Math.min(item.book.pages, sliderPage + delta));
    setSliderPage(nextPage);
    const nextStatus: ReadingStatus =
      nextPage >= item.book.pages ? 'read' : nextPage > 0 ? 'reading' : item.status;
    await onPatch(item.id, { currentPage: nextPage, status: nextStatus });
  };

  const submitNote = async () => {
    const text = noteInput.trim();
    if (!text) return;
    await onAddNote(item.id, {
      content: text,
      page: sliderPage > 0 ? sliderPage : undefined,
      isQuote: !sealSpoiler,
      spoilerPage: sealSpoiler && sliderPage > 0 ? sliderPage : undefined,
    });
    setNoteInput('');
    setSealSpoiler(false);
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{
                  padding: '6px 10px',
                  minHeight: 32,
                  fontSize: 11.5,
                  borderColor: item.isFavorite ? 'var(--accent-terracotta)' : undefined,
                  color: item.isFavorite ? 'var(--accent-terracotta)' : undefined,
                }}
                onClick={() => onPatch(item.id, { isFavorite: !item.isFavorite })}
              >
                <Heart size={13} fill={item.isFavorite ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '6px 11px', minHeight: 32, fontSize: 11.5 }}
                onClick={() => onCreateCard(item)}
              >
                <Share2 size={13} /> Card
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 10px', minHeight: 32, fontSize: 11.5 }}
                onClick={() => onOpenTimer(item)}
                title="Abrir cronômetro Modo Abajur"
              >
                <Timer size={13} color="var(--accent-amber)" /> Timer
              </button>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={() => setShowCustomize((v) => !v)}
                title="Personalizar lombada e capa"
              >
                <Palette size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Customize spine & cover drawer */}
        {showCustomize && (
          <div
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 14,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 8 }}>
              Cor da lombada 3D
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {SPINE_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onPatch(item.id, { spineColor: hex })}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: hex,
                    border:
                      item.book.spineColor.toLowerCase() === hex.toLowerCase()
                        ? '2px solid var(--accent-amber)'
                        : '1px solid rgba(255,255,255,0.2)',
                  }}
                />
              ))}
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>
              URL da capa real (opcional)
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                value={coverDraft}
                onChange={(e) => setCoverDraft(e.target.value)}
                placeholder="https://books.google.com/..."
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-surface)',
                  fontSize: 12,
                }}
              />
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: 32, padding: '0 12px', fontSize: 12 }}
                onClick={async () => {
                  await onPatch(item.id, { coverUrl: coverDraft.trim() || null });
                  setShowCustomize(false);
                }}
              >
                Salvar
              </button>
            </div>
          </div>
        )}

        {/* Top 4 & Leitura a Dois actions */}
        <div
          style={{
            marginTop: 14,
            padding: '10px 12px',
            borderRadius: 14,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Star size={13} color="var(--accent-amber)" fill="var(--accent-amber)" />
              Posição no Top 4
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              {[1, 2, 3, 4].map((rank) => {
                const active = item.favoriteRank === rank;
                return (
                  <button
                    key={rank}
                    type="button"
                    onClick={() => onPatch(item.id, { favoriteRank: active ? null : rank })}
                    style={{
                      width: 28,
                      height: 26,
                      borderRadius: 8,
                      border: `1px solid ${active ? 'transparent' : 'var(--border-subtle)'}`,
                      background: active ? 'var(--accent-amber)' : 'var(--bg-surface)',
                      color: active ? 'var(--accent-amber-contrast)' : 'var(--text-secondary)',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    #{rank}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', minHeight: 34, fontSize: 12, color: 'var(--accent-iris)' }}
            onClick={() => onStartBuddyRead(item.bookId)}
          >
            <HeartHandshake size={14} /> Ler a Dois (iniciar com o casal)
          </button>
        </div>

        {/* Custom shelves assignment */}
        {shelves.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              Prateleiras customizadas
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {shelves.map((shelf) => {
                const inShelf = shelf.bookIds.includes(item.id);
                return (
                  <button
                    key={shelf.id}
                    type="button"
                    onClick={() => onToggleShelf(shelf.id, item.id)}
                    className={`tag-badge ${inShelf ? 'amber' : ''}`}
                    style={{
                      cursor: 'pointer',
                      border: inShelf ? '1px solid var(--accent-amber)' : '1px solid var(--border-subtle)',
                      padding: '5px 10px',
                    }}
                  >
                    {inShelf ? '✓ ' : '+ '}
                    {shelf.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Status & Format */}
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
            Status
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

          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onPatch(item.id, { format: opt.value })}
                className={`tag-badge ${item.format === opt.value ? 'iris' : ''}`}
                style={{
                  border: item.format === opt.value ? '1px solid var(--accent-iris)' : '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  padding: '5px 10px',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Progress slider */}
        <div
          style={{
            marginTop: 14,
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
              {sliderPage}/{item.book.pages} ({pct}%)
            </span>
          </div>
          <input
            type="range"
            className="mariposa-range"
            min={0}
            max={item.book.pages}
            value={sliderPage}
            onChange={(e) => setSliderPage(Number(e.target.value))}
            onMouseUp={() =>
              onPatch(item.id, {
                currentPage: sliderPage,
                status: sliderPage >= item.book.pages ? 'read' : sliderPage > 0 ? 'reading' : 'want_to_read',
              })
            }
            onTouchEnd={() =>
              onPatch(item.id, {
                currentPage: sliderPage,
                status: sliderPage >= item.book.pages ? 'read' : sliderPage > 0 ? 'reading' : 'want_to_read',
              })
            }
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
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 13px',
            borderRadius: 14,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontSize: 12.5, fontWeight: 600 }}>Avaliação</span>
          <StarRating
            value={item.rating}
            onChange={(rating) => onPatch(item.id, { rating: rating || null })}
            size={20}
          />
        </div>

        {item.book.synopsis && (
          <p style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
            {item.book.synopsis}
          </p>
        )}

        {item.quote && (
          <div
            style={{
              marginTop: 12,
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

        {/* Quick quote / spoiler-locked note */}
        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Citação ou nota no diário
            </span>
            <button
              type="button"
              onClick={() => setSealSpoiler((v) => !v)}
              className={`tag-badge ${sealSpoiler ? 'iris' : ''}`}
              style={{
                border: sealSpoiler ? '1px solid var(--accent-iris)' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
              }}
            >
              <Lock size={11} />
              {sealSpoiler ? `Selada até pág. ${sliderPage}` : 'Selar spoiler'}
            </button>
          </div>
          <textarea
            className="textarea-mariposa"
            placeholder="Um trecho marcante ou reação para a Leitura a Dois..."
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            style={{ marginTop: 8, width: '100%' }}
            onClick={submitNote}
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
                  <span>{n.isSpoiler ? '🔒 Nota selada' : n.isQuote ? 'Citação' : 'Nota'}</span>
                  <span className="mono">{n.page ? `pág. ${n.page}` : n.createdAt}</span>
                </div>
                <div>{n.text}</div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          className="btn-ghost"
          onClick={async () => {
            await onDelete(item.id);
            onClose();
          }}
          style={{
            marginTop: 16,
            width: '100%',
            justifyContent: 'center',
            color: 'var(--accent-terracotta)',
          }}
        >
          <Trash2 size={14} /> Remover da estante
        </button>
      </div>
    </div>
  );
};

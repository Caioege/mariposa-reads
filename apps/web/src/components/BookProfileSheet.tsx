import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  BookPlus,
  Check,
  Clock,
  Heart,
  HeartHandshake,
  Lock,
  Maximize2,
  MessageCircle,
  Palette,
  Quote,
  Send,
  Share2,
  Sparkles,
  Star,
  Timer,
  Trash2,
  X,
} from './icons';
import type {
  AddBookPayload,
  BookDetailsResponse,
  BookFormat,
  CustomShelf,
  ReadingStatus,
  ReviewCriteria,
  UpdateUserBookPayload,
  UserBook,
  UserProfile,
} from '@mariposa/shared';
import {
  addFeedComment,
  getBookDetails,
  getCoverProxyUrl,
  toggleFeedLike,
} from '../lib/api';
import { BookCover } from './BookCover';
import { StarRating } from './StarRating';
import { SpoilerBlock } from './SpoilerBlock';
import { UserAvatar } from './UserAvatar';
import { useSheetGesture } from '../lib/useSheetGesture';

interface BookProfileSheetProps {
  bookId: string;
  currentUser: UserProfile;
  shelves: CustomShelf[];
  onClose: () => void;
  onSelectOtherBook?: (bookId: string) => void;
  onAddBook: (payload: AddBookPayload) => Promise<void>;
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
  onToast: (msg: string) => void;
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
  '#8B3A2B', '#B56E2C', '#1E2D3D', '#2B5B4B', '#4A315A',
  '#C46C7B', '#2E6378', '#3A2E47', '#5B6250', '#9E322D',
];

const MOOD_OPTIONS = [
  'Emocionante', 'Poético', 'Viciante', 'Tenso',
  'Aconchegante', 'Reflexivo', 'Divertido', 'Sombrio',
];

const WORK_TYPE_LABELS: Record<string, string> = {
  fanfic: 'Fanfic',
  webnovel: 'Webnovel',
  comic: 'HQ / Mangá',
};

const CRITERIA_ITEMS: { key: keyof ReviewCriteria; label: string }[] = [
  { key: 'plot', label: 'Enredo' },
  { key: 'characters', label: 'Personagens' },
  { key: 'writing', label: 'Escrita' },
  { key: 'pace', label: 'Ritmo' },
];

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'agora';
  if (mins < 60) return `há ${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `há ${days}d`;
  return iso.slice(0, 10);
}

export const BookProfileSheet: React.FC<BookProfileSheetProps> = ({
  bookId,
  currentUser,
  shelves,
  onClose,
  onSelectOtherBook,
  onAddBook,
  onPatch,
  onAddNote,
  onToggleShelf,
  onStartBuddyRead,
  onOpenTimer,
  onDelete,
  onCreateCard,
  onToast,
}) => {
  const [details, setDetails] = useState<BookDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandSynopsis, setExpandSynopsis] = useState(false);
  const [activeSection, setActiveSection] = useState<'overview' | 'reviews' | 'history'>('overview');

  // Review editor
  const [reviewText, setReviewText] = useState('');
  const [reviewSpoiler, setReviewSpoiler] = useState(false);
  const [reviewCriteria, setReviewCriteria] = useState<ReviewCriteria>({});
  const [reviewMoods, setReviewMoods] = useState<string[]>([]);
  const [showDetailedCriteria, setShowDetailedCriteria] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [sealSpoiler, setSealSpoiler] = useState(false);
  const [sliderPage, setSliderPage] = useState(0);
  const [showCustomize, setShowCustomize] = useState(false);
  const [coverDraft, setCoverDraft] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openCommentsFor, setOpenCommentsFor] = useState<string | null>(null);
  const [coverExpanded, setCoverExpanded] = useState(false);
  const [lightboxImgFailed, setLightboxImgFailed] = useState(false);
  const [failedSeriesIds, setFailedSeriesIds] = useState<Record<string, true>>({});
  const gesture = useSheetGesture({ onClose, expandable: true });

  useEffect(() => {
    setCoverExpanded(false);
    setLightboxImgFailed(false);
    setFailedSeriesIds({});
  }, [bookId]);

  useEffect(() => {
    if (!coverExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCoverExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [coverExpanded]);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getBookDetails(bookId, currentUser.id);
      setDetails(data);
      setSliderPage(data.myUserBook?.currentPage ?? 0);
      setReviewText(data.myUserBook?.review ?? '');
      setReviewSpoiler(Boolean(data.myUserBook?.reviewHasSpoiler));
      setReviewCriteria(data.myUserBook?.reviewCriteria ?? {});
      setReviewMoods(data.myUserBook?.moods ?? []);
      setCoverDraft(data.book.coverUrl ?? '');
    } catch {
      onToast('Não foi possível abrir o cadastro deste livro.');
    } finally {
      setLoading(false);
    }
  }, [bookId, currentUser.id, onToast]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const myUb = details?.myUserBook ?? null;
  const book = details?.book ?? null;
  const proxiedCover = book ? getCoverProxyUrl(book.coverUrl) : undefined;

  const handleQuickAdd = async (status: ReadingStatus) => {
    if (!book) return;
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
      spineColor: book.spineColor,
      spineAccent: book.spineAccent,
      status,
    });
    await loadDetails();
  };

  const handlePatchAndRefresh = async (patch: UpdateUserBookPayload) => {
    if (!myUb) return;
    await onPatch(myUb.id, patch);
    await loadDetails();
  };

  const handleSaveReview = async () => {
    if (!myUb) {
      await handleQuickAdd('read');
      return;
    }
    const hasCriteria = Object.values(reviewCriteria).some((v) => typeof v === 'number' && v > 0);
    await handlePatchAndRefresh({
      review: reviewText.trim() || null,
      reviewHasSpoiler: reviewSpoiler,
      reviewCriteria: hasCriteria ? reviewCriteria : null,
      moods: reviewMoods,
    });
    onToast(reviewSpoiler ? 'Resenha publicada com aviso de spoiler!' : 'Resenha publicada!');
  };

  const handleSaveNote = async () => {
    if (!myUb || !noteInput.trim()) return;
    await onAddNote(myUb.id, {
      content: noteInput.trim(),
      page: sliderPage > 0 ? sliderPage : undefined,
      isQuote: !sealSpoiler,
      spoilerPage: sealSpoiler && sliderPage > 0 ? sliderPage : undefined,
    });
    setNoteInput('');
    setSealSpoiler(false);
    await loadDetails();
  };

  const handleLikeReview = async (reviewUbId: string) => {
    try {
      const res = await toggleFeedLike({
        userId: currentUser.id,
        targetType: 'REVIEW',
        targetId: reviewUbId,
      });
      setDetails((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          reviews: prev.reviews.map((r) =>
            r.userBookId === reviewUbId
              ? { ...r, likedByMe: res.liked, likesCount: res.likesCount }
              : r,
          ),
        };
      });
    } catch {
      onToast('Erro ao curtir resenha.');
    }
  };

  const handleSendComment = async (reviewUbId: string) => {
    const content = (commentDrafts[reviewUbId] ?? '').trim();
    if (!content) return;
    try {
      const created = await addFeedComment({
        userId: currentUser.id,
        targetType: 'REVIEW',
        targetId: reviewUbId,
        content,
        hasSpoiler: false,
      });
      setCommentDrafts((prev) => ({ ...prev, [reviewUbId]: '' }));
      setDetails((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          reviews: prev.reviews.map((r) =>
            r.userBookId === reviewUbId
              ? { ...r, comments: [...r.comments, created] }
              : r,
          ),
        };
      });
    } catch {
      onToast('Erro ao comentar.');
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div
        className={`sheet-panel sheet-expandable ${gesture.expanded ? 'expanded' : ''}`}
        onClick={(e) => e.stopPropagation()}
        onScroll={gesture.onBodyScroll}
        style={{ padding: 0, overflowX: 'hidden', ...gesture.sheetStyle }}
      >
        {loading || !details || !book ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)' }}>
            Abrindo cadastro completo do livro…
          </div>
        ) : (
          <div>
            {/* Immersive Header with blurred cover backdrop */}
            <div
              style={{
                position: 'relative',
                padding: '6px 18px 18px',
                overflow: 'hidden',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              {proxiedCover ? (
                <div
                  style={{
                    position: 'absolute',
                    inset: -16,
                    backgroundImage: `url("${proxiedCover}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    filter: 'blur(26px) saturate(1.2)',
                    opacity: 0.34,
                  }}
                />
              ) : (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: `radial-gradient(circle at 20% 20%, ${book.spineColor}, transparent 70%)`,
                    opacity: 0.45,
                  }}
                />
              )}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(15,13,20,0.45), var(--bg-surface) 98%)',
                }}
              />

              <div
                className="sheet-drag-zone"
                style={{ position: 'relative', zIndex: 2 }}
                {...gesture.handleProps}
              >
                <div className="sheet-handle" />
              </div>

              <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: 14 }}>
                <button
                  type="button"
                  className="cover-expand-btn"
                  onClick={() => setCoverExpanded(true)}
                  aria-label="Ver capa em tela cheia"
                  title="Toque para ampliar a capa"
                >
                  <BookCover book={book} size="sm" />
                  <span className="cover-expand-badge" aria-hidden="true">
                    <Maximize2 size={11} />
                  </span>
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <h2
                      className="serif"
                      style={{ margin: 0, fontSize: 21, lineHeight: 1.12, letterSpacing: '-0.02em' }}
                    >
                      {book.title}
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
                  <p style={{ margin: '4px 0 8px', fontSize: 13, color: 'var(--text-secondary)', fontWeight: 500 }}>
                    {book.author}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    <span className="tag-badge mono">{book.pages} pág.</span>
                    <span className="tag-badge">{book.year}</span>
                    <span className="tag-badge">{book.publisher}</span>
                    {book.workType && book.workType !== 'book' && (
                      <span className="tag-badge iris">{WORK_TYPE_LABELS[book.workType] ?? book.workType}</span>
                    )}
                    {book.seriesName && (
                      <span className="tag-badge amber">
                        {book.seriesName}
                        {book.seriesOrder !== undefined ? ` · #${book.seriesOrder}` : ''}
                      </span>
                    )}
                  </div>

                  {/* Community score badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                    <span
                      className="mono"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 14,
                        fontWeight: 700,
                        color: 'var(--accent-amber)',
                      }}
                    >
                      <Star size={14} fill="var(--accent-amber)" color="var(--accent-amber)" />
                      {details.averageRating ? details.averageRating.toFixed(1) : '—'}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {details.readersCount} {details.readersCount === 1 ? 'leitor' : 'leitores'} ·{' '}
                      {details.reviews.length} {details.reviews.length === 1 ? 'resenha' : 'resenhas'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ padding: '14px 18px 28px' }}>
              {/* Primary actions if NOT in shelf yet */}
              {!myUb ? (
                <div
                  className="surface-card"
                  style={{
                    padding: 13,
                    marginBottom: 14,
                    background:
                      'radial-gradient(circle at 90% 0%, var(--accent-amber-soft), transparent 60%), var(--bg-elevated)',
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
                    Adicionar à sua estante
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ fontSize: 12, minHeight: 36 }}
                      onClick={() => handleQuickAdd('want_to_read')}
                    >
                      <BookPlus size={14} /> Quero ler
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: 12, minHeight: 36 }}
                      onClick={() => handleQuickAdd('reading')}
                    >
                      Lendo
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: 12, minHeight: 36 }}
                      onClick={() => handleQuickAdd('read')}
                    >
                      <Check size={14} /> Já li
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    flexWrap: 'nowrap',
                    overflowX: 'auto',
                    scrollbarWidth: 'none',
                    marginBottom: 14,
                    paddingBottom: 2,
                  }}
                >
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      padding: '6px 9px',
                      minHeight: 34,
                      fontSize: 11.5,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      color: myUb.isFavorite ? 'var(--accent-terracotta)' : undefined,
                      borderColor: myUb.isFavorite ? 'var(--accent-terracotta)' : undefined,
                    }}
                    onClick={() => handlePatchAndRefresh({ isFavorite: !myUb.isFavorite })}
                  >
                    <Heart size={13} fill={myUb.isFavorite ? 'currentColor' : 'none'} />
                    {myUb.isFavorite ? 'Favorito' : 'Favoritar'}
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{
                      padding: '6px 10px',
                      minHeight: 34,
                      fontSize: 11.5,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                    onClick={() => onCreateCard(myUb)}
                  >
                    <Share2 size={13} /> Card
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      padding: '6px 9px',
                      minHeight: 34,
                      fontSize: 11.5,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                    onClick={() => onOpenTimer(myUb)}
                  >
                    <Timer size={13} color="var(--accent-amber)" /> Abajur
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      padding: '6px 9px',
                      minHeight: 34,
                      fontSize: 11.5,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      color: 'var(--accent-iris)',
                    }}
                    onClick={() => onStartBuddyRead(book.id)}
                  >
                    <HeartHandshake size={13} /> A Dois
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 34, height: 34, flexShrink: 0 }}
                    onClick={() => setShowCustomize((v) => !v)}
                    title="Personalizar lombada e capa"
                  >
                    <Palette size={15} />
                  </button>
                </div>
              )}

              {/* Spine & Cover Customizer */}
              {showCustomize && myUb && (
                <div
                  style={{
                    marginBottom: 14,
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
                        onClick={() => handlePatchAndRefresh({ spineColor: hex })}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          background: hex,
                          border:
                            book.spineColor.toLowerCase() === hex.toLowerCase()
                              ? '2px solid var(--accent-amber)'
                              : '1px solid rgba(255,255,255,0.2)',
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      value={coverDraft}
                      onChange={(e) => setCoverDraft(e.target.value)}
                      placeholder="URL da capa real"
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
                        await handlePatchAndRefresh({ coverUrl: coverDraft.trim() || null });
                        setShowCustomize(false);
                      }}
                    >
                      Salvar
                    </button>
                  </div>
                </div>
              )}

              {/* Sub-tabs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 14 }}>
                <button
                  type="button"
                  className={`chip ${activeSection === 'overview' ? 'active' : ''}`}
                  style={{ justifyContent: 'center' }}
                  onClick={() => setActiveSection('overview')}
                >
                  Detalhes
                </button>
                <button
                  type="button"
                  className={`chip ${activeSection === 'reviews' ? 'active' : ''}`}
                  style={{ justifyContent: 'center' }}
                  onClick={() => setActiveSection('reviews')}
                >
                  Resenhas ({details.reviews.length})
                </button>
                <button
                  type="button"
                  className={`chip ${activeSection === 'history' ? 'active' : ''}`}
                  style={{ justifyContent: 'center' }}
                  onClick={() => setActiveSection('history')}
                >
                  Histórico
                </button>
              </div>

              {/* TAB: OVERVIEW */}
              {activeSection === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Synopsis */}
                  {book.synopsis && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                        Sinopse
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 13.5,
                          lineHeight: 1.58,
                          color: 'var(--text-secondary)',
                          display: expandSynopsis ? 'block' : '-webkit-box',
                          WebkitLineClamp: expandSynopsis ? undefined : 5,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {book.synopsis}
                      </p>
                      {book.synopsis.length > 220 && (
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: '4px 0', color: 'var(--accent-amber)' }}
                          onClick={() => setExpandSynopsis((v) => !v)}
                        >
                          {expandSynopsis ? 'Ver menos' : 'Ler sinopse completa'}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Rating distribution histogram */}
                  <div className="surface-card" style={{ padding: 13, background: 'var(--bg-elevated)' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                        marginBottom: 8,
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 700 }}>Avaliações da comunidade</span>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {details.ratingsCount} {details.ratingsCount === 1 ? 'nota' : 'notas'} · {details.readingNowCount} lendo agora
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {details.ratingDistribution.map((row) => {
                        const pct =
                          details.ratingsCount > 0
                            ? Math.round((row.count / details.ratingsCount) * 100)
                            : 0;
                        return (
                          <div key={row.stars} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5 }}>
                            <span className="mono" style={{ width: 24, color: 'var(--text-secondary)' }}>
                              {row.stars}★
                            </span>
                            <div className="progress-track" style={{ flex: 1, height: 6 }}>
                              <div className="progress-fill" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="mono" style={{ width: 22, textAlign: 'right', color: 'var(--text-muted)' }}>
                              {row.count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Na mesma série / saga */}
                  {details.seriesBooks && details.seriesBooks.length > 1 && (
                    <div className="surface-card" style={{ padding: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700 }}>
                          Série: {book.seriesName}
                        </span>
                        <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                          {details.seriesBooks.filter((sb) => sb.myStatus === 'read').length}/
                          {details.seriesBooks.length} lidos
                        </span>
                      </div>
                      <div className="chip-row" style={{ gap: 10 }}>
                        {details.seriesBooks.map((sb) => {
                          const isCurrent = sb.id === book.id;
                          const sbCover = !failedSeriesIds[sb.id] ? getCoverProxyUrl(sb.coverUrl) : undefined;
                          return (
                            <button
                              key={sb.id}
                              type="button"
                              disabled={isCurrent}
                              onClick={() => onSelectOtherBook?.(sb.id)}
                              className={`series-mini-card ${isCurrent ? 'current' : ''}`}
                              style={{ padding: 6 }}
                            >
                              <div
                                style={{
                                  width: 58,
                                  height: 84,
                                  borderRadius: 7,
                                  background: `linear-gradient(155deg, ${sb.spineColor} 0%, rgba(16,13,22,0.82) 100%)`,
                                  marginBottom: 5,
                                  position: 'relative',
                                  overflow: 'hidden',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  padding: sbCover ? 0 : 6,
                                }}
                              >
                                {sbCover ? (
                                  <img
                                    src={sbCover}
                                    alt={sb.title}
                                    loading="lazy"
                                    onError={() =>
                                      setFailedSeriesIds((prev) =>
                                        prev[sb.id] ? prev : { ...prev, [sb.id]: true },
                                      )
                                    }
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                  />
                                ) : (
                                  <span
                                    className="serif"
                                    style={{
                                      fontSize: 9.5,
                                      lineHeight: 1.15,
                                      fontWeight: 600,
                                      color: '#FAF5EE',
                                      textAlign: 'center',
                                      display: '-webkit-box',
                                      WebkitLineClamp: 3,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    {sb.title}
                                  </span>
                                )}
                                {sb.seriesOrder !== undefined && (
                                  <span className="series-order-badge mono">#{sb.seriesOrder}</span>
                                )}
                              </div>
                              <div style={{ fontSize: 10.5, fontWeight: 600, maxWidth: 64, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {sb.title}
                              </div>
                              <div style={{ fontSize: 9.5, marginTop: 1, color: sb.myStatus === 'read' ? 'var(--accent-sage)' : 'var(--text-muted)' }}>
                                {sb.myStatus === 'read' ? '✓ Lido' : sb.myStatus === 'reading' ? 'Lendo' : isCurrent ? 'Atual' : 'Ver'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Personal tracking controls if in shelf */}
                  {myUb && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                        {STATUS_OPTIONS.map((opt) => {
                          const active = myUb.status === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                handlePatchAndRefresh({
                                  status: opt.value,
                                  currentPage: opt.value === 'read' ? book.pages : sliderPage,
                                })
                              }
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

                      <div
                        style={{
                          padding: 13,
                          borderRadius: 16,
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
                            <BookOpen size={14} color="var(--accent-amber)" /> Progresso
                          </span>
                          <span className="mono" style={{ fontSize: 12, color: 'var(--accent-amber)', fontWeight: 600 }}>
                            {sliderPage}/{book.pages} ({Math.min(100, Math.round((sliderPage / book.pages) * 100))}%)
                          </span>
                        </div>
                        <input
                          type="range"
                          className="mariposa-range"
                          min={0}
                          max={book.pages}
                          value={sliderPage}
                          onChange={(e) => setSliderPage(Number(e.target.value))}
                          onMouseUp={() =>
                            handlePatchAndRefresh({
                              currentPage: sliderPage,
                              status: sliderPage >= book.pages ? 'read' : sliderPage > 0 ? 'reading' : 'want_to_read',
                            })
                          }
                          onTouchEnd={() =>
                            handlePatchAndRefresh({
                              currentPage: sliderPage,
                              status: sliderPage >= book.pages ? 'read' : sliderPage > 0 ? 'reading' : 'want_to_read',
                            })
                          }
                        />
                        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                          {[15, 30, 50].map((inc) => (
                            <button
                              key={inc}
                              type="button"
                              className="btn-secondary"
                              style={{ flex: 1, minHeight: 32, fontSize: 11.5 }}
                              onClick={() => {
                                const next = Math.min(book.pages, sliderPage + inc);
                                setSliderPage(next);
                                handlePatchAndRefresh({
                                  currentPage: next,
                                  status: next >= book.pages ? 'read' : 'reading',
                                });
                              }}
                            >
                              +{inc}
                            </button>
                          ))}
                          <div style={{ display: 'flex', gap: 4 }}>
                            {FORMAT_OPTIONS.map((f) => (
                              <button
                                key={f.value}
                                type="button"
                                onClick={() => handlePatchAndRefresh({ format: f.value })}
                                className={`tag-badge ${myUb.format === f.value ? 'iris' : ''}`}
                                style={{ cursor: 'pointer', border: 'none' }}
                              >
                                {f.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 13px',
                          borderRadius: 14,
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <span style={{ fontSize: 12.5, fontWeight: 600 }}>Sua nota</span>
                        <StarRating
                          value={myUb.rating}
                          onChange={(r) => handlePatchAndRefresh({ rating: r || null })}
                          size={20}
                        />
                      </div>

                      {/* Top 4 & Shelves */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px' }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
                          Posição no Top 4
                        </span>
                        <div style={{ display: 'flex', gap: 5 }}>
                          {[1, 2, 3, 4].map((rank) => {
                            const active = myUb.favoriteRank === rank;
                            return (
                              <button
                                key={rank}
                                type="button"
                                onClick={() => handlePatchAndRefresh({ favoriteRank: active ? null : rank })}
                                style={{
                                  width: 28,
                                  height: 26,
                                  borderRadius: 8,
                                  border: `1px solid ${active ? 'transparent' : 'var(--border-subtle)'}`,
                                  background: active ? 'var(--accent-amber)' : 'var(--bg-elevated)',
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

                      {shelves.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {shelves.map((shelf) => {
                            const inShelf = shelf.bookIds.includes(myUb.id);
                            return (
                              <button
                                key={shelf.id}
                                type="button"
                                onClick={async () => {
                                  await onToggleShelf(shelf.id, myUb.id);
                                  await loadDetails();
                                }}
                                className={`tag-badge ${inShelf ? 'amber' : ''}`}
                                style={{ cursor: 'pointer', border: '1px solid var(--border-subtle)', padding: '5px 10px' }}
                              >
                                {inShelf ? '✓ ' : '+ '} {shelf.name}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ justifyContent: 'center', color: 'var(--accent-terracotta)' }}
                        onClick={async () => {
                          await onDelete(myUb.id);
                          onClose();
                        }}
                      >
                        <Trash2 size={14} /> Remover da estante
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* TAB: REVIEWS */}
              {activeSection === 'reviews' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Write own review */}
                  <div className="surface-card" style={{ padding: 13, background: 'var(--bg-elevated)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700 }}>
                        {myUb?.review ? 'Editar sua resenha' : 'Escrever uma resenha'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReviewSpoiler((v) => !v)}
                        className="tag-badge"
                        style={{
                          cursor: 'pointer',
                          border: reviewSpoiler ? '1px solid var(--accent-terracotta)' : '1px solid var(--border-subtle)',
                          background: reviewSpoiler ? 'var(--accent-terracotta-soft)' : 'var(--bg-surface)',
                          color: reviewSpoiler ? 'var(--accent-terracotta)' : 'var(--text-muted)',
                        }}
                      >
                        <AlertTriangle size={11} />
                        {reviewSpoiler ? 'Contém spoiler' : 'Marcar spoiler'}
                      </button>
                    </div>
                    <textarea
                      className="textarea-mariposa"
                      style={{ background: 'var(--bg-surface)' }}
                      placeholder="O que você achou desta leitura?"
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ fontSize: 11.5, marginTop: 6, color: 'var(--accent-iris)' }}
                      onClick={() => setShowDetailedCriteria((v) => !v)}
                    >
                      {showDetailedCriteria
                        ? '− Esconder critérios e clima'
                        : '+ Detalhar critérios (Enredo, Personagens, Escrita, Ritmo) & Clima'}
                    </button>

                    {showDetailedCriteria && (
                      <div className="criteria-editor-box">
                        {CRITERIA_ITEMS.map((item) => {
                          const val = reviewCriteria[item.key] ?? 0;
                          return (
                            <div key={item.key} className="criteria-row">
                              <span>{item.label}</span>
                              <div className="criteria-dots">
                                {[1, 2, 3, 4, 5].map((score) => (
                                  <button
                                    key={score}
                                    type="button"
                                    className={`criteria-dot ${val >= score ? 'active' : ''}`}
                                    onClick={() =>
                                      setReviewCriteria((prev) => ({
                                        ...prev,
                                        [item.key]: val === score ? undefined : score,
                                      }))
                                    }
                                  >
                                    {score}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}

                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                          Clima da leitura:
                        </div>
                        <div className="chip-row">
                          {MOOD_OPTIONS.map((mood) => {
                            const active = reviewMoods.includes(mood);
                            return (
                              <button
                                key={mood}
                                type="button"
                                className={`chip ${active ? 'active' : ''}`}
                                style={{ padding: '4px 10px', fontSize: 11 }}
                                onClick={() =>
                                  setReviewMoods((prev) =>
                                    active ? prev.filter((m) => m !== mood) : [...prev, mood].slice(0, 6),
                                  )
                                }
                              >
                                {mood}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn-primary"
                      style={{ width: '100%', marginTop: 8, minHeight: 36, fontSize: 12.5 }}
                      onClick={handleSaveReview}
                    >
                      <Sparkles size={14} />
                      {myUb ? 'Publicar no feed' : 'Adicionar livro e resenhar'}
                    </button>
                  </div>

                  {/* Community reviews */}
                  {details.reviews.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 24, fontSize: 13, color: 'var(--text-muted)' }}>
                      Ainda não há resenhas aqui — seja o primeiro a escrever!
                    </div>
                  ) : (
                    details.reviews.map((rev) => (
                      <article key={rev.userBookId} className="feed-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                            <UserAvatar
                              name={rev.author.name}
                              initials={rev.author.initials}
                              avatarUrl={rev.author.avatarUrl}
                              accentColor={rev.author.accentColor}
                              size={34}
                            />
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 700 }}>{rev.author.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                {rev.author.handle} · {formatRelativeDate(rev.updatedAt)}
                              </div>
                            </div>
                          </div>
                          {rev.rating && <StarRating value={rev.rating} size={13} />}
                        </div>

                        <SpoilerBlock hasSpoiler={rev.hasSpoiler}>
                          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.52, color: 'var(--text-primary)' }}>
                            {rev.review}
                          </p>
                        </SpoilerBlock>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 2 }}>
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{
                              padding: '4px 6px',
                              color: rev.likedByMe ? 'var(--accent-terracotta)' : 'var(--text-muted)',
                            }}
                            onClick={() => handleLikeReview(rev.userBookId)}
                          >
                            <Heart size={14} fill={rev.likedByMe ? 'currentColor' : 'none'} />
                            {rev.likesCount}
                          </button>
                          <button
                            type="button"
                            className="btn-ghost"
                            style={{ padding: '4px 6px' }}
                            onClick={() =>
                              setOpenCommentsFor((cur) =>
                                cur === rev.userBookId ? null : rev.userBookId,
                              )
                            }
                          >
                            <MessageCircle size={14} /> {rev.comments.length}
                          </button>
                        </div>

                        {openCommentsFor === rev.userBookId && (
                          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {rev.comments.map((c) => (
                              <div key={c.id} style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                <strong style={{ color: 'var(--text-primary)' }}>{c.author.name}:</strong>{' '}
                                {c.content}
                              </div>
                            ))}
                            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                              <input
                                type="text"
                                placeholder="Comentar..."
                                value={commentDrafts[rev.userBookId] ?? ''}
                                onChange={(e) =>
                                  setCommentDrafts((prev) => ({
                                    ...prev,
                                    [rev.userBookId]: e.target.value,
                                  }))
                                }
                                style={{
                                  flex: 1,
                                  padding: '7px 10px',
                                  borderRadius: 10,
                                  border: '1px solid var(--border-subtle)',
                                  background: 'var(--bg-elevated)',
                                  fontSize: 12,
                                }}
                              />
                              <button
                                type="button"
                                className="icon-btn"
                                style={{ width: 32, height: 32 }}
                                onClick={() => handleSendComment(rev.userBookId)}
                              >
                                <Send size={13} />
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              )}

              {/* TAB: HISTORY & QUOTES */}
              {activeSection === 'history' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {myUb && (
                    <div className="surface-card" style={{ padding: 13, background: 'var(--bg-elevated)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 700 }}>Salvar citação ou nota</span>
                        <button
                          type="button"
                          onClick={() => setSealSpoiler((v) => !v)}
                          className={`tag-badge ${sealSpoiler ? 'iris' : ''}`}
                          style={{ cursor: 'pointer', border: '1px solid var(--border-subtle)' }}
                        >
                          <Lock size={11} />
                          {sealSpoiler ? `Selada pág. ${sliderPage}` : 'Selar spoiler'}
                        </button>
                      </div>
                      <textarea
                        className="textarea-mariposa"
                        style={{ background: 'var(--bg-surface)' }}
                        placeholder="Um trecho marcante..."
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ width: '100%', marginTop: 8 }}
                        onClick={handleSaveNote}
                      >
                        <Quote size={14} color="var(--accent-iris)" /> Guardar no diário
                      </button>
                    </div>
                  )}

                  {details.mySessions.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                        Sessões registradas
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {details.mySessions.map((s) => (
                          <div
                            key={s.id}
                            style={{
                              padding: '9px 12px',
                              borderRadius: 12,
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--border-subtle)',
                              fontSize: 12.5,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <div>
                              <span style={{ fontWeight: 600 }}>
                                Pág. {s.startPage} → {s.endPage}
                              </span>
                              {s.note && (
                                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                                  {s.note}
                                </div>
                              )}
                            </div>
                            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              {s.durationMinutes ? (
                                <>
                                  <Clock size={11} /> {s.durationMinutes}m
                                </>
                              ) : (
                                formatRelativeDate(s.readAt)
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {myUb && myUb.notes.length > 0 && (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                        Citações e notas
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {myUb.notes.map((n) => (
                          <div
                            key={n.id}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 12,
                              background: 'var(--bg-elevated)',
                              borderLeft: '3px solid var(--accent-iris)',
                              fontSize: 12.5,
                            }}
                          >
                            <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>
                              {n.isQuote ? 'Citação' : 'Nota'} {n.page ? `· pág. ${n.page}` : ''}
                            </div>
                            <div className={n.isQuote ? 'serif' : undefined} style={{ fontStyle: n.isQuote ? 'italic' : 'normal' }}>
                              {n.isQuote ? `“${n.text}”` : n.text}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {details.mySessions.length === 0 && (!myUb || myUb.notes.length === 0) && (
                    <div style={{ textAlign: 'center', padding: 24, fontSize: 13, color: 'var(--text-muted)' }}>
                      Seu histórico deste livro começa quando você registrar páginas ou citações.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {coverExpanded &&
        book &&
        createPortal(
          <div
            className="cover-lightbox-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`Capa de ${book.title}`}
            onClick={(e) => {
              e.stopPropagation();
              setCoverExpanded(false);
            }}
          >
            <button
              type="button"
              className="icon-btn cover-lightbox-close"
              onClick={(e) => {
                e.stopPropagation();
                setCoverExpanded(false);
              }}
              aria-label="Fechar visualização da capa"
            >
              <X size={20} />
            </button>

            <div
              className="cover-lightbox-card"
              onClick={(e) => e.stopPropagation()}
            >
              {proxiedCover && !lightboxImgFailed ? (
                <img
                  src={proxiedCover}
                  alt={`Capa de ${book.title}`}
                  className="cover-lightbox-img"
                  onError={() => setLightboxImgFailed(true)}
                />
              ) : (
                <div style={{ width: 'min(74vw, 310px)' }}>
                  <BookCover book={book} size="lg" />
                </div>
              )}

              <div style={{ textAlign: 'center', maxWidth: 340 }}>
                <div
                  className="serif"
                  style={{ fontSize: 20, fontWeight: 600, color: '#F5EFE6', lineHeight: 1.2 }}
                >
                  {book.title}
                </div>
                <div style={{ fontSize: 13.5, color: '#B5AEC2', marginTop: 4 }}>
                  {book.author}
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 11, color: 'rgba(245,239,230,0.62)', marginTop: 8 }}
                >
                  {book.publisher} · {book.year} · {book.pages} pág.
                  {book.isbn13 ? ` · ${book.isbn13}` : ''}
                </div>
                <div style={{ fontSize: 11, color: 'rgba(245,239,230,0.45)', marginTop: 10 }}>
                  Toque fora ou pressione Esc para fechar
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  Flame,
  Heart,
  MessageCircle,
  Quote,
  Send,
  Sparkles,
} from './icons';
import type { FeedFilter, FeedItem, UserProfile } from '@mariposa/shared';
import { addFeedComment, getFeed, toggleFeedLike } from '../lib/api';
import { BookCover } from './BookCover';
import { StarRating } from './StarRating';
import { SpoilerBlock } from './SpoilerBlock';
import { UserAvatar } from './UserAvatar';

interface FeedTabProps {
  user: UserProfile;
  onOpenBook: (bookId: string) => void;
  onToast: (msg: string) => void;
}

const FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'all', label: 'Tudo' },
  { id: 'reviews', label: 'Resenhas' },
  { id: 'quotes', label: 'Citações' },
  { id: 'progress', label: 'Progresso' },
  { id: 'history', label: 'Meu histórico' },
];

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 2) return 'agora';
  if (min < 60) return `há ${min}m`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `há ${d}d`;
  return iso.slice(0, 10);
}

function actionLabel(item: FeedItem): string {
  switch (item.kind) {
    case 'review':
      return 'publicou uma resenha de';
    case 'finished':
      return 'concluiu';
    case 'quote':
      return item.page ? `destacou (pág. ${item.page}) em` : 'salvou uma citação de';
    case 'progress':
      return item.endPage && item.startPage !== undefined
        ? `leu ${Math.max(0, item.endPage - item.startPage)} pág. em`
        : 'atualizou a leitura de';
  }
}

export const FeedTab: React.FC<FeedTabProps> = ({ user, onOpenBook, onToast }) => {
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [openCommentsFor, setOpenCommentsFor] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [draftSpoiler, setDraftSpoiler] = useState<Record<string, boolean>>({});

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getFeed(user.id, filter);
      setItems(data);
    } catch {
      onToast('Não foi possível carregar o feed.');
    } finally {
      setLoading(false);
    }
  }, [user.id, filter, onToast]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleLike = async (item: FeedItem) => {
    // Otimista
    setItems((prev) =>
      prev.map((it) =>
        it.id === item.id
          ? {
              ...it,
              likedByMe: !it.likedByMe,
              likesCount: it.likedByMe ? Math.max(0, it.likesCount - 1) : it.likesCount + 1,
            }
          : it,
      ),
    );
    try {
      const res = await toggleFeedLike({
        userId: user.id,
        targetType: item.targetType,
        targetId: item.targetId,
      });
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id
            ? { ...it, likedByMe: res.liked, likesCount: res.likesCount }
            : it,
        ),
      );
    } catch {
      loadFeed();
    }
  };

  const handleComment = async (item: FeedItem) => {
    const content = (drafts[item.id] ?? '').trim();
    if (!content) return;
    try {
      const created = await addFeedComment({
        userId: user.id,
        targetType: item.targetType,
        targetId: item.targetId,
        content,
        hasSpoiler: Boolean(draftSpoiler[item.id]),
      });
      setDrafts((prev) => ({ ...prev, [item.id]: '' }));
      setDraftSpoiler((prev) => ({ ...prev, [item.id]: false }));
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id ? { ...it, comments: [...it.comments, created] } : it,
        ),
      );
    } catch {
      onToast('Erro ao enviar comentário.');
    }
  };

  return (
    <div>
      <header style={{ marginBottom: 14 }}>
        <h1 className="serif" style={{ margin: 0, fontSize: 25, letterSpacing: '-0.025em', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Flame size={22} color="var(--accent-amber)" />
          {filter === 'history' ? 'Meu Histórico' : 'Comunidade'}
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
          {filter === 'history'
            ? 'Sua linha do tempo de sessões, citações e livros concluídos'
            : 'O que a galera está lendo, citando e resenhando agora'}
        </p>
      </header>

      <div className="chip-row" style={{ marginBottom: 14 }}>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`chip ${filter === f.id ? 'active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)', fontSize: 13 }}>
          Carregando atividades…
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 28 }}>
          <Sparkles size={22} color="var(--accent-amber)" style={{ marginBottom: 6 }} />
          <div className="serif" style={{ fontSize: 17 }}>Silêncio por aqui ainda</div>
          <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Registre uma sessão de leitura ou escreva uma resenha para acender a luz do feed!
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((item) => (
            <article key={item.id} className="feed-card">
              {/* Author line */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <UserAvatar
                  name={item.actor.name}
                  initials={item.actor.initials}
                  avatarUrl={item.actor.avatarUrl}
                  accentColor={item.actor.accentColor}
                  size={34}
                />
                <div style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 1.3 }}>
                  <strong>{item.actor.name}</strong>{' '}
                  <span style={{ color: 'var(--text-secondary)' }}>{actionLabel(item)}</span>{' '}
                  <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                    · {relativeTime(item.createdAt)}
                  </span>
                </div>
                {item.rating && <StarRating value={item.rating} size={12} />}
              </div>

              {/* Clickable book preview card */}
              <button
                type="button"
                className="feed-book-row"
                onClick={() => onOpenBook(item.book.id)}
              >
                <div style={{ width: 46, flexShrink: 0 }}>
                  <BookCover book={item.book} size="xs" />
                </div>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 3 }}>
                  <div className="serif" style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {item.book.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {item.book.author}
                  </div>
                  {item.kind === 'progress' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, fontSize: 11, color: 'var(--accent-amber)' }}>
                      <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <BookOpen size={11} /> pág. {item.startPage} → {item.endPage}
                      </span>
                      {item.durationMinutes && (
                        <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--text-muted)' }}>
                          <Clock size={11} /> {item.durationMinutes} min
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </button>

              {/* Review / Quote / Note with Spoiler Shield */}
              {item.text && (
                <SpoilerBlock hasSpoiler={item.hasSpoiler}>
                  {item.kind === 'quote' ? (
                    <div
                      style={{
                        borderLeft: '3px solid var(--accent-iris)',
                        paddingLeft: 10,
                        fontStyle: 'italic',
                        fontSize: 13.5,
                        lineHeight: 1.5,
                      }}
                      className="serif"
                    >
                      <Quote size={12} color="var(--accent-iris)" style={{ marginRight: 5 }} />
                      “{item.text}”
                    </div>
                  ) : (
                    <p style={{ margin: 0, fontSize: 13, lineHeight: 1.52, color: 'var(--text-primary)' }}>
                      {item.text}
                    </p>
                  )}
                </SpoilerBlock>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 2 }}>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{
                    padding: '4px 6px',
                    color: item.likedByMe ? 'var(--accent-terracotta)' : 'var(--text-muted)',
                  }}
                  onClick={() => handleLike(item)}
                >
                  <Heart size={15} fill={item.likedByMe ? 'currentColor' : 'none'} />
                  {item.likesCount}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '4px 6px' }}
                  onClick={() =>
                    setOpenCommentsFor((cur) => (cur === item.id ? null : item.id))
                  }
                >
                  <MessageCircle size={15} /> {item.comments.length}
                </button>
              </div>

              {/* Comments Drawer */}
              {openCommentsFor === item.id && (
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 9, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {item.comments.map((c) => (
                    <div key={c.id} style={{ fontSize: 12 }}>
                      <strong style={{ color: 'var(--text-primary)' }}>{c.author.name}</strong>{' '}
                      <span style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>
                        · {relativeTime(c.createdAt)}
                      </span>
                      <div style={{ marginTop: 2 }}>
                        <SpoilerBlock hasSpoiler={c.hasSpoiler}>
                          <span style={{ color: 'var(--text-secondary)' }}>{c.content}</span>
                        </SpoilerBlock>
                      </div>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Escreva um comentário..."
                      value={drafts[item.id] ?? ''}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      style={{
                        flex: 1,
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: '1px solid var(--border-subtle)',
                        background: 'var(--bg-elevated)',
                        fontSize: 12,
                      }}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      style={{
                        width: 32,
                        height: 32,
                        color: draftSpoiler[item.id] ? 'var(--accent-terracotta)' : 'var(--text-muted)',
                        borderColor: draftSpoiler[item.id] ? 'var(--accent-terracotta)' : undefined,
                      }}
                      title="Marcar comentário como spoiler"
                      onClick={() =>
                        setDraftSpoiler((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                    >
                      <AlertTriangle size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 32, height: 32, color: 'var(--accent-amber)' }}
                      onClick={() => handleComment(item)}
                    >
                      <Send size={13} />
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

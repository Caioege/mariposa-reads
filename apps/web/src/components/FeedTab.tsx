import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  Flame,
  Heart,
  MessageCircle,
  Plus,
  Quote,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
} from './icons';
import type {
  FeedFilter,
  FeedItem,
  FeedPollItem,
  UserBook,
  UserProfile,
} from '@mariposa/shared';
import {
  addFeedComment,
  createPoll,
  deletePoll,
  getFeed,
  listPolls,
  toggleFeedLike,
  toggleFollowUser,
  votePoll,
} from '../lib/api';
import { BookCover } from './BookCover';
import { StarRating } from './StarRating';
import { SpoilerBlock } from './SpoilerBlock';
import { UserAvatar } from './UserAvatar';
import { PollCreatorSheet } from './PollCreatorSheet';

interface FeedTabProps {
  user: UserProfile;
  users: UserProfile[];
  books: UserBook[];
  onUsersChange: (updater: (prev: UserProfile[]) => UserProfile[]) => void;
  onOpenBook: (bookId: string) => void;
  onToast: (msg: string) => void;
}

const FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'all', label: 'Tudo' },
  { id: 'following', label: 'Seguindo' },
  { id: 'tbr', label: 'Na minha fila' },
  { id: 'reviews', label: 'Resenhas' },
  { id: 'quotes', label: 'Citações' },
  { id: 'progress', label: 'Progresso' },
  { id: 'history', label: 'Meu histórico' },
];

const CRITERIA_LABELS: { key: 'plot' | 'characters' | 'writing' | 'pace'; label: string }[] = [
  { key: 'plot', label: 'Enredo' },
  { key: 'characters', label: 'Personagens' },
  { key: 'writing', label: 'Escrita' },
  { key: 'pace', label: 'Ritmo' },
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

export const FeedTab: React.FC<FeedTabProps> = ({
  user,
  users,
  books,
  onUsersChange,
  onOpenBook,
  onToast,
}) => {
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [items, setItems] = useState<FeedItem[]>([]);
  const [polls, setPolls] = useState<FeedPollItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [showReaders, setShowReaders] = useState(false);
  const [openCommentsFor, setOpenCommentsFor] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [draftSpoiler, setDraftSpoiler] = useState<Record<string, boolean>>({});

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const [feedData, pollData] = await Promise.all([
        getFeed(user.id, filter),
        filter === 'all' || filter === 'following'
          ? listPolls().catch(() => [])
          : Promise.resolve([]),
      ]);
      setItems(feedData);
      setPolls(pollData);
    } catch {
      onToast('Não foi possível carregar o feed.');
    } finally {
      setLoading(false);
    }
  }, [user.id, filter, onToast]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleToggleFollow = async (targetUserId: string) => {
    if (targetUserId === user.id) return;
    onUsersChange((prev) =>
      prev.map((u) =>
        u.id === targetUserId
          ? {
              ...u,
              isFollowing: !u.isFollowing,
              followersCount: Math.max(
                0,
                (u.followersCount ?? 0) + (u.isFollowing ? -1 : 1),
              ),
            }
          : u,
      ),
    );
    try {
      const res = await toggleFollowUser(targetUserId);
      onUsersChange((prev) =>
        prev.map((u) =>
          u.id === targetUserId
            ? { ...u, isFollowing: res.following, followersCount: res.followersCount }
            : u,
        ),
      );
      if (filter === 'following') loadFeed();
    } catch {
      onToast('Não foi possível atualizar quem você segue.');
    }
  };

  const handleCreatePoll = async (payload: {
    question: string;
    options: { label: string; bookId?: string }[];
  }) => {
    const created = await createPoll(payload);
    setPolls((prev) => [created, ...prev]);
    onToast('Enquete publicada no Feed!');
  };

  const handleVotePoll = async (pollId: string, optionId: string) => {
    try {
      const updated = await votePoll(pollId, optionId);
      setPolls((prev) => prev.map((p) => (p.id === pollId ? updated : p)));
    } catch {
      onToast('Não foi possível registrar seu voto.');
    }
  };

  const handleDeletePoll = async (pollId: string) => {
    try {
      await deletePoll(pollId);
      setPolls((prev) => prev.filter((p) => p.id !== pollId));
      onToast('Enquete removida.');
    } catch {
      onToast('Erro ao remover enquete.');
    }
  };

  const handleLike = async (item: FeedItem) => {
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

  const otherUsers = users.filter((u) => u.id !== user.id);
  const followMap = new Map(users.map((u) => [u.id, Boolean(u.isFollowing)]));

  return (
    <div>
      <header style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <h1 className="serif" style={{ margin: 0, fontSize: 24, letterSpacing: '-0.025em', display: 'flex', alignItems: 'center', gap: 7 }}>
            <Flame size={21} color="var(--accent-amber)" />
            {filter === 'history' ? 'Meu Histórico' : 'Comunidade'}
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
            {filter === 'tbr'
              ? 'Resenhas dos livros na sua lista Quero Ler'
              : filter === 'following'
                ? 'Leituras de quem você segue'
                : 'O que a galera está lendo, votando e resenhando'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
          <button
            type="button"
            className={`btn-secondary ${showReaders ? 'active' : ''}`}
            style={{
              minHeight: 32,
              padding: '5px 9px',
              fontSize: 11.5,
              borderColor: showReaders ? 'var(--accent-amber)' : undefined,
            }}
            onClick={() => setShowReaders((v) => !v)}
          >
            <UserCheck size={13} color="var(--accent-iris)" /> Leitores
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ minHeight: 32, padding: '5px 10px', fontSize: 11.5 }}
            onClick={() => setPollModalOpen(true)}
          >
            <Plus size={13} /> Enquete
          </button>
        </div>
      </header>

      {/* Gaveta de leitores para seguir */}
      {showReaders && (
        <section className="surface-card" style={{ padding: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
            Leitores da comunidade
          </div>
          {otherUsers.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Convide amigos para criar conta no Mariposa!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {otherUsers.map((reader) => (
                <div
                  key={reader.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                >
                  <UserAvatar
                    name={reader.name}
                    initials={reader.initials}
                    avatarUrl={reader.avatarUrl}
                    accentColor={reader.accentColor}
                    size={34}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{reader.name}</div>
                    <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                      {reader.handle} · {reader.booksCount ?? 0} {(reader.booksCount ?? 0) === 1 ? 'livro' : 'livros'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`chip ${reader.isFollowing ? 'active' : ''}`}
                    style={{ padding: '5px 11px', fontSize: 11.5 }}
                    onClick={() => handleToggleFollow(reader.id)}
                  >
                    {reader.isFollowing ? 'Seguindo' : 'Seguir'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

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

      {/* Enquetes Literárias */}
      {polls.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
          {polls.map((poll) => (
            <article key={poll.id} className="poll-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <UserAvatar
                    name={poll.author.name}
                    initials={poll.author.initials}
                    avatarUrl={poll.author.avatarUrl}
                    accentColor={poll.author.accentColor}
                    size={28}
                  />
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 0 }}>
                    <strong style={{ color: 'var(--text-primary)' }}>{poll.author.name}</strong> · enquete · {relativeTime(poll.createdAt)}
                  </div>
                </div>
                {poll.author.id === user.id && (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ padding: 4, color: 'var(--text-muted)' }}
                    onClick={() => handleDeletePoll(poll.id)}
                    aria-label="Apagar enquete"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div className="serif" style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>
                {poll.question}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {poll.options.map((opt) => {
                  const pct = poll.totalVotes > 0 ? Math.round((opt.votesCount / poll.totalVotes) * 100) : 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`poll-option-btn ${opt.votedByMe ? 'voted' : ''}`}
                      onClick={() => handleVotePoll(poll.id, opt.id)}
                    >
                      <span className="poll-option-bar" style={{ width: `${pct}%` }} />
                      <span style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%' }}>
                        <span style={{ fontWeight: 600, textAlign: 'left', fontSize: 12.5 }}>
                          {opt.votedByMe ? '✓ ' : ''}
                          {opt.label}
                        </span>
                        <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {poll.totalVotes > 0 ? `${pct}%` : 'Votar'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                <span>{poll.totalVotes} {poll.totalVotes === 1 ? 'voto' : 'votos'}</span>
                {poll.options.some((o) => o.bookId) && (
                  <span>Toque no livro em Explorar para ver a sinopse</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)', fontSize: 13 }}>
          Carregando atividades…
        </div>
      ) : items.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 28 }}>
          <Sparkles size={22} color="var(--accent-amber)" style={{ marginBottom: 6 }} />
          <div className="serif" style={{ fontSize: 17 }}>
            {filter === 'following'
              ? 'Siga leitores para ver o feed deles'
              : filter === 'tbr'
                ? 'Sem resenhas para sua fila ainda'
                : 'Silêncio por aqui ainda'}
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
            {filter === 'following'
              ? 'Toque em "Leitores" acima e siga alguém da comunidade.'
              : filter === 'tbr'
                ? 'Adicione livros em "Quero ler" para acompanhar impressões sem spoiler.'
                : 'Registre uma sessão de leitura ou escreva uma resenha para acender a luz do feed!'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((item) => {
            const isOther = item.actor.id !== user.id;
            const isFollowing = followMap.get(item.actor.id) ?? false;
            return (
              <article key={item.id} className="feed-card">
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
                  {isOther && (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{
                        fontSize: 11,
                        padding: '3px 8px',
                        color: isFollowing ? 'var(--text-muted)' : 'var(--accent-amber)',
                      }}
                      onClick={() => handleToggleFollow(item.actor.id)}
                    >
                      {isFollowing ? 'Seguindo' : '+ Seguir'}
                    </button>
                  )}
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
                    {item.rating && <StarRating value={item.rating} size={11} />}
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
                        className="serif"
                        style={{
                          borderLeft: '2.5px solid var(--accent-amber)',
                          paddingLeft: 12,
                          fontStyle: 'italic',
                          fontSize: 14.5,
                          lineHeight: 1.5,
                        }}
                      >
                        <Quote size={12} color="var(--accent-amber)" style={{ marginRight: 5 }} />
                        “{item.text}”
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.52, color: 'var(--text-primary)' }}>
                        {item.text}
                      </p>
                    )}

                    {/* Critérios & clima opcionais */}
                    {item.reviewCriteria && (
                      <div className="criteria-pill-row">
                        {CRITERIA_LABELS.map((c) => {
                          const val = item.reviewCriteria?.[c.key];
                          if (!val) return null;
                          return (
                            <span key={c.key} className="tag-badge mono" style={{ fontSize: 10 }}>
                              {c.label} {val.toFixed(1)}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {item.moods && item.moods.length > 0 && (
                      <div className="criteria-pill-row">
                        {item.moods.slice(0, 4).map((m) => (
                          <span key={m} className="tag-badge iris" style={{ fontSize: 10 }}>
                            {m}
                          </span>
                        ))}
                      </div>
                    )}
                  </SpoilerBlock>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 2 }}>
                  <button
                    type="button"
                    className={`btn-ghost feed-action-btn ${item.likedByMe ? 'liked' : ''}`}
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
            );
          })}
        </div>
      )}

      {pollModalOpen && (
        <PollCreatorSheet
          books={books}
          onCreate={handleCreatePoll}
          onClose={() => setPollModalOpen(false)}
          onToast={onToast}
        />
      )}
    </div>
  );
};

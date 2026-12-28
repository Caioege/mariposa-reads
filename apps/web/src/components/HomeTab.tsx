import React from 'react';
import {
  Flame,
  Lock,
  Unlock,
  Moon,
  Sun,
  Plus,
  HeartHandshake,
  ChevronRight,
  Target,
  Search,
  Database,
  Timer,
  UserCircle2,
  Calendar,
} from 'lucide-react';
import type { ApiHealth, BuddyRead, UserBook, UserProfile } from '@mariposa/shared';
import { BrandLogo } from './BrandLogo';
import { BookCover } from './BookCover';

interface HomeTabProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  user: UserProfile;
  users: UserProfile[];
  onSwitchUser: (userId: string) => void;
  health: ApiHealth | null;
  books: UserBook[];
  buddyReads: BuddyRead[];
  onSelectBook: (item: UserBook) => void;
  onQuickProgress: (userBookId: string, deltaPages: number) => void;
  onOpenTimer: (item: UserBook) => void;
  onOpenStats: () => void;
  onOpenAuth: () => void;
  onOpenSearch: () => void;
  onGoToShelf: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  theme,
  onToggleTheme,
  user,
  users,
  onSwitchUser,
  health,
  books,
  buddyReads,
  onSelectBook,
  onQuickProgress,
  onOpenTimer,
  onOpenStats,
  onOpenAuth,
  onOpenSearch,
  onGoToShelf,
}) => {
  const reading = books.filter((b) => b.status === 'reading');
  const readCount2026 = books.filter(
    (b) => b.status === 'read' && (b.finishedAt ?? '').startsWith('2026'),
  ).length;
  const totalPagesRead = books.reduce(
    (acc, b) => acc + (b.status === 'read' ? b.book.pages : b.currentPage),
    0,
  );
  const goalPct = Math.min(100, Math.round((readCount2026 / user.yearlyGoal) * 100));

  return (
    <div>
      <header className="app-header">
        <BrandLogo variant={theme} compact />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSearch}
            aria-label="Buscar livro real"
            title="Buscar livro (BrasilAPI / Google Books)"
          >
            <Search size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenAuth}
            aria-label="Conta e login"
            title="Conta / login"
          >
            <UserCircle2 size={18} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* Profile switcher + DB status */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
          {users.slice(0, 3).map((u) => {
            const active = u.id === user.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onSwitchUser(u.id)}
                className={`chip ${active ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: 11.5 }}
              >
                {u.initials} · {u.name}
              </button>
            );
          })}
        </div>

        {health && (
          <span
            className={`tag-badge ${health.storage === 'mysql' ? 'sage' : 'amber'}`}
            style={{ fontSize: 10 }}
            title={health.message}
          >
            <Database size={10} />
            {health.storage === 'mysql' ? 'MySQL 8.0' : 'API Demo'}
          </span>
        )}
      </div>

      {/* Ambient greeting */}
      <section className="greeting-block">
        <div className="greeting-kicker">
          <Moon size={12} />
          Boa noite, {user.name}
        </div>
        <h1 className="greeting-title">Só mais um capítulo sob a luz?</h1>
        <p className="greeting-desc">
          Sequência de <strong style={{ color: 'var(--accent-amber)' }}>{user.streakDays} dias</strong>.
          Use o cronômetro Modo Abajur ou escaneie o ISBN da contracapa.
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: 12 }}
            onClick={onOpenSearch}
          >
            <Search size={14} color="var(--accent-amber)" />
            Buscar / ISBN
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: 12 }}
            onClick={onOpenStats}
          >
            <Calendar size={14} color="var(--accent-iris)" />
            Retrospectiva
          </button>
        </div>
      </section>

      {/* Lendo Agora */}
      <div className="section-header">
        <h2 className="section-title">Lendo agora</h2>
        <button type="button" className="btn-ghost" onClick={onGoToShelf}>
          Ver estante <ChevronRight size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {reading.map((item) => {
          const pct = Math.min(100, Math.round((item.currentPage / item.book.pages) * 100));
          return (
            <article key={item.id} className="surface-card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  onClick={() => onSelectBook(item)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: 0,
                    width: 68,
                    flexShrink: 0,
                  }}
                >
                  <BookCover book={item.book} size="xs" />
                </button>

                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => onSelectBook(item)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          textAlign: 'left',
                          fontFamily: 'var(--font-display)',
                          fontSize: 16.5,
                          fontWeight: 600,
                          lineHeight: 1.15,
                          color: 'var(--text-primary)',
                        }}
                      >
                        {item.book.title}
                      </button>
                      <span className="tag-badge amber mono">{pct}%</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {item.book.author}
                    </div>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        pág. {item.currentPage}/{item.book.pages}
                      </span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '4px 8px', minHeight: 28, fontSize: 11 }}
                          onClick={() => onOpenTimer(item)}
                          title="Modo Abajur"
                        >
                          <Timer size={12} color="var(--accent-amber)" />
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '4px 9px', minHeight: 28, fontSize: 11.5 }}
                          onClick={() => onQuickProgress(item.id, 15)}
                        >
                          <Plus size={12} /> 15
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '4px 10px', minHeight: 28, fontSize: 11.5 }}
                          onClick={() => onQuickProgress(item.id, 30)}
                        >
                          <Plus size={12} /> 30
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}

        {reading.length === 0 && (
          <div className="surface-card" style={{ textAlign: 'center', padding: 20 }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              Nenhum livro marcado como <strong>Lendo</strong> agora.
            </p>
          </div>
        )}
      </div>

      {/* Leitura a Dois */}
      {buddyReads.length > 0 && (
        <>
          <div className="section-header">
            <h2 className="section-title">Leitura a Dois</h2>
            <span className="tag-badge iris">
              <HeartHandshake size={12} /> Modo Casal
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {buddyReads.map((br) => (
              <section
                key={br.id}
                className="surface-card"
                style={{
                  background:
                    'radial-gradient(circle at 95% 0%, var(--accent-iris-soft), transparent 55%), var(--bg-surface)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div>
                    <div className="serif" style={{ fontSize: 16, fontWeight: 600 }}>
                      {br.book.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {br.members.map((m) => m.name).join(' & ')} • sem spoilers
                    </div>
                  </div>
                  <div style={{ display: 'flex' }}>
                    {br.members.map((m, idx) => (
                      <span
                        key={m.id}
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          background: m.color,
                          color: m.initials === 'C' ? '#17120C' : '#FFFFFF',
                          fontWeight: 700,
                          fontSize: 12,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginLeft: idx === 0 ? 0 : -9,
                          border: '2px solid var(--bg-surface)',
                        }}
                      >
                        {m.initials}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {br.members.map((m) => {
                    const mPct = Math.min(100, Math.round((m.currentPage / br.book.pages) * 100));
                    const isPartner = m.id !== user.id;
                    return (
                      <div key={m.id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                          <span>{m.name}</span>
                          <span
                            className="mono"
                            style={{ color: isPartner ? 'var(--accent-iris)' : 'var(--accent-amber)' }}
                          >
                            pág. {m.currentPage} ({mPct}%)
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className={`progress-fill ${isPartner ? 'iris' : ''}`}
                            style={{ width: `${mPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {br.notes && br.notes.length > 0 && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {br.notes.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 8,
                          padding: '8px 10px',
                          borderRadius: 12,
                          background: n.unlocked ? 'var(--accent-sage-soft)' : 'var(--accent-iris-soft)',
                          color: n.unlocked ? 'var(--text-primary)' : 'var(--accent-iris)',
                          fontSize: 12,
                        }}
                      >
                        {n.unlocked ? (
                          <Unlock size={13} color="var(--accent-sage)" style={{ marginTop: 2, flexShrink: 0 }} />
                        ) : (
                          <Lock size={13} style={{ marginTop: 2, flexShrink: 0 }} />
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.85, marginBottom: n.unlocked ? 2 : 0 }}>
                            {n.authorName} · pág. {n.page}
                            {!n.unlocked && ' — selada até você chegar lá'}
                          </div>
                          {n.unlocked && <div>{n.content}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        </>
      )}

      {/* Meta 2026 (opens Retrospective) */}
      <div className="section-header">
        <h2 className="section-title">Meta de 2026</h2>
        <span className="tag-badge sage">
          <Flame size={12} /> No ritmo
        </span>
      </div>

      <button
        type="button"
        className="surface-card"
        onClick={onOpenStats}
        style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                background: 'var(--accent-sage-soft)',
                color: 'var(--accent-sage)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Target size={20} />
            </div>
            <div>
              <div className="serif" style={{ fontSize: 19, fontWeight: 600, lineHeight: 1 }}>
                {readCount2026}{' '}
                <span style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                  de {user.yearlyGoal} livros
                </span>
              </div>
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                {totalPagesRead.toLocaleString('pt-BR')} páginas • ver calendário →
              </div>
            </div>
          </div>
          <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-sage)' }}>
            {goalPct}%
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill sage" style={{ width: `${goalPct}%` }} />
        </div>
      </button>
    </div>
  );
};

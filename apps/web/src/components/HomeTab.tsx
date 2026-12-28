import React, { useEffect, useState } from 'react';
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
  Timer,
  Calendar,
  Upload,
} from './icons';
import type { BuddyRead, FocusRoomSummary, UserBook, UserProfile } from '@mariposa/shared';
import { listFocusRooms } from '../lib/api';
import { BrandLogo } from './BrandLogo';
import { BookCover } from './BookCover';
import { UserAvatar } from './UserAvatar';

interface HomeTabProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  user: UserProfile;
  books: UserBook[];
  buddyReads: BuddyRead[];
  onSelectBook: (item: UserBook) => void;
  onQuickProgress: (userBookId: string, deltaPages: number) => void;
  onOpenTimer: (item: UserBook, roomName?: string) => void;
  onOpenStats: () => void;
  onOpenAccount: () => void;
  onOpenSearch: () => void;
  onOpenSkoobWizard: () => void;
  onGoToImport: () => void;
  onGoToShelf: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  theme,
  onToggleTheme,
  user,
  books,
  buddyReads,
  onSelectBook,
  onQuickProgress,
  onOpenTimer,
  onOpenStats,
  onOpenAccount,
  onOpenSearch,
  onOpenSkoobWizard,
  onGoToImport,
  onGoToShelf,
}) => {
  const [focusRooms, setFocusRooms] = useState<FocusRoomSummary[]>([]);

  useEffect(() => {
    listFocusRooms()
      .then(setFocusRooms)
      .catch(() => {});
  }, []);

  const liveParticipantsCount = focusRooms.reduce((sum, r) => sum + r.participants.length, 0);
  const currentYear = new Date().getFullYear();
  const hour = new Date().getHours();
  const greetingText = hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
  const isDaytime = hour >= 5 && hour < 18;

  const reading = books.filter((b) => b.status === 'reading');
  const readCountThisYear = books.filter(
    (b) => b.status === 'read' && (b.finishedAt ?? '').startsWith(String(currentYear)),
  ).length;
  const totalPagesRead = books.reduce(
    (acc, b) => acc + (b.status === 'read' ? b.book.pages : b.currentPage),
    0,
  );
  const goalPct = Math.min(100, Math.round((readCountThisYear / Math.max(1, user.yearlyGoal)) * 100));

  return (
    <div>
      <header className="app-header">
        <BrandLogo variant={theme} compact />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSearch}
            aria-label="Buscar livro"
            title="Buscar livro"
          >
            <Search size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onOpenAccount}
            aria-label="Minha conta"
            title={user.handle}
            style={{ padding: 0, border: 'none', background: 'transparent' }}
          >
            <UserAvatar
              name={user.name}
              initials={user.initials}
              avatarUrl={user.avatarUrl}
              accentColor={user.accentColor}
              size={38}
            />
          </button>
        </div>
      </header>

      {/* Ambient greeting */}
      <section className="greeting-block">
        <div className="greeting-kicker">
          {isDaytime ? <Sun size={12} /> : <Moon size={12} />}
          {greetingText}, {user.name}
        </div>
        <h1 className="greeting-title">Só mais um capítulo sob a luz?</h1>
        <p className="greeting-desc">
          {books.length === 0 ? (
            <>Comece adicionando seu primeiro livro ou importando sua estante do Skoob ou Goodreads.</>
          ) : (
            <>
              Sequência de <strong style={{ color: 'var(--accent-amber)' }}>{user.streakDays} dias</strong>.
              Use o cronômetro Modo Abajur ou escaneie o ISBN da contracapa.
            </>
          )}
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
            <p className="serif" style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 600 }}>
              {books.length === 0 ? 'Comece sua estante' : 'Nenhum livro em leitura agora'}
            </p>
            <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {books.length === 0
                ? 'Explore o catálogo com capas reais ou traga sua biblioteca do Skoob / Goodreads.'
                : 'Escolha um livro na fila ou busque uma nova leitura para acompanhar aqui.'}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn-primary" onClick={onOpenSearch}>
                <Search size={14} /> Explorar catálogo
              </button>
              {books.length === 0 && (
                <button type="button" className="btn-secondary" onClick={onOpenSkoobWizard}>
                  <Upload size={14} /> Migrar do Skoob
                </button>
              )}
              {books.length === 0 && (
                <button type="button" className="btn-ghost" onClick={onGoToImport}>
                  Outras importações
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Salas de foco: Abajur Coletivo */}
      {reading.length > 0 && (
        <button
          type="button"
          className="surface-card"
          onClick={() => onOpenTimer(reading[0], 'Corujão Literário')}
          style={{
            width: '100%',
            textAlign: 'left',
            marginTop: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background:
              'radial-gradient(circle at 90% 10%, var(--accent-amber-soft), transparent 60%), var(--bg-surface)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'var(--accent-amber)' }}>
              <Flame size={13} /> Abajur Coletivo
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              {liveParticipantsCount > 0
                ? `${liveParticipantsCount} ${liveParticipantsCount === 1 ? 'leitor focado agora' : 'leitores focados agora'} · entrar na sala`
                : 'Inicie um sprint de 25 min com outros leitores'}
            </div>
          </div>
          <span className="tag-badge amber">Entrar</span>
        </button>
      )}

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
                      <UserAvatar
                        key={m.id}
                        name={m.name}
                        initials={m.initials}
                        avatarUrl={m.avatarUrl}
                        accentColor={m.color}
                        size={30}
                        style={{
                          marginLeft: idx === 0 ? 0 : -9,
                          border: '2px solid var(--bg-surface)',
                        }}
                      />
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

      {/* Meta do ano (opens Retrospective) */}
      <div className="section-header">
        <h2 className="section-title">Meta de {currentYear}</h2>
        <span className="tag-badge sage">
          <Flame size={12} /> {readCountThisYear > 0 ? 'No ritmo' : 'Comece já'}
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
                {readCountThisYear}{' '}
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

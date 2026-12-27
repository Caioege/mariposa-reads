import React from 'react';
import {
  Flame,
  Lock,
  Moon,
  Sun,
  Plus,
  HeartHandshake,
  ChevronRight,
  Target,
} from 'lucide-react';
import type { BuddyRead, UserBook } from '@mariposa/shared';
import { USER_PROFILE } from '@mariposa/shared';
import { BrandLogo } from './BrandLogo';
import { BookCover } from './BookCover';

interface HomeTabProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  books: UserBook[];
  buddyRead: BuddyRead;
  onSelectBook: (item: UserBook) => void;
  onQuickProgress: (bookId: string, deltaPages: number) => void;
  onGoToShelf: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  theme,
  onToggleTheme,
  books,
  buddyRead,
  onSelectBook,
  onQuickProgress,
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
  const goalPct = Math.min(100, Math.round((readCount2026 / USER_PROFILE.yearlyGoal) * 100));

  const mainBook = books.find((b) => b.bookId === buddyRead.book.id) ?? reading[0];
  const partner = buddyRead.members[1];
  const meCurrent = mainBook ? mainBook.currentPage : buddyRead.members[0].currentPage;
  const mePct = Math.min(100, Math.round((meCurrent / buddyRead.book.pages) * 100));
  const partnerPct = Math.min(100, Math.round((partner.currentPage / buddyRead.book.pages) * 100));
  const noteUnlocked = meCurrent >= buddyRead.nextUnlockPage;

  return (
    <div>
      <header className="app-header">
        <BrandLogo variant={theme} compact />
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label="Alternar tema Meia-Noite ou Papel"
          title={theme === 'dark' ? 'Mudar para Tema Papel' : 'Mudar para Tema Meia-Noite'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      {/* Ambient greeting */}
      <section className="greeting-block">
        <div className="greeting-kicker">
          <Moon size={12} />
          Boa noite, {USER_PROFILE.name}
        </div>
        <h1 className="greeting-title">Só mais um capítulo sob a luz?</h1>
        <p className="greeting-desc">
          Você está em uma sequência de{' '}
          <strong style={{ color: 'var(--accent-amber)' }}>
            {USER_PROFILE.streakDays} dias
          </strong>{' '}
          lendo. Registre páginas em 1 toque sem travar.
        </p>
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
                        pág. {item.currentPage} / {item.book.pages}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '4px 10px', minHeight: 28, fontSize: 11.5 }}
                          onClick={() => onQuickProgress(item.id, 15)}
                        >
                          <Plus size={12} /> 15
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '4px 11px', minHeight: 28, fontSize: 11.5 }}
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
      </div>

      {/* Leitura a Dois */}
      <div className="section-header">
        <h2 className="section-title">Leitura a Dois</h2>
        <span className="tag-badge iris">
          <HeartHandshake size={12} /> Modo Casal
        </span>
      </div>

      <section
        className="surface-card"
        style={{
          background:
            'radial-gradient(circle at 95% 0%, var(--accent-iris-soft), transparent 55%), var(--bg-surface)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div className="serif" style={{ fontSize: 16, fontWeight: 600 }}>
              {buddyRead.book.title}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {USER_PROFILE.name} & {partner.name} • sem spoilers
            </div>
          </div>
          <div style={{ display: 'flex' }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: '#F2A93B',
                color: '#17120C',
                fontWeight: 700,
                fontSize: 12,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid var(--bg-surface)',
              }}
            >
              C
            </span>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: '#9B7EDE',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: 12,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: -9,
                border: '2px solid var(--bg-surface)',
              }}
            >
              A
            </span>
          </div>
        </div>

        {/* Dual bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
              <span>{USER_PROFILE.name}</span>
              <span className="mono" style={{ color: 'var(--accent-amber)' }}>
                pág. {meCurrent} ({mePct}%)
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${mePct}%` }} />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
              <span>{partner.name}</span>
              <span className="mono" style={{ color: 'var(--accent-iris)' }}>
                pág. {partner.currentPage} ({partnerPct}%)
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill iris" style={{ width: `${partnerPct}%` }} />
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '9px 11px',
            borderRadius: 12,
            background: noteUnlocked ? 'var(--accent-sage-soft)' : 'var(--accent-iris-soft)',
            color: noteUnlocked ? 'var(--accent-sage)' : 'var(--accent-iris)',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <Lock size={14} />
          <span>
            {noteUnlocked
              ? 'Notas de Ana desbloqueadas! Você passou da pág. 190.'
              : `${buddyRead.lockedNotesCount} notas de ${partner.name} seladas — desbloqueia na pág. ${buddyRead.nextUnlockPage}.`}
          </span>
        </div>
      </section>

      {/* Meta 2026 */}
      <div className="section-header">
        <h2 className="section-title">Meta de 2026</h2>
        <span className="tag-badge sage">
          <Flame size={12} /> No ritmo
        </span>
      </div>

      <section className="surface-card">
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
                  de {USER_PROFILE.yearlyGoal} livros
                </span>
              </div>
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                {totalPagesRead.toLocaleString('pt-BR')} páginas lidas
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
      </section>
    </div>
  );
};

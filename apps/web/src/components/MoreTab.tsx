import React, { useState } from 'react';
import {
  Calendar,
  LogOut,
  Moon,
  Palette,
  Pencil,
  ShieldCheck,
  Sun,
  Upload,
} from './icons';
import type { LibraryResponse, UserProfile } from '@mariposa/shared';
import { ImportHubTab } from './ImportHubTab';
import { UserAvatar } from './UserAvatar';
import { BOOKEND_OPTIONS, BookendPreview } from './ShelfBookend';

interface MoreTabProps {
  initialSection?: 'account' | 'import';
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  user: UserProfile;
  onLibraryReplaced: (lib: LibraryResponse) => void;
  onOpenEditProfile: () => void;
  onOpenStats: () => void;
  onOpenSkoobWizard: () => void;
  onUpdateShelfTheme: (shelfTheme: UserProfile['shelfTheme']) => Promise<void>;
  onUpdateBookendTheme: (bookendTheme: string) => Promise<void>;
  onLogout: () => void;
  onToast: (msg: string) => void;
}

const SHELF_OPTIONS: { id: NonNullable<UserProfile['shelfTheme']>; label: string; swatch: string }[] = [
  { id: 'walnut', label: 'Nogueira', swatch: '#5E3D29' },
  { id: 'oak', label: 'Carvalho', swatch: '#9E7347' },
  { id: 'espresso', label: 'Espresso', swatch: '#35241B' },
];

export const MoreTab: React.FC<MoreTabProps> = ({
  initialSection = 'account',
  theme,
  onToggleTheme,
  user,
  onLibraryReplaced,
  onOpenEditProfile,
  onOpenStats,
  onOpenSkoobWizard,
  onUpdateShelfTheme,
  onUpdateBookendTheme,
  onLogout,
  onToast,
}) => {
  const [section, setSection] = useState<'account' | 'import'>(initialSection);

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 16 }}>
        <button
          type="button"
          className={`chip ${section === 'account' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setSection('account')}
        >
          <ShieldCheck size={14} /> Conta & Ajustes
        </button>
        <button
          type="button"
          className={`chip ${section === 'import' ? 'active' : ''}`}
          style={{ justifyContent: 'center' }}
          onClick={() => setSection('import')}
        >
          <Upload size={14} /> Importar & Backup
        </button>
      </div>

      {section === 'import' ? (
        <ImportHubTab
          userId={user.id}
          onLibraryReplaced={onLibraryReplaced}
          onOpenSkoobWizard={onOpenSkoobWizard}
          onToast={onToast}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Perfil conectado */}
          <section
            className="surface-card"
            style={{
              padding: 16,
              background:
                'radial-gradient(circle at 90% 0%, var(--accent-amber-soft), transparent 55%), var(--bg-surface)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <UserAvatar
                name={user.name}
                initials={user.initials}
                avatarUrl={user.avatarUrl}
                accentColor={user.accentColor}
                size={54}
                ring
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="serif" style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.15 }}>
                  {user.name}
                </div>
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--accent-amber)', marginTop: 2 }}>
                  {user.handle}
                </div>
                {user.bio && (
                  <p style={{ margin: '5px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {user.bio}
                  </p>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 14 }}>
              <button type="button" className="btn-secondary" onClick={onOpenEditProfile}>
                <Pencil size={14} /> Editar perfil
              </button>
              <button type="button" className="btn-secondary" onClick={onOpenStats}>
                <Calendar size={14} /> Retrospectiva
              </button>
            </div>
          </section>

          {/* Aparência */}
          <div className="section-header" style={{ marginTop: 2 }}>
            <h2 className="section-title">Aparência</h2>
          </div>

          <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>Tema de leitura</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {theme === 'dark' ? 'Meia-Noite (modo escuro)' : 'Papel (modo claro)'}
                </div>
              </div>
              <button type="button" className="btn-secondary" onClick={onToggleTheme}>
                {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                {theme === 'dark' ? 'Papel' : 'Meia-Noite'}
              </button>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
                <Palette size={15} color="var(--accent-amber)" />
                Madeira da estante
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {SHELF_OPTIONS.map((opt) => {
                  const active = (user.shelfTheme || 'walnut') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateShelfTheme(opt.id)}
                      className={`chip ${active ? 'active' : ''}`}
                      style={{
                        justifyContent: 'center',
                        flexDirection: 'column',
                        gap: 6,
                        padding: '10px 6px',
                        borderRadius: 14,
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 12,
                          borderRadius: 4,
                          background: opt.swatch,
                          border: '1px solid rgba(255,255,255,0.2)',
                        }}
                      />
                      <span style={{ fontSize: 11.5 }}>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13.5, fontWeight: 700 }}>Aparador de livros</span>
                <span className="section-subtitle">
                  {BOOKEND_OPTIONS.find((b) => b.id === (user.bookendTheme || 'none'))?.saga ?? 'Sem aparador'}
                </span>
              </div>
              <div className="chip-row">
                {BOOKEND_OPTIONS.map((opt) => {
                  const active = (user.bookendTheme || 'none') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`bookend-chip ${active ? 'active' : ''}`}
                      onClick={() => onUpdateBookendTheme(opt.id)}
                    >
                      <BookendPreview theme={opt.id} />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Sessão */}
          <div className="section-header" style={{ marginTop: 2 }}>
            <h2 className="section-title">Conta</h2>
          </div>

          <section className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Seus livros, resenhas e prateleiras ficam vinculados exclusivamente à sua conta. Você pode exportar uma cópia completa em <strong>Importar & Backup</strong> a qualquer momento.
            </p>
            <button
              type="button"
              className="btn-secondary"
              style={{ color: 'var(--accent-terracotta)', borderColor: 'rgba(224,113,87,0.35)' }}
              onClick={onLogout}
            >
              <LogOut size={15} /> Sair da conta
            </button>
          </section>

          <p
            className="mono"
            style={{
              margin: '6px 0 0',
              fontSize: 10.5,
              color: 'var(--text-muted)',
              textAlign: 'center',
            }}
          >
            Mariposa · v1.0.0-beta · Teste Fechado
          </p>
        </div>
      )}
    </div>
  );
};

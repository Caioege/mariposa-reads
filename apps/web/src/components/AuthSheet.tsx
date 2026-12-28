import React, { useState } from 'react';
import { LogOut, ShieldCheck, UserCheck, X } from 'lucide-react';
import type { UserProfile } from '@mariposa/shared';
import { login, register, setStoredToken } from '../lib/api';

interface AuthSheetProps {
  currentUser: UserProfile;
  users: UserProfile[];
  isAuthenticated: boolean;
  onAuthenticated: (user: UserProfile) => Promise<void>;
  onSwitchUser: (userId: string) => Promise<void>;
  onLogout: () => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const AuthSheet: React.FC<AuthSheetProps> = ({
  currentUser,
  users,
  isAuthenticated,
  onAuthenticated,
  onSwitchUser,
  onLogout,
  onClose,
  onToast,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('caio@mariposa.local');
  const [password, setPassword] = useState('mariposa123');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await login(identifier, password);
        await onAuthenticated(res.user);
        onToast(`Bem-vindo de volta, ${res.user.name}!`);
      } else {
        const res = await register({ name, handle, email, password });
        await onAuthenticated(res.user);
        onToast(`Conta criada para ${res.user.name}!`);
      }
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 className="serif" style={{ margin: 0, fontSize: 20 }}>
              Conta Mariposa
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Login real (scrypt + token HMAC) ou troca rápida local
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>

        {/* Status atual */}
        {isAuthenticated && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 12px',
              borderRadius: 12,
              background: 'var(--accent-sage-soft)',
              color: 'var(--accent-sage)',
              marginBottom: 12,
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={15} />
              Autenticado como {currentUser.name}
            </span>
            <button
              type="button"
              className="btn-ghost"
              style={{ color: 'var(--text-primary)', padding: '4px 8px' }}
              onClick={() => {
                setStoredToken(null);
                onLogout();
                onClose();
              }}
            >
              <LogOut size={13} /> Sair
            </button>
          </div>
        )}

        {/* Quick switch */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
            Troca rápida (uso doméstico)
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                className={`chip ${u.id === currentUser.id ? 'active' : ''}`}
                onClick={async () => {
                  await onSwitchUser(u.id);
                  onClose();
                }}
              >
                <UserCheck size={13} /> {u.name}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
          <button
            type="button"
            className={`chip ${mode === 'login' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => setMode('login')}
          >
            Entrar
          </button>
          <button
            type="button"
            className={`chip ${mode === 'register' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => setMode('register')}
          >
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {mode === 'login' ? (
            <input
              className="textarea-mariposa"
              style={{ minHeight: 42, resize: 'none' }}
              placeholder="E-mail ou @handle"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          ) : (
            <>
              <input
                className="textarea-mariposa"
                style={{ minHeight: 42, resize: 'none' }}
                placeholder="Seu nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 42, resize: 'none' }}
                placeholder="@handle"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 42, resize: 'none' }}
                placeholder="E-mail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </>
          )}
          <input
            className="textarea-mariposa"
            style={{ minHeight: 42, resize: 'none' }}
            placeholder="Senha"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Validando…' : mode === 'login' ? 'Entrar com senha' : 'Criar conta'}
          </button>
        </form>

        <p style={{ margin: '10px 0 0', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
          Senha inicial do seed local (Caio e Ana): <code className="mono">mariposa123</code>
        </p>
      </div>
    </div>
  );
};

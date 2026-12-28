import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, UserCheck, X } from 'lucide-react';
import type { OAuthProvidersConfig, UserProfile } from '@mariposa/shared';
import {
  getOAuthProviders,
  login,
  loginWithApple,
  loginWithGoogle,
  register,
  setStoredToken,
} from '../lib/api';
import { requestAppleIdToken, requestGoogleIdToken } from '../lib/oauthClient';
import { isIosDevice } from '../lib/platform';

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

const GoogleIcon: React.FC = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
    />
  </svg>
);

const AppleIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill={color} aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.46 2.2-1.21 2.98-.8.84-2.1 1.48-3.26 1.39-.14-1.09.39-2.22 1.15-3.01.82-.85 2.21-1.46 3.32-1.36zm4.575 16.01c-.56 1.29-.83 1.87-1.56 3.01-1.02 1.6-2.46 3.6-4.24 3.62-1.58.02-1.99-1.03-4.14-1.02-2.14.01-2.6 1.04-4.18 1.02-1.78-.02-3.14-1.82-4.16-3.42C-.17 16.29-.39 11.4 1.38 8.71c1.25-1.9 3.22-3.02 5.08-3.02 1.89 0 3.08 1.04 4.64 1.04 1.51 0 2.43-1.04 4.62-1.04 1.65 0 3.4.9 4.64 2.45-4.08 2.24-3.42 8.07.58 9.3z" />
  </svg>
);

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
  const [oauthBusy, setOauthBusy] = useState<'google' | 'apple' | null>(null);
  const [providers, setProviders] = useState<OAuthProvidersConfig>({
    google: { enabled: false },
    apple: { enabled: false },
  });
  const [oauthHint, setOauthHint] = useState<string | null>(null);

  const showApple = isIosDevice();
  const isLightTheme =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'light';

  useEffect(() => {
    getOAuthProviders()
      .then(setProviders)
      .catch(() => {});
  }, []);

  const handleGoogleLogin = async () => {
    setOauthHint(null);
    if (!providers.google.enabled || !providers.google.clientId) {
      setOauthHint(
        'Para ativar o login com Google, preencha GOOGLE_CLIENT_ID em apps/api/.env e reinicie a API.',
      );
      return;
    }

    setOauthBusy('google');
    try {
      const idToken = await requestGoogleIdToken(providers.google.clientId);
      const res = await loginWithGoogle(idToken);
      await onAuthenticated(res.user);
      onToast(`Conectado via Google como ${res.user.name}!`);
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
    } finally {
      setOauthBusy(null);
    }
  };

  const handleAppleLogin = async () => {
    setOauthHint(null);
    if (!providers.apple.enabled || !providers.apple.clientId) {
      setOauthHint(
        'Para ativar o Sign in with Apple (iOS), preencha APPLE_CLIENT_ID em apps/api/.env e reinicie a API.',
      );
      return;
    }

    setOauthBusy('apple');
    try {
      const appleCred = await requestAppleIdToken(providers.apple.clientId);
      const res = await loginWithApple(appleCred);
      await onAuthenticated(res.user);
      onToast(`Conectado via Apple como ${res.user.name}!`);
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Falha ao entrar com Apple.');
    } finally {
      setOauthBusy(null);
    }
  };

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
              Google, Apple (no iOS), e-mail ou troca rápida local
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

        {/* OAuth Social Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
          <button
            type="button"
            disabled={oauthBusy !== null}
            onClick={handleGoogleLogin}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 9,
              width: '100%',
              minHeight: 42,
              borderRadius: 12,
              border: '1px solid var(--border-strong)',
              background: '#FFFFFF',
              color: '#1E1A26',
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            <GoogleIcon />
            {oauthBusy === 'google' ? 'Conectando ao Google…' : 'Continuar com Google'}
          </button>

          {showApple && (
            <button
              type="button"
              disabled={oauthBusy !== null}
              onClick={handleAppleLogin}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 9,
                width: '100%',
                minHeight: 42,
                borderRadius: 12,
                border: isLightTheme ? 'none' : '1px solid rgba(255,255,255,0.2)',
                background: isLightTheme ? '#000000' : '#FFFFFF',
                color: isLightTheme ? '#FFFFFF' : '#000000',
                fontSize: 13.5,
                fontWeight: 600,
              }}
            >
              <AppleIcon color={isLightTheme ? '#FFFFFF' : '#000000'} />
              {oauthBusy === 'apple' ? 'Conectando à Apple…' : 'Continuar com a Apple'}
            </button>
          )}

          {oauthHint && (
            <div
              style={{
                fontSize: 11.5,
                lineHeight: 1.4,
                padding: '8px 10px',
                borderRadius: 10,
                background: 'var(--accent-amber-soft)',
                color: 'var(--accent-amber)',
              }}
            >
              {oauthHint}
            </div>
          )}
        </div>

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
          Senha inicial do seed local: <code className="mono">mariposa123</code>
          {!showApple && ' · Botão Apple aparece automaticamente no iOS (ou ?ios=1)'}
        </p>
      </div>
    </div>
  );
};

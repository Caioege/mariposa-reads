import React, { useEffect, useState } from 'react';
import { Moon, Sparkles, Sun } from './icons';
import type { OAuthProvidersConfig, UserProfile } from '@mariposa/shared';
import {
  getOAuthProviders,
  login,
  loginWithApple,
  loginWithGoogle,
  register,
} from '../lib/api';
import { requestAppleIdToken, requestGoogleIdToken } from '../lib/oauthClient';
import { isIosDevice } from '../lib/platform';
import { BrandLogo } from './BrandLogo';

interface WelcomeAuthScreenProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onAuthenticated: (user: UserProfile) => Promise<void>;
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

function suggestHandle(name: string): string {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s._]/g, '')
    .trim()
    .replace(/\s+/g, '.')
    .slice(0, 24);
  return clean ? `@${clean}` : '';
}

export const WelcomeAuthScreen: React.FC<WelcomeAuthScreenProps> = ({
  theme,
  onToggleTheme,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [handleEdited, setHandleEdited] = useState(false);
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [yearlyGoal, setYearlyGoal] = useState('24');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<'google' | 'apple' | null>(null);
  const [providers, setProviders] = useState<OAuthProvidersConfig>({
    google: { enabled: false },
    apple: { enabled: false },
  });

  useEffect(() => {
    getOAuthProviders()
      .then(setProviders)
      .catch(() => {});
  }, []);

  const showGoogle = Boolean(providers.google.enabled && providers.google.clientId);
  const showApple = Boolean(isIosDevice() && providers.apple.enabled && providers.apple.clientId);
  const isLightTheme = theme === 'light';

  const handleNameChange = (value: string) => {
    setName(value);
    if (!handleEdited) {
      setHandle(suggestHandle(value));
    }
  };

  const handleGoogleLogin = async () => {
    if (!providers.google.clientId) return;
    setError(null);
    setOauthBusy('google');
    try {
      const idToken = await requestGoogleIdToken(providers.google.clientId);
      const res = await loginWithGoogle(idToken);
      await onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar com Google.');
    } finally {
      setOauthBusy(null);
    }
  };

  const handleAppleLogin = async () => {
    if (!providers.apple.clientId) return;
    setError(null);
    setOauthBusy('apple');
    try {
      const appleCred = await requestAppleIdToken(providers.apple.clientId);
      const res = await loginWithApple(appleCred);
      await onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar com Apple.');
    } finally {
      setOauthBusy(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        setError('Informe seu e-mail (ou @handle) e senha.');
        return;
      }
      setLoading(true);
      try {
        const res = await login(identifier.trim(), password);
        await onAuthenticated(res.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'E-mail ou senha inválidos.');
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanHandle = handle.trim().startsWith('@') ? handle.trim() : `@${handle.trim()}`;
    if (name.trim().length < 2) {
      setError('Digite seu nome para criar o perfil.');
      return;
    }
    if (cleanHandle.length < 3) {
      setError('Escolha um @handle válido.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    const parsedGoal = Math.min(500, Math.max(1, Number(yearlyGoal) || 24));
    setLoading(true);
    try {
      const res = await register({
        name: name.trim(),
        handle: cleanHandle,
        email: email.trim().toLowerCase(),
        password,
        yearlyGoal: parsedGoal,
        theme,
      });
      await onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar sua conta.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="welcome-screen">
      <div className="welcome-top-bar">
        <span className="tag-badge amber mono" style={{ letterSpacing: '0.08em', fontSize: 9.5 }}>
          <Sparkles size={11} /> EX LIBRIS · BETA v1.0
        </span>
        <button
          type="button"
          className="icon-btn"
          style={{ borderRadius: 9 }}
          onClick={onToggleTheme}
          aria-label="Alternar tema"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>

      <div className="welcome-hero">
        <BrandLogo variant={theme} />
        <p className="welcome-subtitle serif" style={{ fontStyle: 'italic', fontSize: 14.5 }}>
          Sua estante virtual com lombadas reais, diário sem spoilers e cards para compartilhar.
        </p>
      </div>

      <section className="ex-libris-card welcome-card">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
          <button
            type="button"
            className={`chip ${mode === 'register' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            Criar conta
          </button>
          <button
            type="button"
            className={`chip ${mode === 'login' ? 'active' : ''}`}
            style={{ justifyContent: 'center' }}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Já tenho conta
          </button>
        </div>

        {(showGoogle || showApple) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            {showGoogle && (
              <button
                type="button"
                disabled={oauthBusy !== null}
                onClick={handleGoogleLogin}
                className="oauth-btn-google"
              >
                <GoogleIcon />
                {oauthBusy === 'google' ? 'Conectando…' : 'Continuar com Google'}
              </button>
            )}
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
                {oauthBusy === 'apple' ? 'Conectando…' : 'Continuar com a Apple'}
              </button>
            )}
            <div className="welcome-divider">
              <span>ou com e-mail</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {mode === 'register' ? (
            <>
              <input
                className="textarea-mariposa"
                style={{ minHeight: 44, resize: 'none' }}
                placeholder="Seu nome"
                autoComplete="name"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 44, resize: 'none' }}
                placeholder="@seuperfil"
                autoComplete="username"
                value={handle}
                onChange={(e) => {
                  setHandleEdited(true);
                  setHandle(e.target.value);
                }}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 44, resize: 'none' }}
                placeholder="Seu e-mail"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 44, resize: 'none' }}
                placeholder="Crie uma senha (mín. 6 caracteres)"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '6px 10px',
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <span>Meta de livros em {new Date().getFullYear()}</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={yearlyGoal}
                  onChange={(e) => setYearlyGoal(e.target.value)}
                  className="mono"
                  style={{
                    width: 68,
                    padding: '6px 8px',
                    borderRadius: 9,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    textAlign: 'center',
                    fontSize: 13,
                  }}
                />
              </label>
            </>
          ) : (
            <>
              <input
                className="textarea-mariposa"
                style={{ minHeight: 44, resize: 'none' }}
                placeholder="E-mail ou @handle"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
              <input
                className="textarea-mariposa"
                style={{ minHeight: 44, resize: 'none' }}
                placeholder="Sua senha"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </>
          )}

          {error && <div className="welcome-error">{error}</div>}

          <button
            type="submit"
            className="btn-primary"
            style={{ minHeight: 44, marginTop: 4 }}
            disabled={loading}
          >
            {loading
              ? 'Entrando…'
              : mode === 'register'
                ? 'Criar minha estante'
                : 'Entrar no Mariposa'}
          </button>
        </form>
      </section>

      <p className="welcome-footnote">
        Seus livros, resenhas e citações ficam salvos na sua conta privada e você pode exportar tudo em CSV ou JSON quando quiser.
      </p>
    </div>
  );
};

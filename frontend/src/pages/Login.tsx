import { useState, type FormEvent } from 'react';
import {
  forgotPassword,
  login,
  loginWithCode,
  type SessionUser,
} from '../services/auth';
import type { PublicSettings } from '../services/settings';

type Mode = 'password' | 'code' | 'forgot';

interface LoginProps {
  onLogin: (user: SessionUser) => void;
  branding: PublicSettings;
}

export function Login({ onLogin, branding }: LoginProps) {
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function resetMessages() {
    setError(null);
    setNotice(null);
  }

  function switchMode(next: Mode) {
    resetMessages();
    setMode(next);
  }

  async function handlePasswordSubmit(event: FormEvent) {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      onLogin(await login(email, password));
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Não foi possível conectar ao servidor. Verifique se o backend está rodando.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCodeSubmit(event: FormEvent) {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      onLogin(await loginWithCode(code));
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Não foi possível validar o código.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(event: FormEvent) {
    event.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await forgotPassword(email);
      setNotice(
        'Pedido registrado. Fale com o gestor do sistema para receber uma senha temporária.',
      );
    } catch {
      setError('Não foi possível registrar o pedido.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <form
        className="login-card"
        onSubmit={
          mode === 'password'
            ? handlePasswordSubmit
            : mode === 'code'
              ? handleCodeSubmit
              : handleForgotSubmit
        }
      >
        <div className="login-brand">
          {branding.appLogo ? (
            <img className="login-logo" src={branding.appLogo} alt={branding.appName} />
          ) : null}
          <h1>{branding.appName}</h1>
        </div>

        <p className="login-sub">
          {mode === 'forgot'
            ? 'Informe seu e-mail para solicitar a redefinição'
            : mode === 'code'
              ? 'Digite o código temporário recebido'
              : 'Entre com o seu e-mail e senha'}
        </p>

        {mode !== 'code' && (
          <>
            <label htmlFor="login-email">E-mail</label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </>
        )}

        {mode === 'password' && (
          <>
            <label htmlFor="login-password">Senha</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </>
        )}

        {mode === 'code' && (
          <>
            <label htmlFor="login-code">Código</label>
            <input
              id="login-code"
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              placeholder="XXXX-XXXX"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </>
        )}

        {error && <p className="login-error">{error}</p>}
        {notice && <p className="login-notice">{notice}</p>}

        <button type="submit" disabled={loading}>
          {loading
            ? 'Aguarde...'
            : mode === 'forgot'
              ? 'Solicitar redefinição'
              : mode === 'code'
                ? 'Entrar com código'
                : 'Entrar'}
        </button>

        <div className="login-links">
          {mode === 'password' && (
            <>
              <button type="button" className="login-link" onClick={() => switchMode('forgot')}>
                Esqueci minha senha
              </button>
              <button type="button" className="login-link" onClick={() => switchMode('code')}>
                Entrar com código
              </button>
            </>
          )}
          {mode !== 'password' && (
            <button type="button" className="login-link" onClick={() => switchMode('password')}>
              Voltar para e-mail e senha
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
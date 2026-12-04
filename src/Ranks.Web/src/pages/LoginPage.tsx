import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/apiClient';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [loginInput, setLoginInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ login: loginInput.trim(), password });
      navigate(redirect.startsWith('/') ? redirect : '/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Credenciais inválidas.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-dark-surface text-dark-on-surface font-body min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <main className="w-full max-w-md flex flex-col gap-6">
        <Link to="/" className="flex items-center justify-center gap-2.5 self-center">
          <span className="w-9 h-9 rounded bg-dark-primary-container text-dark-on-primary-container flex items-center justify-center">
            <Icon name="leaderboard" className="text-[22px]" />
          </span>
          <span className="font-display text-display-md-mobile text-dark-on-surface tracking-tight">Ranks</span>
        </Link>

        <section className="bg-dark-surface-container rounded-lg border border-dark-outline-variant p-6 sm:p-8 flex flex-col gap-6">
          <header className="flex flex-col gap-1 text-center">
            <h1 className="font-headline text-headline-md text-dark-on-surface">Entrar na sua conta</h1>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Vote nos melhores rankings da comunidade e monte suas listas.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <ErrorBanner message={error} onDismiss={() => setError(null)} />

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">Email ou Username</span>
              <div className="relative flex items-center">
                <Icon
                  name="alternate_email"
                  className="text-[18px] text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
                />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  placeholder="voce@exemplo.com ou usuario"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">Senha</span>
              <div className="relative flex items-center">
                <Icon
                  name="lock"
                  className="text-[18px] text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  className="w-full pl-10 pr-10 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 text-dark-on-surface-variant hover:text-dark-on-surface"
                >
                  <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[18px]" />
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full inline-flex items-center justify-center px-5 py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 transition-colors duration-state-change font-label text-label-lg disabled:opacity-50"
            >
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <footer className="pt-4 border-t border-dark-outline-variant text-center">
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Ainda não tem conta?{' '}
              <Link
                to={`/cadastro${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
                className="font-label text-label-lg text-dark-primary-container hover:underline"
              >
                Cadastre-se
              </Link>
            </p>
          </footer>
        </section>
      </main>
    </div>
  );
}

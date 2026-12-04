import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/apiClient';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('A senha deve ter no mínimo 8 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        displayName: displayName.trim() || null,
      });
      navigate(redirect.startsWith('/') ? redirect : '/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Não foi possível criar sua conta.'));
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
            <h1 className="font-headline text-headline-md text-dark-on-surface">Criar sua conta</h1>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Participe dos rankings colaborativos nas 10 categorias.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <ErrorBanner message={error} onDismiss={() => setError(null)} />

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">Nome de exibição (opcional)</span>
              <input
                type="text"
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex: Lucas Almeida"
                className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">Username</span>
              <div className="relative flex items-center">
                <Icon
                  name="alternate_email"
                  className="text-[18px] text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
                />
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  pattern="[a-zA-Z0-9._-]+"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="lucas_frame"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">Email</span>
              <input
                type="email"
                required
                inputMode="email"
                maxLength={256}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="lucas@exemplo.com"
                className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
              />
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
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo de 8 caracteres"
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
              {isSubmitting ? 'Criando conta...' : 'Criar Conta'}
            </button>
          </form>

          <footer className="pt-4 border-t border-dark-outline-variant text-center">
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Já tem uma conta?{' '}
              <Link
                to={`/login${redirect !== '/' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
                className="font-label text-label-lg text-dark-primary-container hover:underline"
              >
                Entrar
              </Link>
            </p>
          </footer>
        </section>
      </main>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';

interface AppHeaderProps {
  searchQuery?: string;
  onSearchSubmit?: (query: string) => void;
}

export function AppHeader({ searchQuery = '', onSearchSubmit }: AppHeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [term, setTerm] = useState(searchQuery);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = term.trim();
    if (onSearchSubmit) {
      onSearchSubmit(cleaned);
    } else {
      navigate(cleaned ? `/?search=${encodeURIComponent(cleaned)}` : '/');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 bg-dark-surface-container-low border-b border-dark-outline-variant">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dark-primary rounded"
        >
          <span className="w-8 h-8 rounded bg-dark-primary-container text-dark-on-primary-container flex items-center justify-center">
            <Icon name="leaderboard" className="text-[20px]" />
          </span>
          <span className="font-display text-headline-lg text-dark-on-surface tracking-tight">Ranks</span>
        </Link>

        <form onSubmit={handleSubmit} className="hidden md:block flex-1 max-w-md">
          <label className="relative flex items-center">
            <span className="sr-only">Buscar ranks por título</span>
            <Icon
              name="search"
              className="text-[18px] text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
            />
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Buscar ranks, filmes, games..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
          </label>
        </form>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/criar-rank"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-dark-primary"
          >
            <Icon name="add" className="text-[18px]" />
            <span className="font-label text-label-lg">Criar Rank</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to={`/u/${encodeURIComponent(user.username)}`}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full bg-dark-surface-container border border-dark-outline-variant hover:border-dark-outline transition-colors duration-state-change"
              >
                <Avatar src={user.avatarUrl} name={user.displayName} sizeClass="w-7 h-7 text-label-sm" />
                <span className="hidden sm:inline font-label text-label-md text-dark-on-surface">
                  @{user.username}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sair da conta"
                aria-label="Sair da conta"
                className="p-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors duration-state-change"
              >
                <Icon name="logout" className="text-[18px]" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-2 rounded text-dark-on-surface-variant hover:text-dark-on-surface font-label text-label-md transition-colors duration-state-change"
              >
                Entrar
              </Link>
              <Link
                to="/cadastro"
                className="hidden sm:inline-flex px-3.5 py-2 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-outline font-label text-label-md transition-colors duration-state-change"
              >
                Criar conta
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

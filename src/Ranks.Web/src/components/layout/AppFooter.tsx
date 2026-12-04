import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function AppFooter() {
  const { user } = useAuth();

  return (
    <footer className="border-t border-dark-outline-variant bg-dark-surface-container-low mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-dark-on-surface-variant">
        <span className="font-body text-body-md">Ranks — Rankings colaborativos por categoria</span>
        <div className="flex items-center gap-6">
          {user ? (
            <>
              <Link to={`/u/${encodeURIComponent(user.username)}`} className="font-label text-label-md hover:text-dark-on-surface">
                Meu Perfil
              </Link>
              <Link to="/criar-rank" className="font-label text-label-md hover:text-dark-on-surface">
                Criar Rank
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="font-label text-label-md hover:text-dark-on-surface">
                Entrar
              </Link>
              <Link to="/cadastro" className="font-label text-label-md hover:text-dark-on-surface">
                Criar conta
              </Link>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}

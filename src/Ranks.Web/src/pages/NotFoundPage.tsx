import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-dark-surface text-dark-on-surface flex flex-col items-center justify-center p-6 text-center gap-4">
      <span className="font-display text-display-lg text-gold">404</span>
      <h1 className="font-headline text-headline-md">Página não encontrada</h1>
      <Link
        to="/"
        className="px-5 py-2 rounded bg-dark-primary-container text-dark-on-primary-container font-label text-label-lg hover:opacity-90"
      >
        Voltar para o início
      </Link>
    </div>
  );
}

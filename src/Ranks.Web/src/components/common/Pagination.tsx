import { Icon } from './Icon';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Paginação" className="flex items-center justify-center gap-3 pt-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface hover:border-dark-outline disabled:opacity-40 disabled:pointer-events-none font-label text-label-md transition-colors duration-state-change"
      >
        <Icon name="chevron_left" className="text-[16px]" />
        <span>Anterior</span>
      </button>

      <span className="font-mono text-mono-md text-dark-on-surface-variant tabular-nums">
        Página {page} de {totalPages}
      </span>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface hover:border-dark-outline disabled:opacity-40 disabled:pointer-events-none font-label text-label-md transition-colors duration-state-change"
      >
        <span>Próxima</span>
        <Icon name="chevron_right" className="text-[16px]" />
      </button>
    </nav>
  );
}

const NUMBER_INT = new Intl.NumberFormat('pt-BR');
const NUMBER_DECIMAL_1 = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const CATEGORY_ICONS: Record<string, string> = {
  livros: 'menu_book',
  series: 'tv',
  games: 'sports_esports',
  filmes: 'movie',
  animes: 'animation',
  musicas: 'music_note',
  podcasts: 'podcasts',
  'hqs-mangas': 'auto_stories',
  esportes: 'sports_soccer',
  comidas: 'restaurant',
};

const GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isGuid(value: string | undefined): value is string {
  return Boolean(value && GUID_REGEX.test(value));
}

export function getCategoryIcon(slug: string): string {
  return CATEGORY_ICONS[slug] ?? 'leaderboard';
}

export function formatNumber(value: number): string {
  return NUMBER_INT.format(value);
}

/** Converte GlobalScore (0..1 do backend) para escala 0..100 em pt-BR (ex.: "83,3"). */
export function formatGlobalScore(score: number, voteCount: number): string {
  if (voteCount <= 0) return '—';
  return NUMBER_DECIMAL_1.format(score * 100);
}

export function formatAveragePosition(position?: number | null): string {
  if (position == null) return '—';
  return NUMBER_DECIMAL_1.format(position);
}

export function formatRelativeDate(isoDate: string, now: Date = new Date()): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));
  if (diffSeconds < 60) return 'agora mesmo';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `há ${diffMinutes} ${diffMinutes === 1 ? 'minuto' : 'minutos'}`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `há ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `há ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;

  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? '';
  if (trimmed.startsWith('/uploads/') && base) {
    return `${base}${trimmed}`;
  }
  return trimmed;
}

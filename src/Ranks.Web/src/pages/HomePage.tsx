import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { Pagination } from '../components/common/Pagination';
import { AppFooter } from '../components/layout/AppFooter';
import { AppHeader } from '../components/layout/AppHeader';
import { RankCard } from '../components/ranks/RankCard';
import { extractErrorMessage } from '../services/apiClient';
import { categoriesApi, ranksApi } from '../services/endpoints';
import type { CategoryResponse, PagedResponse, RankSummaryResponse } from '../types/api';
import { formatNumber, getCategoryIcon } from '../utils/format';

type SortOption = 'popular' | 'recent' | 'mostLiked';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categorySlug = searchParams.get('category') ?? '';
  const searchQuery = searchParams.get('search') ?? '';
  const sort = (searchParams.get('sort') as SortOption | null) ?? 'popular';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [mobileSearch, setMobileSearch] = useState(searchQuery);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [ranksData, setRanksData] = useState<PagedResponse<RankSummaryResponse> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMobileSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    categoriesApi
      .list()
      .then(setCategories)
      .catch(() => {
        // Categorias podem ser recarregadas na próxima tentativa
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    ranksApi
      .list({
        categorySlug: categorySlug || undefined,
        search: searchQuery || undefined,
        sort,
        page,
        pageSize: 12,
      })
      .then((res) => {
        if (!cancelled) setRanksData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(extractErrorMessage(err, 'Não foi possível carregar os Ranks.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [categorySlug, searchQuery, sort, page]);

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next);
  };

  const handleSearch = (query: string) => {
    updateParams({ search: query || null, page: null });
  };

  const handleMobileSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSearch(mobileSearch.trim());
  };

  const ranks = ranksData?.items ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      <AppHeader searchQuery={searchQuery} onSearchSubmit={handleSearch} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Editorial Intro + Mobile Search */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <h1 className="font-display text-display-md-mobile md:text-display-md text-dark-on-surface text-balance">
              Rankings colaborativos feitos pela comunidade
            </h1>
            <p className="font-body text-body-lg text-dark-on-surface-variant text-pretty">
              Explore listas vivas onde cada voto redefine o pódio. Monte seu ranking pessoal e compare com o consenso global.
            </p>
          </div>

          <form onSubmit={handleMobileSubmit} className="md:hidden">
            <label className="relative flex items-center">
              <span className="sr-only">Buscar ranks</span>
              <Icon
                name="search"
                className="text-[18px] text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
              />
              <input
                type="search"
                value={mobileSearch}
                onChange={(e) => setMobileSearch(e.target.value)}
                placeholder="Buscar ranks, categorias ou temas..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
              />
            </label>
          </form>
        </section>

        {/* Horizontal 10 Categories Bar + Sort Tabs */}
        <section aria-label="Categorias e ordenação" className="flex flex-col gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              aria-pressed={!categorySlug}
              onClick={() => updateParams({ category: null, page: null })}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors duration-state-change font-label text-label-md ${
                !categorySlug
                  ? 'bg-dark-primary-container text-dark-on-primary-container'
                  : 'bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant hover:text-dark-on-surface hover:border-dark-outline'
              }`}
            >
              <span>Todas</span>
            </button>

            {categories.map((cat) => {
              const active = categorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateParams({ category: cat.slug, page: null })}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors duration-state-change font-label text-label-md ${
                    active
                      ? 'bg-dark-primary-container text-dark-on-primary-container'
                      : 'bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant hover:text-dark-on-surface hover:border-dark-outline'
                  }`}
                >
                  <Icon name={getCategoryIcon(cat.slug)} className="text-[16px]" />
                  <span>{cat.name}</span>
                  <span className="opacity-75 tabular-nums">({formatNumber(cat.ranksCount)})</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-full overflow-x-auto">
              <div
                role="tablist"
                aria-label="Ordenação de Ranks"
                className="inline-flex items-center gap-1 p-1 rounded bg-dark-surface-container border border-dark-outline-variant"
              >
                {(
                  [
                    { id: 'popular', label: 'Mais Populares', icon: 'local_fire_department' },
                    { id: 'recent', label: 'Recentes', icon: 'schedule' },
                    { id: 'mostLiked', label: 'Mais Curtidos', icon: 'favorite' },
                  ] as const
                ).map((tab) => {
                  const selected = sort === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => updateParams({ sort: tab.id, page: null })}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm transition-colors duration-state-change font-label text-label-md ${
                        selected
                          ? 'bg-dark-surface-container-highest text-dark-on-surface'
                          : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                      }`}
                    >
                      <Icon
                        name={tab.icon}
                        className={`text-[16px] ${selected ? 'text-dark-primary-container' : ''}`}
                      />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {ranksData && (
              <p className="font-label text-label-md text-dark-on-surface-variant tabular-nums">
                {ranksData.totalCount === 0
                  ? 'Nenhum rank encontrado'
                  : `Mostrando ${ranks.length} de ${formatNumber(ranksData.totalCount)} ranks`}
              </p>
            )}
          </div>
        </section>

        <ErrorBanner message={error} onDismiss={() => setError(null)} />

        {isLoading ? (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 rounded-md bg-dark-surface-container border border-dark-outline-variant animate-pulse"
              />
            ))}
          </section>
        ) : ranks.length === 0 ? (
          <section className="bg-dark-surface-container rounded-lg border border-dark-outline-variant p-10 text-center flex flex-col items-center gap-4">
            <Icon name="leaderboard" className="text-[40px] text-dark-on-surface-variant" />
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-sm text-dark-on-surface">
                Nenhum Rank encontrado
              </h2>
              <p className="font-body text-body-md text-dark-on-surface-variant">
                {searchQuery || categorySlug
                  ? 'Tente ajustar sua busca ou limpar o filtro de categoria.'
                  : 'Seja a primeira pessoa a criar um tópico de ranking para a comunidade!'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {(searchQuery || categorySlug) && (
                <button
                  type="button"
                  onClick={() => updateParams({ category: null, search: null, page: null })}
                  className="px-4 py-2 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-label text-label-lg"
                >
                  Limpar filtros
                </button>
              )}
              <Link
                to="/criar-rank"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded bg-dark-primary-container text-dark-on-primary-container font-label text-label-lg hover:opacity-90"
              >
                <Icon name="add" className="text-[18px]" />
                <span>Criar Rank</span>
              </Link>
            </div>
          </section>
        ) : (
          <>
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {ranks.map((rank) => (
                <RankCard key={rank.id} rank={rank} />
              ))}
            </section>

            {ranksData && (
              <Pagination
                page={ranksData.page}
                totalPages={ranksData.totalPages}
                onPageChange={(next) => updateParams({ page: String(next) })}
              />
            )}
          </>
        )}
      </main>

      <AppFooter />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar } from '../components/common/Avatar';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { Pagination } from '../components/common/Pagination';
import { AppFooter } from '../components/layout/AppFooter';
import { AppHeader } from '../components/layout/AppHeader';
import { RankCard } from '../components/ranks/RankCard';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/apiClient';
import { usersApi } from '../services/endpoints';
import type { PagedResponse, RankSummaryResponse, UserProfileResponse } from '../types/api';
import { formatNumber } from '../utils/format';

type ProfileTab = 'created' | 'participations';

export function UserProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<UserProfileResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ProfileTab>('created');
  const [ranksData, setRanksData] = useState<PagedResponse<RankSummaryResponse> | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    setIsLoading(true);
    setError(null);
    setPage(1);

    usersApi
      .getProfile(username)
      .then(setProfile)
      .catch((err) => setError(extractErrorMessage(err, 'Usuário não encontrado.')))
      .finally(() => setIsLoading(false));
  }, [username]);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;

    const fetcher =
      activeTab === 'created'
        ? usersApi.getRanks(username, { page, pageSize: 12 })
        : usersApi.getParticipations(username, { page, pageSize: 12 });

    fetcher
      .then((res) => {
        if (!cancelled) setRanksData(res);
      })
      .catch(() => {
        // Erros já tratados no carregamento principal
      });

    return () => {
      cancelled = true;
    };
  }, [username, activeTab, page]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-dark-surface">
        <AppHeader />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
          <div className="h-44 rounded-lg bg-dark-surface-container border border-dark-outline-variant animate-pulse" />
        </main>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col bg-dark-surface">
        <AppHeader />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 flex flex-col gap-4">
          <ErrorBanner message={error ?? 'Usuário não encontrado.'} />
          <Link to="/" className="font-label text-label-lg text-dark-primary-container hover:underline">
            Voltar à página inicial
          </Link>
        </main>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === profile.id;

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      <AppHeader />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        <ErrorBanner message={error} onDismiss={() => setError(null)} />

        {/* Profile Header */}
        <section className="bg-dark-surface-container rounded-lg border border-dark-outline-variant p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <Avatar
              src={profile.avatarUrl}
              name={profile.displayName}
              sizeClass="w-24 h-24 text-display-md"
              className="border-2 border-dark-primary-container"
            />
            <div className="flex flex-col gap-1.5 max-w-xl">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="font-display text-display-md-mobile sm:text-display-md text-dark-on-surface">
                  {profile.displayName}
                </h1>
                <span className="font-label text-label-lg text-dark-primary-container">
                  @{profile.username}
                </span>
              </div>
              {profile.bio && (
                <p className="font-body text-body-lg text-dark-on-surface-variant text-pretty">{profile.bio}</p>
              )}
            </div>
          </div>

          {isOwnProfile && (
            <Link
              to="/perfil/editar"
              className="self-start md:self-center shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container-highest transition-colors duration-state-change"
            >
              <Icon name="edit" className="text-[18px]" />
              <span className="font-label text-label-lg">Editar Perfil</span>
            </Link>
          )}
        </section>

        {/* 3 Stats Cards */}
        <section aria-label="Estatísticas do usuário" className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
          <article className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-5 flex flex-col gap-1">
            <p className="font-label text-label-md text-dark-on-surface-variant">Ranks Criados</p>
            <p className="font-display text-display-md-mobile sm:text-display-md text-dark-on-surface tabular-nums">
              {formatNumber(profile.stats.ranksCreated)}
            </p>
          </article>

          <article className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-5 flex flex-col gap-1">
            <p className="font-label text-label-md text-dark-on-surface-variant">Participações</p>
            <p className="font-display text-display-md-mobile sm:text-display-md text-dark-on-surface tabular-nums">
              {formatNumber(profile.stats.participations)}
            </p>
          </article>

          <article className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-5 flex flex-col gap-1">
            <p className="font-label text-label-md text-dark-on-surface-variant">Curtidas Recebidas</p>
            <p className="font-display text-display-md-mobile sm:text-display-md text-dark-primary-container tabular-nums">
              {formatNumber(profile.stats.likesReceived)}
            </p>
          </article>
        </section>

        {/* Profile Tabs */}
        <section className="flex flex-col gap-6">
          <div role="tablist" aria-label="Atividade do usuário" className="flex items-center gap-6 border-b border-dark-outline-variant">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'created'}
              onClick={() => {
                setActiveTab('created');
                setPage(1);
              }}
              className={`pb-3 border-b-2 font-label text-label-lg transition-colors duration-state-change ${
                activeTab === 'created'
                  ? 'border-dark-primary-container text-dark-on-surface'
                  : 'border-transparent text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Ranks Criados ({formatNumber(profile.stats.ranksCreated)})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'participations'}
              onClick={() => {
                setActiveTab('participations');
                setPage(1);
              }}
              className={`pb-3 border-b-2 font-label text-label-lg transition-colors duration-state-change ${
                activeTab === 'participations'
                  ? 'border-dark-primary-container text-dark-on-surface'
                  : 'border-transparent text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Participações ({formatNumber(profile.stats.participations)})
            </button>
          </div>

          {!ranksData || ranksData.items.length === 0 ? (
            <div className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-8 text-center">
              <p className="font-body text-body-lg text-dark-on-surface-variant">
                {activeTab === 'created'
                  ? 'Nenhum Rank criado ainda.'
                  : 'Nenhuma participação registrada ainda.'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {ranksData.items.map((rank) => (
                  <RankCard key={rank.id} rank={rank} hideCreator={activeTab === 'created'} />
                ))}
              </div>
              <Pagination page={ranksData.page} totalPages={ranksData.totalPages} onPageChange={setPage} />
            </>
          )}
        </section>
      </main>

      <AppFooter />
    </div>
  );
}

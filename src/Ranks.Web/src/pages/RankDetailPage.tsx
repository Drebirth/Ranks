import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Avatar } from '../components/common/Avatar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { Pagination } from '../components/common/Pagination';
import { AppFooter } from '../components/layout/AppFooter';
import { AppHeader } from '../components/layout/AppHeader';
import { AddEditItemModal } from '../components/ranks/AddEditItemModal';
import { EditRankModal } from '../components/ranks/EditRankModal';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/apiClient';
import { engagementApi, rankItemsApi, ranksApi, userRankingsApi } from '../services/endpoints';
import type {
  CommentResponse,
  PagedResponse,
  RankDetailResponse,
  RankItemResponse,
  UserRankingResponse,
} from '../types/api';
import {
  formatAveragePosition,
  formatGlobalScore,
  formatNumber,
  formatRelativeDate,
  getCategoryIcon,
  isGuid,
  resolveMediaUrl,
} from '../utils/format';

type DetailTab = 'global' | 'comunidade' | 'comentarios';

export function RankDetailPage() {
  const { rankId, categorySlug, rankSlug } = useParams<{
    rankId?: string;
    categorySlug?: string;
    rankSlug?: string;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [rank, setRank] = useState<RankDetailResponse | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('global');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    (location.state as { notice?: string } | null)?.notice ?? null,
  );

  // Global items state
  const [itemsData, setItemsData] = useState<PagedResponse<RankItemResponse> | null>(null);
  const [itemSearch, setItemSearch] = useState('');
  const [itemSort, setItemSort] = useState<'global' | 'recent'>('global');
  const [itemPage, setItemPage] = useState(1);

  // Community rankings state
  const [communityData, setCommunityData] = useState<PagedResponse<UserRankingResponse> | null>(null);
  const [communityPage, setCommunityPage] = useState(1);
  const [expandedRankings, setExpandedRankings] = useState<Record<string, boolean>>({});

  // Comments state
  const [commentsData, setCommentsData] = useState<PagedResponse<CommentResponse> | null>(null);
  const [commentsPage, setCommentsPage] = useState(1);
  const [commentText, setCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  // Modals & confirms
  const [isEditRankOpen, setIsEditRankOpen] = useState(false);
  const [confirmDeleteRank, setConfirmDeleteRank] = useState(false);
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RankItemResponse | null>(null);
  const [deletingItem, setDeletingItem] = useState<RankItemResponse | null>(null);
  const [deletingComment, setDeletingComment] = useState<CommentResponse | null>(null);
  const [isBusyAction, setIsBusyAction] = useState(false);

  const loadRank = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      let loaded: RankDetailResponse;
      if (rankId && isGuid(rankId)) {
        loaded = await ranksApi.getById(rankId);
      } else if (categorySlug && rankSlug) {
        loaded = await ranksApi.getBySlug(categorySlug, rankSlug);
      } else {
        throw new Error('Identificador de Rank inválido.');
      }
      setRank(loaded);
    } catch (err) {
      setError(extractErrorMessage(err, 'Rank não encontrado.'));
    } finally {
      setIsLoading(false);
    }
  }, [rankId, categorySlug, rankSlug]);

  useEffect(() => {
    loadRank();
  }, [loadRank]);

  const resolvedRankId = rank?.id;

  const loadItems = useCallback(async () => {
    if (!resolvedRankId) return;
    try {
      const res = await rankItemsApi.list(resolvedRankId, {
        search: itemSearch.trim() || undefined,
        sort: itemSort,
        page: itemPage,
        pageSize: 20,
      });
      setItemsData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar os itens do Rank.'));
    }
  }, [resolvedRankId, itemSearch, itemSort, itemPage]);

  const loadCommunity = useCallback(async () => {
    if (!resolvedRankId) return;
    try {
      const res = await userRankingsApi.list(resolvedRankId, { page: communityPage, pageSize: 10 });
      setCommunityData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar rankings da comunidade.'));
    }
  }, [resolvedRankId, communityPage]);

  const loadComments = useCallback(async () => {
    if (!resolvedRankId) return;
    try {
      const res = await engagementApi.listComments(resolvedRankId, { page: commentsPage, pageSize: 20 });
      setCommentsData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar comentários.'));
    }
  }, [resolvedRankId, commentsPage]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (activeTab === 'comunidade') loadCommunity();
  }, [activeTab, loadCommunity]);

  useEffect(() => {
    if (resolvedRankId) loadComments();
  }, [resolvedRankId, loadComments]);

  const handleToggleLike = async () => {
    if (!rank) return;
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }

    try {
      const res = rank.likedByCurrentUser
        ? await engagementApi.unlike(rank.id)
        : await engagementApi.like(rank.id);
      setRank({ ...rank, likesCount: res.likesCount, likedByCurrentUser: res.likedByCurrentUser });
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao atualizar curtida.'));
    }
  };

  const handleDeleteRank = async () => {
    if (!rank) return;
    setIsBusyAction(true);
    try {
      await ranksApi.delete(rank.id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Não foi possível excluir o Rank.'));
    } finally {
      setIsBusyAction(false);
      setConfirmDeleteRank(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!rank || !deletingItem) return;
    setIsBusyAction(true);
    try {
      await rankItemsApi.delete(rank.id, deletingItem.id);
      setDeletingItem(null);
      await Promise.all([loadRank(), loadItems()]);
      if (activeTab === 'comunidade') await loadCommunity();
      setNotice('Item removido da lista e ranking global recalculado.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao excluir o item.'));
    } finally {
      setIsBusyAction(false);
    }
  };

  const handlePostComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!rank) return;
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    const content = commentText.trim();
    if (!content) return;

    setIsPostingComment(true);
    try {
      await engagementApi.createComment(rank.id, { content });
      setCommentText('');
      setCommentsPage(1);
      await loadComments();
    } catch (err) {
      setError(extractErrorMessage(err, 'Não foi possível publicar o comentário.'));
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    if (!rank) return;
    const content = editingCommentText.trim();
    if (!content) return;
    try {
      await engagementApi.updateComment(rank.id, commentId, { content });
      setEditingCommentId(null);
      await loadComments();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao editar comentário.'));
    }
  };

  const handleDeleteComment = async () => {
    if (!rank || !deletingComment) return;
    setIsBusyAction(true);
    try {
      await engagementApi.deleteComment(rank.id, deletingComment.id);
      setDeletingComment(null);
      await loadComments();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao excluir comentário.'));
    } finally {
      setIsBusyAction(false);
    }
  };

  const openAddItemModal = () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setEditingItem(null);
    setItemModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-dark-surface">
        <AppHeader />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
          <div className="h-72 rounded-lg bg-dark-surface-container border border-dark-outline-variant animate-pulse" />
          <div className="h-64 rounded-lg bg-dark-surface-container border border-dark-outline-variant animate-pulse" />
        </main>
      </div>
    );
  }

  if (!rank) {
    return (
      <div className="min-h-screen flex flex-col bg-dark-surface">
        <AppHeader />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 flex flex-col gap-4">
          <ErrorBanner message={error ?? 'Rank não encontrado.'} />
          <Link to="/" className="font-label text-label-lg text-dark-primary-container hover:underline">
            Voltar para a página inicial
          </Link>
        </main>
      </div>
    );
  }

  const isCreator = user?.id === rank.creator.id;
  const coverUrl = resolveMediaUrl(rank.coverImageUrl);
  const categoryIcon = getCategoryIcon(rank.category.slug);

  const items = itemsData?.items ?? [];
  const showPodium = itemSort === 'global' && !itemSearch.trim() && itemPage === 1;
  const podiumItems = showPodium
    ? items.filter((i) => i.globalPosition !== null && i.globalPosition !== undefined && i.globalPosition <= 3)
    : [];
  const listItems = showPodium ? items.filter((i) => !podiumItems.some((p) => p.id === i.id)) : items;

  const podiumStyles = [
    { border: 'border-gold', text: 'text-gold', pill: 'bg-gold text-on-gold' },
    { border: 'border-dark-outline-variant', text: 'text-silver', pill: 'bg-silver text-on-silver' },
    { border: 'border-dark-outline-variant', text: 'text-bronze', pill: 'bg-bronze text-on-bronze' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      <AppHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {notice && (
          <div className="rounded-md bg-dark-surface-container border border-dark-tertiary/60 px-4 py-3 flex items-center justify-between gap-3 text-dark-tertiary">
            <div className="flex items-center gap-2">
              <Icon name="check_circle" className="text-[18px]" />
              <span className="font-body text-body-md text-dark-on-surface">{notice}</span>
            </div>
            <button type="button" onClick={() => setNotice(null)} aria-label="Fechar" className="text-dark-on-surface-variant">
              <Icon name="close" className="text-[18px]" />
            </button>
          </div>
        )}

        <ErrorBanner message={error} onDismiss={() => setError(null)} />

        {/* Hero Banner */}
        <section className="relative rounded-lg overflow-hidden border border-dark-outline-variant bg-dark-surface-container">
          <div className="relative h-56 sm:h-72 w-full bg-dark-surface-container-high">
            {coverUrl ? (
              <img src={coverUrl} alt={`Capa de ${rank.title}`} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-dark-surface-container-highest via-dark-surface-container to-dark-surface-dim flex items-center justify-center text-dark-on-surface-variant/30">
                <Icon name={categoryIcon} className="text-[72px]" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-dim via-dark-surface-dim/80 to-transparent" />
          </div>

          <div className="relative px-6 pb-6 -mt-24 sm:-mt-28 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to={`/?category=${encodeURIComponent(rank.category.slug)}`}
                  className="px-3 py-1 rounded-full bg-dark-primary-container text-dark-on-primary-container font-label text-label-sm hover:opacity-90"
                >
                  {rank.category.name}
                </Link>
                <span className="font-label text-label-md text-dark-on-surface-variant tabular-nums">
                  {formatNumber(rank.participantsCount)} participantes · {formatNumber(rank.itemsCount)} itens na lista
                </span>
              </div>

              <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-dark-on-surface text-balance">
                {rank.title}
              </h1>

              {rank.description && (
                <p className="font-body text-body-lg text-dark-on-surface-variant text-pretty">
                  {rank.description}
                </p>
              )}

              <div className="flex items-center gap-3 pt-1">
                <Avatar src={rank.creator.avatarUrl} name={rank.creator.displayName} sizeClass="w-7 h-7 text-label-sm" />
                <span className="font-body text-body-md text-dark-on-surface-variant">
                  Criado por{' '}
                  <Link
                    to={`/u/${encodeURIComponent(rank.creator.username)}`}
                    className="text-dark-on-surface font-semibold hover:text-dark-primary"
                  >
                    @{rank.creator.username}
                  </Link>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {isCreator && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsEditRankOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:border-dark-outline font-label text-label-md"
                  >
                    <Icon name="edit" className="text-[16px]" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteRank(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded bg-dark-surface-container-high text-dark-error border border-dark-outline-variant hover:border-dark-error font-label text-label-md"
                  >
                    <Icon name="delete" className="text-[16px]" />
                    <span>Excluir</span>
                  </button>
                </>
              )}

              <button
                type="button"
                aria-pressed={rank.likedByCurrentUser}
                onClick={handleToggleLike}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border transition-colors duration-state-change ${rank.likedByCurrentUser
                    ? 'bg-dark-secondary-container/60 border-dark-primary-container text-dark-on-surface'
                    : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-dark-primary-container'
                  }`}
              >
                <Icon
                  name="favorite"
                  filled={rank.likedByCurrentUser}
                  className={`text-[18px] ${rank.likedByCurrentUser ? 'text-dark-primary-container' : 'text-dark-on-surface-variant'}`}
                />
                <span className="font-mono text-mono-md tabular-nums">{formatNumber(rank.likesCount)}</span>
              </button>

              <Link
                to={`/ranks/${rank.id}/meu-ranking`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 transition-colors duration-state-change"
              >
                <Icon name="format_list_numbered" className="text-[18px]" />
                <span className="font-label text-label-lg">Montar Meu Ranking</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Navigation Tabs */}
        <section className="flex flex-col gap-6">
          <div role="tablist" aria-label="Seções do Rank" className="flex items-center gap-6 border-b border-dark-outline-variant overflow-x-auto">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'global'}
              onClick={() => setActiveTab('global')}
              className={`shrink-0 pb-3 border-b-2 font-label text-label-lg transition-colors duration-state-change ${activeTab === 'global'
                  ? 'border-dark-primary-container text-dark-on-surface'
                  : 'border-transparent text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
            >
              Ranking Global
            </button>

            <Link
              to={`/ranks/${rank.id}/meu-ranking`}
              className="shrink-0 pb-3 border-b-2 border-transparent text-dark-on-surface-variant hover:text-dark-on-surface font-label text-label-lg"
            >
              Meu Ranking
            </Link>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'comunidade'}
              onClick={() => setActiveTab('comunidade')}
              className={`shrink-0 pb-3 border-b-2 font-label text-label-lg transition-colors duration-state-change ${activeTab === 'comunidade'
                  ? 'border-dark-primary-container text-dark-on-surface'
                  : 'border-transparent text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
            >
              Comunidade ({formatNumber(rank.participantsCount)})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'comentarios'}
              onClick={() => setActiveTab('comentarios')}
              className={`shrink-0 pb-3 border-b-2 font-label text-label-lg transition-colors duration-state-change ${activeTab === 'comentarios'
                  ? 'border-dark-primary-container text-dark-on-surface'
                  : 'border-transparent text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
            >
              Comentários ({formatNumber(commentsData?.totalCount ?? 0)})
            </button>
          </div>

          {/* Tab Panel: Ranking Global */}
          {activeTab === 'global' && (
            <div className="flex flex-col gap-8">
              {podiumItems.length > 0 && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-headline text-headline-md text-dark-on-surface">Pódio da Comunidade</h2>

                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                    {podiumItems.map((item, idx) => {
                      const style = podiumStyles[(item.globalPosition ?? idx + 1) - 1] ?? podiumStyles[2];
                      const imgUrl = resolveMediaUrl(item.imageUrl);
                      return (
                        <article
                          key={item.id}
                          className={`bg-dark-surface-container rounded-lg border ${style.border} p-5 flex flex-col gap-4 h-full`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`font-display text-display-md ${style.text} tabular-nums`}>
                              #{item.globalPosition}
                            </span>
                            <span className={`px-2.5 py-1 rounded-full ${style.pill} font-mono text-mono-md tabular-nums`}>
                              {formatGlobalScore(item.globalScore, item.voteCount)} pts
                            </span>
                          </div>

                          <div className="flex items-center gap-4">
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt={item.title}
                                className="w-20 h-28 rounded object-cover shrink-0 border border-dark-outline-variant"
                              />
                            ) : (
                              <div className="w-20 h-28 rounded bg-dark-surface-container-highest border border-dark-outline-variant flex items-center justify-center text-dark-on-surface-variant shrink-0">
                                <Icon name={categoryIcon} className="text-[28px]" />
                              </div>
                            )}

                            <div className="flex flex-col gap-1.5 min-w-0">
                              <h3 className="font-headline text-headline-sm text-dark-on-surface break-words">
                                {item.title}
                              </h3>
                              {item.description && (
                                <p className="font-body text-body-md text-dark-on-surface-variant line-clamp-2">
                                  {item.description}
                                </p>
                              )}
                              <p className="font-body text-body-md text-dark-on-surface-variant tabular-nums">
                                Posição média: {formatAveragePosition(item.averagePosition)}
                              </p>
                              <p className="font-label text-label-md text-dark-tertiary tabular-nums">
                                {formatNumber(item.voteCount)} {item.voteCount === 1 ? 'voto' : 'votos'}
                              </p>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Classificação Completa */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="font-headline text-headline-md text-dark-on-surface">
                    {podiumItems.length > 0 ? 'Classificação Completa' : 'Lista de Itens & Classificação'}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="relative flex items-center">
                      <span className="sr-only">Filtrar itens</span>
                      <Icon
                        name="search"
                        className="text-[16px] text-dark-on-surface-variant absolute left-3 pointer-events-none"
                      />
                      <input
                        type="search"
                        value={itemSearch}
                        onChange={(e) => {
                          setItemSearch(e.target.value);
                          setItemPage(1);
                        }}
                        placeholder="Filtrar itens..."
                        className="pl-9 pr-3 py-1.5 rounded bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:outline-none"
                      />
                    </label>

                    <div className="inline-flex rounded bg-dark-surface-container border border-dark-outline-variant p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setItemSort('global');
                          setItemPage(1);
                        }}
                        className={`px-3 py-1 rounded-sm font-label text-label-md ${itemSort === 'global'
                            ? 'bg-dark-surface-container-highest text-dark-on-surface'
                            : 'text-dark-on-surface-variant'
                          }`}
                      >
                        Global
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setItemSort('recent');
                          setItemPage(1);
                        }}
                        className={`px-3 py-1 rounded-sm font-label text-label-md ${itemSort === 'recent'
                            ? 'bg-dark-surface-container-highest text-dark-on-surface'
                            : 'text-dark-on-surface-variant'
                          }`}
                      >
                        Recentes
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={openAddItemModal}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:bg-dark-surface-container-highest transition-colors duration-state-change"
                    >
                      <Icon name="add" className="text-[18px]" />
                      <span className="font-label text-label-lg">Adicionar item à lista</span>
                    </button>
                  </div>
                </div>

                {listItems.length === 0 && podiumItems.length === 0 ? (
                  <div className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-8 text-center flex flex-col items-center gap-3">
                    <p className="font-body text-body-lg text-dark-on-surface-variant">
                      {itemSearch.trim()
                        ? 'Nenhum item encontrado com esse filtro.'
                        : 'Este Rank ainda não tem itens na lista. Adicione os primeiros para abrir a votação!'}
                    </p>
                  </div>
                ) : listItems.length > 0 ? (
                  <div className="bg-dark-surface-container rounded-md border border-dark-outline-variant divide-y divide-dark-outline-variant">
                    {listItems.map((item) => {
                      const imgUrl = resolveMediaUrl(item.imageUrl);
                      const isItemCreator = user?.id === item.creator.id;
                      return (
                        <div
                          key={item.id}
                          className="p-4 flex items-center justify-between gap-4 hover:bg-dark-surface-container-high transition-colors duration-state-change"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <span className="w-12 text-center font-mono text-mono-lg text-dark-on-surface-variant tabular-nums shrink-0">
                              {item.globalPosition ? `#${item.globalPosition}` : '—'}
                            </span>

                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                alt={item.title}
                                className="w-12 h-16 rounded-sm object-cover shrink-0 border border-dark-outline-variant"
                              />
                            ) : (
                              <div className="w-12 h-16 rounded-sm bg-dark-surface-container-highest border border-dark-outline-variant flex items-center justify-center text-dark-on-surface-variant shrink-0">
                                <Icon name={categoryIcon} className="text-[20px]" />
                              </div>
                            )}

                            <div className="min-w-0">
                              <h3 className="font-title text-title-md text-dark-on-surface truncate">
                                {item.title}
                              </h3>
                              {item.description && (
                                <p className="font-body text-body-md text-dark-on-surface-variant line-clamp-1">
                                  {item.description}
                                </p>
                              )}
                              <p className="font-label text-label-sm text-dark-on-surface-variant">
                                por @{item.creator.username}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-5 shrink-0">
                            <div className="hidden sm:flex flex-col items-end">
                              <span className="font-label text-label-sm text-dark-on-surface-variant">Posição média</span>
                              <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                                {formatAveragePosition(item.averagePosition)}
                              </span>
                            </div>
                            <div className="hidden sm:flex flex-col items-end">
                              <span className="font-label text-label-sm text-dark-on-surface-variant">Votos</span>
                              <span className="font-mono text-mono-md text-dark-on-surface tabular-nums">
                                {formatNumber(item.voteCount)}
                              </span>
                            </div>
                            <div className="flex flex-col items-end min-w-[76px]">
                              <span className="font-label text-label-sm text-dark-on-surface-variant">Global</span>
                              <span
                                className={`font-mono text-mono-lg tabular-nums ${item.voteCount > 0 ? 'text-dark-primary-container' : 'text-dark-on-surface-variant'
                                  }`}
                              >
                                {item.voteCount > 0 ? formatGlobalScore(item.globalScore, item.voteCount) : 'Sem votos'}
                              </span>
                            </div>

                            {isItemCreator && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  title="Editar item"
                                  aria-label={`Editar ${item.title}`}
                                  onClick={() => {
                                    setEditingItem(item);
                                    setItemModalOpen(true);
                                  }}
                                  className="p-2 rounded text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-highest"
                                >
                                  <Icon name="edit" className="text-[18px]" />
                                </button>
                                <button
                                  type="button"
                                  title="Excluir item"
                                  aria-label={`Excluir ${item.title}`}
                                  onClick={() => setDeletingItem(item)}
                                  className="p-2 rounded text-dark-on-surface-variant hover:text-dark-error hover:bg-dark-surface-container-highest"
                                >
                                  <Icon name="delete" className="text-[18px]" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {itemsData && (
                  <Pagination
                    page={itemsData.page}
                    totalPages={itemsData.totalPages}
                    onPageChange={setItemPage}
                  />
                )}
              </div>
            </div>
          )}

          {/* Tab Panel: Comunidade */}
          {activeTab === 'comunidade' && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-headline text-headline-md text-dark-on-surface">Rankings da Comunidade</h2>
                  <p className="font-body text-body-md text-dark-on-surface-variant">
                    Veja as listas pessoais e notas de quem já votou neste Rank.
                  </p>
                </div>
                <span className="font-label text-label-md text-dark-on-surface-variant tabular-nums">
                  {formatNumber(rank.participantsCount)} participações
                </span>
              </div>

              {!communityData || communityData.items.length === 0 ? (
                <div className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-8 text-center">
                  <p className="font-body text-body-lg text-dark-on-surface-variant">
                    Ninguém submeteu um ranking pessoal ainda. Seja o primeiro!
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                    {communityData.items.map((ur) => {
                      const isExpanded = Boolean(expandedRankings[ur.id]);
                      const visibleItems = isExpanded ? ur.items : ur.items.slice(0, 3);
                      const firstNote = ur.items.find((e) => e.note)?.note;
                      const posColors = ['text-gold', 'text-silver', 'text-bronze'];

                      return (
                        <article
                          key={ur.id}
                          className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-5 flex flex-col gap-4 h-full"
                        >
                          <header className="flex items-center justify-between gap-3">
                            <Link
                              to={`/u/${encodeURIComponent(ur.user.username)}`}
                              className="flex items-center gap-3 group"
                            >
                              <Avatar src={ur.user.avatarUrl} name={ur.user.displayName} sizeClass="w-9 h-9 text-label-md" />
                              <div>
                                <p className="font-title text-title-md text-dark-on-surface group-hover:text-dark-primary">
                                  {ur.user.displayName}
                                </p>
                                <p className="font-label text-label-sm text-dark-on-surface-variant">
                                  @{ur.user.username} · {formatRelativeDate(ur.updatedAt)}
                                </p>
                              </div>
                            </Link>
                            <span className="px-2.5 py-1 rounded-full bg-dark-surface-container-high border border-dark-outline-variant font-label text-label-sm text-dark-on-surface-variant tabular-nums">
                              {ur.items.length} itens
                            </span>
                          </header>

                          <ol className="flex flex-col gap-2 bg-dark-surface-container-low rounded p-3.5 border border-dark-outline-variant">
                            {visibleItems.map((entry) => (
                              <li key={entry.rankItemId} className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-3">
                                  <span
                                    className={`font-mono text-mono-md w-7 shrink-0 tabular-nums ${posColors[entry.position - 1] ?? 'text-dark-on-surface-variant'
                                      }`}
                                  >
                                    #{entry.position}
                                  </span>
                                  <span className="font-body text-body-md text-dark-on-surface">{entry.title}</span>
                                </div>
                                {isExpanded && entry.note && (
                                  <p className="pl-10 font-body text-body-md text-dark-on-surface-variant italic">
                                    "{entry.note}"
                                  </p>
                                )}
                              </li>
                            ))}
                          </ol>

                          {!isExpanded && firstNote && (
                            <p className="font-body text-body-md text-dark-on-surface-variant italic">
                              "{firstNote}"
                            </p>
                          )}

                          {ur.items.length > 3 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRankings((prev) => ({ ...prev, [ur.id]: !prev[ur.id] }))
                              }
                              className="self-start font-label text-label-md text-dark-primary-container hover:underline"
                            >
                              {isExpanded ? 'Recolher lista' : `Ver todos os ${ur.items.length} itens`}
                            </button>
                          )}
                        </article>
                      );
                    })}
                  </div>

                  <Pagination
                    page={communityData.page}
                    totalPages={communityData.totalPages}
                    onPageChange={setCommunityPage}
                  />
                </>
              )}
            </div>
          )}

          {/* Tab Panel: Comentários */}
          {activeTab === 'comentarios' && (
            <div className="flex flex-col gap-6 max-w-3xl">
              <form
                onSubmit={handlePostComment}
                className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-4 flex flex-col gap-3"
              >
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-dark-on-surface">Adicionar comentário</span>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={
                      isAuthenticated
                        ? 'Comente sobre o pódio, defenda seu #1 ou sugira critérios...'
                        : 'Entre na sua conta para publicar um comentário...'
                    }
                    className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
                  />
                </label>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isPostingComment || (isAuthenticated && !commentText.trim())}
                    className="px-4 py-2 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 font-label text-label-lg disabled:opacity-50"
                  >
                    {isAuthenticated
                      ? isPostingComment
                        ? 'Publicando...'
                        : 'Publicar Comentário'
                      : 'Entrar para comentar'}
                  </button>
                </div>
              </form>

              <div className="flex flex-col gap-4">
                {!commentsData || commentsData.items.length === 0 ? (
                  <p className="font-body text-body-md text-dark-on-surface-variant">
                    Nenhum comentário ainda.
                  </p>
                ) : (
                  commentsData.items.map((comment) => {
                    const isCommentAuthor = user?.id === comment.user.id;
                    const canDelete = isCommentAuthor || isCreator;
                    const isEditing = editingCommentId === comment.id;

                    return (
                      <article
                        key={comment.id}
                        className="bg-dark-surface-container rounded-md border border-dark-outline-variant p-4 flex gap-3.5"
                      >
                        <Avatar
                          src={comment.user.avatarUrl}
                          name={comment.user.displayName}
                          sizeClass="w-9 h-9 text-label-md"
                        />
                        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              to={`/u/${encodeURIComponent(comment.user.username)}`}
                              className="font-label text-label-lg text-dark-on-surface hover:text-dark-primary"
                            >
                              @{comment.user.username}
                            </Link>
                            <div className="flex items-center gap-2">
                              <span className="font-label text-label-sm text-dark-on-surface-variant">
                                {formatRelativeDate(comment.createdAt)}
                              </span>
                              {isCommentAuthor && !isEditing && (
                                <button
                                  type="button"
                                  aria-label="Editar comentário"
                                  onClick={() => {
                                    setEditingCommentId(comment.id);
                                    setEditingCommentText(comment.content);
                                  }}
                                  className="text-dark-on-surface-variant hover:text-dark-on-surface"
                                >
                                  <Icon name="edit" className="text-[16px]" />
                                </button>
                              )}
                              {canDelete && !isEditing && (
                                <button
                                  type="button"
                                  aria-label="Excluir comentário"
                                  onClick={() => setDeletingComment(comment)}
                                  className="text-dark-on-surface-variant hover:text-dark-error"
                                >
                                  <Icon name="delete" className="text-[16px]" />
                                </button>
                              )}
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="flex flex-col gap-2 pt-1">
                              <textarea
                                rows={2}
                                maxLength={1000}
                                value={editingCommentText}
                                onChange={(e) => setEditingCommentText(e.target.value)}
                                className="w-full px-3 py-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:border-dark-primary-container focus:outline-none"
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingCommentId(null)}
                                  className="px-3 py-1 rounded text-dark-on-surface-variant font-label text-label-md"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveCommentEdit(comment.id)}
                                  className="px-3 py-1 rounded bg-dark-primary-container text-dark-on-primary-container font-label text-label-md"
                                >
                                  Salvar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="font-body text-body-md text-dark-on-surface-variant text-pretty whitespace-pre-wrap">
                              {comment.content}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {commentsData && (
                <Pagination
                  page={commentsData.page}
                  totalPages={commentsData.totalPages}
                  onPageChange={setCommentsPage}
                />
              )}
            </div>
          )}
        </section>
      </main>

      <AppFooter />

      <AddEditItemModal
        open={itemModalOpen}
        rankId={rank.id}
        editingItem={editingItem}
        onClose={() => setItemModalOpen(false)}
        onSaved={async () => {
          await Promise.all([loadRank(), loadItems()]);
          setNotice(editingItem ? 'Item atualizado.' : 'Item adicionado à lista!');
        }}
      />

      <EditRankModal
        open={isEditRankOpen}
        rank={rank}
        onClose={() => setIsEditRankOpen(false)}
        onUpdated={(updated) => {
          setRank(updated);
          setNotice('Rank atualizado com sucesso.');
        }}
      />

      <ConfirmDialog
        open={confirmDeleteRank}
        title="Excluir este Rank?"
        description="O Rank e suas participações deixarão de aparecer nas listagens públicas. O título será liberado caso alguém queira recriá-lo no futuro."
        confirmLabel="Excluir Rank"
        destructive
        isBusy={isBusyAction}
        onConfirm={handleDeleteRank}
        onCancel={() => setConfirmDeleteRank(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingItem)}
        title={`Excluir "${deletingItem?.title ?? ''}"?`}
        description="Ao excluir este item da lista, os rankings pessoais que o contêm serão recompactados e o Ranking Global será recalculado. Rankings que ficarem com menos de 2 itens serão removidos."
        confirmLabel="Excluir Item"
        destructive
        isBusy={isBusyAction}
        onConfirm={handleDeleteItem}
        onCancel={() => setDeletingItem(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingComment)}
        title="Excluir comentário?"
        description="Esta ação remove o comentário da discussão do Rank."
        confirmLabel="Excluir"
        destructive
        isBusy={isBusyAction}
        onConfirm={handleDeleteComment}
        onCancel={() => setDeletingComment(null)}
      />
    </div>
  );
}

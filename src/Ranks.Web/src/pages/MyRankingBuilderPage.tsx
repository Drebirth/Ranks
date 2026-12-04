import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { AddEditItemModal } from '../components/ranks/AddEditItemModal';
import { ApiError, extractErrorMessage } from '../services/apiClient';
import { rankItemsApi, ranksApi, userRankingsApi } from '../services/endpoints';
import type { RankDetailResponse, RankItemResponse } from '../types/api';
import { getCategoryIcon, resolveMediaUrl } from '../utils/format';

interface DraftEntry {
  rankItemId: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  note: string;
  noteOpen: boolean;
}

export function MyRankingBuilderPage() {
  const { rankId } = useParams<{ rankId: string }>();
  const navigate = useNavigate();

  const [rank, setRank] = useState<RankDetailResponse | null>(null);
  const [pool, setPool] = useState<RankItemResponse[]>([]);
  const [draft, setDraft] = useState<DraftEntry[]>([]);
  const [hasServerRanking, setHasServerRanking] = useState(false);
  const [poolSearch, setPoolSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!rankId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [rankData, allItems] = await Promise.all([
        ranksApi.getById(rankId),
        rankItemsApi.listAll(rankId),
      ]);
      setRank(rankData);
      setPool(allItems);

      try {
        const mine = await userRankingsApi.getMine(rankId);
        setHasServerRanking(true);
        const byId = new Map(allItems.map((i) => [i.id, i]));
        setDraft(
          mine.items
            .slice()
            .sort((a, b) => a.position - b.position)
            .map((entry) => {
              const poolItem = byId.get(entry.rankItemId);
              return {
                rankItemId: entry.rankItemId,
                title: poolItem?.title ?? entry.title,
                description: poolItem?.description,
                imageUrl: poolItem?.imageUrl ?? entry.imageUrl,
                note: entry.note ?? '',
                noteOpen: Boolean(entry.note),
              };
            }),
        );
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setHasServerRanking(false);
          setDraft([]);
        } else {
          throw err;
        }
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao carregar dados do construtor.'));
    } finally {
      setIsLoading(false);
    }
  }, [rankId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const draftPositionById = useMemo(() => {
    const map = new Map<string, number>();
    draft.forEach((entry, idx) => map.set(entry.rankItemId, idx + 1));
    return map;
  }, [draft]);

  const filteredPool = useMemo(() => {
    const term = poolSearch.trim().toLowerCase();
    if (!term) return pool;
    return pool.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        (item.description?.toLowerCase().includes(term) ?? false),
    );
  }, [pool, poolSearch]);

  const includeItem = (item: RankItemResponse) => {
    if (draftPositionById.has(item.id)) return;
    setDraft((prev) => [
      ...prev,
      {
        rankItemId: item.id,
        title: item.title,
        description: item.description,
        imageUrl: item.imageUrl,
        note: '',
        noteOpen: false,
      },
    ]);
  };

  const removeItem = (itemId: string) => {
    setDraft((prev) => prev.filter((e) => e.rankItemId !== itemId));
  };

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= draft.length || fromIdx === toIdx) return;
    setDraft((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleSave = async () => {
    if (!rankId || draft.length < 2) return;
    setIsSaving(true);
    setError(null);
    try {
      await userRankingsApi.upsertMine(rankId, {
        items: draft.map((entry, idx) => ({
          rankItemId: entry.rankItemId,
          position: idx + 1,
          note: entry.note.trim() || null,
        })),
      });
      navigate(`/ranks/${rankId}`, {
        state: { notice: 'Seu ranking pessoal foi salvo e o Ranking Global foi atualizado!' },
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao salvar seu ranking pessoal.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmClearOrDelete = async () => {
    if (!rankId) return;
    if (!hasServerRanking) {
      setDraft([]);
      setConfirmClearOpen(false);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await userRankingsApi.deleteMine(rankId);
      setHasServerRanking(false);
      setDraft([]);
      setConfirmClearOpen(false);
      navigate(`/ranks/${rankId}`, {
        state: { notice: 'Seu ranking pessoal foi removido.' },
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao remover seu ranking.'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-surface flex items-center justify-center">
        <span className="font-body text-body-md text-dark-on-surface-variant">Carregando lista de itens...</span>
      </div>
    );
  }

  if (!rank) {
    return (
      <div className="min-h-screen bg-dark-surface p-8 max-w-2xl mx-auto flex flex-col gap-4">
        <ErrorBanner message={error ?? 'Rank não encontrado.'} />
        <Link to="/" className="font-label text-label-lg text-dark-primary-container hover:underline">
          Voltar à página inicial
        </Link>
      </div>
    );
  }

  const categoryIcon = getCategoryIcon(rank.category.slug);
  const posColors = ['text-gold', 'text-silver', 'text-bronze'];

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface pb-24">
      {/* Contextual Header */}
      <header className="sticky top-0 z-30 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/ranks/${rank.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface border border-dark-outline-variant transition-colors duration-state-change shrink-0"
            >
              <Icon name="arrow_back" className="text-[18px]" />
              <span className="font-label text-label-md">Voltar ao Rank</span>
            </Link>
            <div className="min-w-0 hidden sm:block">
              <p className="font-label text-label-sm text-dark-on-surface-variant">Montando Meu Ranking</p>
              <h1 className="font-title text-title-md text-dark-on-surface truncate">{rank.title}</h1>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full bg-dark-surface-container-high border border-dark-outline-variant font-label text-label-md tabular-nums shrink-0 ${
              draft.length >= 2 ? 'text-dark-tertiary' : 'text-warning'
            }`}
          >
            {draft.length} {draft.length === 1 ? 'item selecionado' : 'itens selecionados'} (mín. 2)
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <ErrorBanner message={error} onDismiss={() => setError(null)} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Searchable Pool */}
          <section className="lg:col-span-5 bg-dark-surface-container rounded-lg border border-dark-outline-variant p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-sm text-dark-on-surface">
                  Lista de Itens ({pool.length})
                </h2>
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  Adicione itens ao seu ranking ou sugira um novo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddItemOpen(true)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:border-dark-outline transition-colors duration-state-change"
              >
                <Icon name="add" className="text-[16px]" />
                <span className="font-label text-label-md">Novo item</span>
              </button>
            </div>

            <label className="relative flex items-center">
              <span className="sr-only">Pesquisar itens na lista</span>
              <Icon
                name="search"
                className="text-[18px] text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
              />
              <input
                type="search"
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                placeholder="Filtrar itens na lista..."
                className="w-full pl-10 pr-4 py-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-2.5 max-h-[620px] overflow-y-auto pr-1">
              {filteredPool.length === 0 ? (
                <p className="font-body text-body-md text-dark-on-surface-variant py-6 text-center">
                  {pool.length === 0
                    ? 'Nenhum item na lista ainda. Clique em "+ Novo item" para começar.'
                    : 'Nenhum item corresponde ao filtro.'}
                </p>
              ) : (
                filteredPool.map((item) => {
                  const pos = draftPositionById.get(item.id);
                  const imgUrl = resolveMediaUrl(item.imageUrl);
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded bg-dark-surface-container-low border border-dark-outline-variant flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={item.title}
                            className="w-10 h-14 rounded-sm object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-14 rounded-sm bg-dark-surface-container-highest flex items-center justify-center text-dark-on-surface-variant shrink-0">
                            <Icon name={categoryIcon} className="text-[18px]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-dark-on-surface truncate">{item.title}</p>
                          {pos ? (
                            <p className="font-body text-body-md text-dark-tertiary">Na posição #{pos}</p>
                          ) : item.description ? (
                            <p className="font-body text-body-md text-dark-on-surface-variant truncate">
                              {item.description}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {pos ? (
                        <span className="font-label text-label-md text-dark-tertiary shrink-0">Adicionado</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => includeItem(item)}
                          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded bg-dark-surface-container-high text-dark-primary-container border border-dark-outline-variant hover:border-dark-primary-container transition-colors duration-state-change"
                        >
                          <Icon name="add" className="text-[16px]" />
                          <span className="font-label text-label-md">Incluir</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Right Column: Drag-and-Drop Sortable Ranking */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div>
              <h2 className="font-headline text-headline-md text-dark-on-surface">Seu Ranking Pessoal</h2>
              <p className="font-body text-body-md text-dark-on-surface-variant">
                Arraste para reordenar ou use as setas. Mínimo de 2 itens.
              </p>
            </div>

            {draft.length === 0 ? (
              <div className="bg-dark-surface-container rounded-lg border border-dashed border-dark-outline p-10 text-center flex flex-col items-center gap-3">
                <Icon name="format_list_numbered" className="text-[36px] text-dark-on-surface-variant" />
                <p className="font-body text-body-lg text-dark-on-surface-variant">
                  Inclua pelo menos 2 itens da lista ao lado para montar seu ranking.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {draft.map((entry, idx) => {
                  const pos = idx + 1;
                  const imgUrl = resolveMediaUrl(entry.imageUrl);
                  const isFirst = idx === 0;
                  const isDropTarget = dragOverIndex === idx && dragIndex !== idx;

                  return (
                    <div
                      key={entry.rankItemId}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverIndex !== idx) setDragOverIndex(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null) moveItem(dragIndex, idx);
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      className={`bg-dark-surface-container rounded-md border p-4 flex flex-col gap-3 transition-colors duration-state-change ${
                        isDropTarget
                          ? 'border-dark-primary-container bg-dark-surface-container-high'
                          : isFirst
                            ? 'border-gold'
                            : 'border-dark-outline-variant'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            title="Arrastar item"
                            className="cursor-grab active:cursor-grabbing text-dark-on-surface-variant hover:text-dark-on-surface p-1"
                          >
                            <Icon name="drag_indicator" className="text-[20px]" />
                          </span>

                          <span
                            className={`font-display text-headline-lg tabular-nums w-9 shrink-0 ${
                              posColors[idx] ?? 'text-dark-on-surface-variant'
                            }`}
                          >
                            #{pos}
                          </span>

                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={entry.title}
                              className="w-11 h-14 rounded-sm object-cover shrink-0 border border-dark-outline-variant"
                            />
                          ) : (
                            <div className="w-11 h-14 rounded-sm bg-dark-surface-container-highest border border-dark-outline-variant flex items-center justify-center text-dark-on-surface-variant shrink-0">
                              <Icon name={categoryIcon} className="text-[18px]" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <h3 className="font-title text-title-md text-dark-on-surface truncate">{entry.title}</h3>
                            {entry.description && (
                              <p className="font-body text-body-md text-dark-on-surface-variant truncate">
                                {entry.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, idx - 1)}
                            aria-label={`Mover ${entry.title} para cima`}
                            className="p-1.5 rounded text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-30"
                          >
                            <Icon name="arrow_upward" className="text-[18px]" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.length - 1}
                            onClick={() => moveItem(idx, idx + 1)}
                            aria-label={`Mover ${entry.title} para baixo`}
                            className="p-1.5 rounded text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-high disabled:opacity-30"
                          >
                            <Icon name="arrow_downward" className="text-[18px]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((prev) =>
                                prev.map((e, i) => (i === idx ? { ...e, noteOpen: !e.noteOpen } : e)),
                              )
                            }
                            aria-label={`Nota pessoal para ${entry.title}`}
                            className={`p-2 rounded transition-colors duration-state-change ${
                              entry.noteOpen || entry.note
                                ? 'text-dark-primary-container bg-dark-surface-container-high'
                                : 'text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-high'
                            }`}
                          >
                            <Icon name="edit_note" className="text-[18px]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(entry.rankItemId)}
                            aria-label={`Remover ${entry.title}`}
                            className="p-2 rounded text-dark-on-surface-variant hover:text-dark-error hover:bg-dark-surface-container-high"
                          >
                            <Icon name="delete" className="text-[18px]" />
                          </button>
                        </div>
                      </div>

                      {entry.noteOpen && (
                        <div className="pl-12">
                          <label className="flex flex-col gap-1.5">
                            <span className="font-label text-label-sm text-dark-on-surface-variant">
                              Nota pessoal (opcional · {entry.note.length}/280)
                            </span>
                            <textarea
                              rows={2}
                              maxLength={280}
                              value={entry.note}
                              onChange={(e) =>
                                setDraft((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, note: e.target.value } : item)),
                                )
                              }
                              placeholder="Por que esse item está nessa posição?"
                              className="w-full px-3 py-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-dark-surface-container-low border-t border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={isSaving || (draft.length === 0 && !hasServerRanking)}
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded text-dark-error hover:bg-dark-surface-container-high transition-colors duration-state-change disabled:opacity-40"
          >
            <Icon name="delete_sweep" className="text-[18px]" />
            <span className="font-label text-label-lg">
              {hasServerRanking ? 'Limpar/Remover' : 'Limpar lista'}
            </span>
          </button>

          <button
            type="button"
            disabled={isSaving || draft.length < 2}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 transition-colors duration-state-change disabled:opacity-40"
          >
            <Icon name="check" className="text-[18px]" />
            <span className="font-label text-label-lg">
              {isSaving ? 'Salvando...' : 'Salvar Ranking'}
            </span>
          </button>
        </div>
      </div>

      <AddEditItemModal
        open={isAddItemOpen}
        rankId={rank.id}
        onClose={() => setIsAddItemOpen(false)}
        onSaved={(created) => {
          setPool((prev) => [created, ...prev]);
          includeItem(created);
        }}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title={hasServerRanking ? 'Remover seu ranking pessoal?' : 'Limpar lista atual?'}
        description={
          hasServerRanking
            ? 'Seu ranking pessoal será excluído deste Rank e o Ranking Global será recalculado.'
            : 'Os itens selecionados serão removidos deste rascunho.'
        }
        confirmLabel={hasServerRanking ? 'Remover Ranking' : 'Limpar'}
        destructive
        isBusy={isSaving}
        onConfirm={handleConfirmClearOrDelete}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}

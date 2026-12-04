import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../services/apiClient';
import { ranksApi } from '../../services/endpoints';
import type { DuplicateCheckResponse, RankDetailResponse } from '../../types/api';
import { ErrorBanner } from '../common/ErrorBanner';
import { Icon } from '../common/Icon';
import { ImageUploaderField } from './ImageUploaderField';

interface EditRankModalProps {
  open: boolean;
  rank: RankDetailResponse;
  onClose: () => void;
  onUpdated: (rank: RankDetailResponse) => void;
}

export function EditRankModal({ open, rank, onClose, onUpdated }: EditRankModalProps) {
  const [title, setTitle] = useState(rank.title);
  const [description, setDescription] = useState(rank.description ?? '');
  const [coverImageUrl, setCoverImageUrl] = useState(rank.coverImageUrl ?? '');
  const [dupCheck, setDupCheck] = useState<DuplicateCheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(rank.title);
    setDescription(rank.description ?? '');
    setCoverImageUrl(rank.coverImageUrl ?? '');
    setDupCheck(null);
    setError(null);
  }, [open, rank]);

  useEffect(() => {
    if (!open) return;
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setDupCheck(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const res = await ranksApi.check(rank.category.id, trimmed);
        if (res.exactMatch?.id === rank.id) {
          setDupCheck({ ...res, exactMatchExists: false, exactMatch: null });
        } else {
          setDupCheck({
            ...res,
            similarItems: res.similarItems.filter((s) => s.id !== rank.id),
          });
        }
      } catch {
        // Ignora erro silencioso de checagem prévia
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [open, rank.category.id, rank.id, title]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = title.trim();
    if (!trimmed) {
      setError('O título é obrigatório.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await ranksApi.update(rank.id, {
        title: trimmed,
        description: description.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
      });
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Erro ao atualizar o Rank.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-rank-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl bg-dark-surface-container rounded-lg border border-dark-outline-variant p-6 flex flex-col gap-5 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-dark-outline-variant">
          <h2 id="edit-rank-modal-title" className="font-headline text-headline-sm text-dark-on-surface">
            Editar Rank
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Título</span>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
          </label>

          {dupCheck?.exactMatchExists && dupCheck.exactMatch && (
            <div className="rounded-md bg-dark-error-container/60 border border-dark-error/60 p-3 text-dark-on-error-container font-body text-body-md">
              Já existe outro Rank com o título{' '}
              <Link to={`/ranks/${dupCheck.exactMatch.id}`} className="underline font-semibold">
                {dupCheck.exactMatch.title}
              </Link>
              .
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Descrição</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
          </label>

          <ImageUploaderField
            label="Capa do Rank"
            value={coverImageUrl}
            onChange={setCoverImageUrl}
          />

          <div className="pt-3 border-t border-dark-outline-variant flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded text-dark-on-surface-variant hover:text-dark-on-surface font-label text-label-lg"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || Boolean(dupCheck?.exactMatchExists)}
              className="px-5 py-2 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 font-label text-label-lg disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

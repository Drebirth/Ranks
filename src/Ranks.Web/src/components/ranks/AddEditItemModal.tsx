import { useEffect, useState, type FormEvent } from 'react';
import { extractErrorMessage } from '../../services/apiClient';
import { rankItemsApi } from '../../services/endpoints';
import type { DuplicateCheckResponse, RankItemResponse } from '../../types/api';
import { ErrorBanner } from '../common/ErrorBanner';
import { Icon } from '../common/Icon';
import { ImageUploaderField } from './ImageUploaderField';

interface AddEditItemModalProps {
  open: boolean;
  rankId: string;
  editingItem?: RankItemResponse | null;
  onClose: () => void;
  onSaved: (item: RankItemResponse) => void;
}

export function AddEditItemModal({ open, rankId, editingItem, onClose, onSaved }: AddEditItemModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [dupCheck, setDupCheck] = useState<DuplicateCheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(editingItem?.title ?? '');
    setDescription(editingItem?.description ?? '');
    setImageUrl(editingItem?.imageUrl ?? '');
    setDupCheck(null);
    setError(null);
  }, [open, editingItem]);

  useEffect(() => {
    if (!open) return;
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setDupCheck(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const res = await rankItemsApi.check(rankId, trimmed);
        if (editingItem && res.exactMatch?.id === editingItem.id) {
          setDupCheck({ ...res, exactMatchExists: false, exactMatch: null });
        } else {
          setDupCheck(res);
        }
      } catch {
        // Ignora erro silencioso de checagem prévia
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [open, rankId, title, editingItem]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('O título do item é obrigatório.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title: trimmedTitle,
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
      };
      const saved = editingItem
        ? await rankItemsApi.update(rankId, editingItem.id, payload)
        : await rankItemsApi.create(rankId, payload);
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Não foi possível salvar o item.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-dark-surface-container rounded-lg border border-dark-outline-variant p-6 flex flex-col gap-5 my-8">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-dark-outline-variant">
          <h2 id="item-modal-title" className="font-headline text-headline-sm text-dark-on-surface">
            {editingItem ? 'Editar item da lista' : 'Adicionar item à lista'}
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
            <span className="font-label text-label-md text-dark-on-surface">Título do item</span>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Filhos da Esperança (2006)"
              className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
          </label>

          {dupCheck?.exactMatchExists && dupCheck.exactMatch && (
            <div className="rounded-md bg-dark-error-container/60 border border-dark-error/60 p-3 flex items-start gap-2.5 text-dark-on-error-container">
              <Icon name="error" className="text-[18px] text-dark-error shrink-0 mt-0.5" />
              <p className="font-body text-body-md">
                Já existe um item chamado <strong>{dupCheck.exactMatch.title}</strong> neste Rank.
              </p>
            </div>
          )}

          {!dupCheck?.exactMatchExists && dupCheck && dupCheck.similarItems.length > 0 && (
            <div className="rounded-md bg-warning-container border border-warning p-3 flex items-start gap-2.5 text-on-warning-container">
              <Icon name="warning" className="text-[18px] text-warning shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <p className="font-label text-label-md">Itens parecidos já na lista:</p>
                <p className="font-body text-body-md">
                  {dupCheck.similarItems.map((s) => s.title).join(', ')}
                </p>
              </div>
            </div>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Descrição curta / subtítulo (opcional)</span>
            <textarea
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Alfonso Cuarón · Ficção Científica"
              className="w-full px-3.5 py-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
          </label>

          <ImageUploaderField
            label="Imagem do item (opcional)"
            value={imageUrl}
            onChange={setImageUrl}
            hint="PNG, JPG ou WebP até 5 MB"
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
              {isSubmitting ? 'Salvando...' : editingItem ? 'Salvar Alterações' : 'Adicionar Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

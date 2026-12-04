import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { ImageUploaderField } from '../components/ranks/ImageUploaderField';
import { ApiError, extractErrorMessage } from '../services/apiClient';
import { categoriesApi, ranksApi } from '../services/endpoints';
import type { CategoryResponse, DuplicateCheckResponse } from '../types/api';

export function CreateRankPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [categoryId, setCategoryId] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [itemInput, setItemInput] = useState('');
  const [initialItems, setInitialItems] = useState<string[]>([]);

  const [dupCheck, setDupCheck] = useState<DuplicateCheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    categoriesApi
      .list()
      .then((list) => {
        setCategories(list);
        if (list.length > 0) setCategoryId(list[0].id);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Erro ao carregar categorias.')));
  }, []);

  useEffect(() => {
    const trimmed = title.trim();
    if (!categoryId || trimmed.length < 2) {
      setDupCheck(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const res = await ranksApi.check(categoryId, trimmed);
        setDupCheck(res);
      } catch {
        // Ignora erro silencioso de checagem prévia
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [categoryId, title]);

  const addInitialItem = () => {
    const trimmed = itemInput.trim();
    if (!trimmed) return;
    if (initialItems.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setItemInput('');
      return;
    }
    setInitialItems((prev) => [...prev, trimmed]);
    setItemInput('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!categoryId) {
      setError('Escolha uma categoria.');
      return;
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Informe o título do Rank.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await ranksApi.create({
        categoryId,
        title: trimmedTitle,
        description: description.trim() || null,
        coverImageUrl: coverImageUrl.trim() || null,
        initialItems: initialItems.map((t) => ({ title: t })),
      });
      navigate(`/ranks/${created.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.existingId) {
        setError('Já existe um Rank com esse título nesta categoria.');
      } else {
        setError(extractErrorMessage(err, 'Erro ao criar o Rank.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      <header className="sticky top-0 z-30 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface border border-dark-outline-variant transition-colors duration-state-change"
            >
              <Icon name="arrow_back" className="text-[18px]" />
              <span className="font-label text-label-md">Voltar</span>
            </Link>
            <h1 className="font-headline text-headline-sm text-dark-on-surface">Criar Novo Rank</h1>
          </div>

          <Link to="/" className="flex items-center gap-2 text-dark-on-surface-variant hover:text-dark-on-surface">
            <span className="w-7 h-7 rounded bg-dark-primary-container text-dark-on-primary-container flex items-center justify-center">
              <Icon name="leaderboard" className="text-[16px]" />
            </span>
            <span className="font-display text-title-md text-dark-on-surface">Ranks</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form
          onSubmit={handleSubmit}
          className="bg-dark-surface-container rounded-lg border border-dark-outline-variant p-6 sm:p-8 flex flex-col gap-8"
        >
          <ErrorBanner message={error} onDismiss={() => setError(null)} />

          {/* Category Selection */}
          <fieldset className="flex flex-col gap-3">
            <legend className="font-label text-label-lg text-dark-on-surface">1. Escolha a categoria</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCategoryId(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                      selected
                        ? 'bg-dark-primary-container text-dark-on-primary-container'
                        : 'bg-dark-surface-container-high text-dark-on-surface-variant border border-dark-outline-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Title + Duplicate/Similar Banner */}
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-dark-on-surface">2. Título do Rank</span>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Melhores Filmes de Ficção Científica"
                className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
              />
            </label>

            {dupCheck?.exactMatchExists && dupCheck.exactMatch && (
              <div role="alert" className="rounded-md bg-dark-error-container/60 border border-dark-error/60 p-4 flex items-start gap-3">
                <Icon name="error" className="text-[20px] text-dark-error shrink-0 mt-0.5" />
                <div className="flex flex-col gap-2 text-dark-on-error-container">
                  <p className="font-label text-label-lg">Já existe um Rank com esse título nesta categoria</p>
                  <Link
                    to={`/ranks/${dupCheck.exactMatch.id}`}
                    className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface hover:border-dark-error font-label text-label-md"
                  >
                    <span>Abrir "{dupCheck.exactMatch.title}"</span>
                    <Icon name="open_in_new" className="text-[14px]" />
                  </Link>
                </div>
              </div>
            )}

            {!dupCheck?.exactMatchExists && dupCheck && dupCheck.similarItems.length > 0 && (
              <div role="status" className="rounded-md bg-warning-container border border-warning p-4 flex items-start gap-3">
                <Icon name="warning" className="text-[20px] text-warning shrink-0 mt-0.5" />
                <div className="flex flex-col gap-2">
                  <p className="font-label text-label-lg text-on-warning-container">Ranks parecidos já existentes</p>
                  <p className="font-body text-body-md text-on-warning-container">
                    Talvez você queira participar de um ranking já ativo antes de criar um novo:
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {dupCheck.similarItems.map((sim) => (
                      <Link
                        key={sim.id}
                        to={`/ranks/${sim.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface hover:border-warning font-label text-label-md"
                      >
                        <span>{sim.title}</span>
                        <Icon name="open_in_new" className="text-[14px]" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-dark-on-surface">3. Descrição e critérios</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explique o recorte deste ranking para orientar quem for votar..."
              className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
          </label>

          {/* Cover Dropzone or URL */}
          <ImageUploaderField
            label="4. Capa do Rank (opcional)"
            value={coverImageUrl}
            onChange={setCoverImageUrl}
            hint="PNG, JPG ou WebP até 5 MB (recomendado 16:9)"
          />

          {/* Initial Items Section */}
          <div className="flex flex-col gap-3">
            <div>
              <span className="font-label text-label-lg text-dark-on-surface">5. Itens iniciais na lista (opcional)</span>
              <p className="font-body text-body-md text-dark-on-surface-variant">
                Sugira os primeiros itens para iniciar a votação mais rápido.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                maxLength={120}
                value={itemInput}
                onChange={(e) => setItemInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addInitialItem();
                  }
                }}
                placeholder="Nome do item (ex: Blade Runner 2049)"
                className="flex-1 px-3.5 py-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
              />
              <button
                type="button"
                onClick={addInitialItem}
                className="px-4 py-2 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-dark-outline font-label text-label-lg"
              >
                Adicionar
              </button>
            </div>

            {initialItems.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {initialItems.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-2 pl-3 pr-2 py-1 rounded-full bg-dark-surface-container-highest text-dark-on-surface border border-dark-outline-variant"
                  >
                    <span className="font-label text-label-md">{item}</span>
                    <button
                      type="button"
                      aria-label={`Remover ${item}`}
                      onClick={() => setInitialItems((prev) => prev.filter((x) => x !== item))}
                      className="text-dark-on-surface-variant hover:text-dark-on-surface"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-dark-outline-variant flex items-center justify-end gap-3">
            <Link to="/" className="px-4 py-2.5 rounded text-dark-on-surface-variant hover:text-dark-on-surface font-label text-label-lg">
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || Boolean(dupCheck?.exactMatchExists)}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 transition-colors duration-state-change font-label text-label-lg disabled:opacity-50"
            >
              {isSubmitting ? 'Publicando...' : 'Publicar Rank'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

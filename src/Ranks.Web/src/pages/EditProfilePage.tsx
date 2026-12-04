import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar } from '../components/common/Avatar';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Icon } from '../components/common/Icon';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/apiClient';
import { uploadsApi, usersApi } from '../services/endpoints';

export function EditProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const handleAvatarUpload = async (file?: File | null) => {
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadsApi.uploadImage(file);
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Falha ao enviar a foto de perfil.'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setError('O nome de exibição não pode ser vazio.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await usersApi.updateMe({
        displayName: trimmedName,
        bio: bio.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
      });
      updateLocalUser(updated);
      navigate(`/u/${encodeURIComponent(updated.username)}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Não foi possível salvar as alterações.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-surface text-dark-on-surface">
      <header className="sticky top-0 z-30 bg-dark-surface-container-low border-b border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to={`/u/${encodeURIComponent(user.username)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-dark-surface-container text-dark-on-surface-variant hover:text-dark-on-surface border border-dark-outline-variant transition-colors duration-state-change"
            >
              <Icon name="arrow_back" className="text-[18px]" />
              <span className="font-label text-label-md">Voltar ao Perfil</span>
            </Link>
            <h1 className="font-headline text-headline-sm text-dark-on-surface">Editar Perfil</h1>
          </div>

          <Link to="/" className="flex items-center gap-2 text-dark-on-surface-variant hover:text-dark-on-surface">
            <span className="w-7 h-7 rounded bg-dark-primary-container text-dark-on-primary-container flex items-center justify-center">
              <Icon name="leaderboard" className="text-[16px]" />
            </span>
            <span className="font-display text-title-md text-dark-on-surface">Ranks</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form
          onSubmit={handleSubmit}
          className="bg-dark-surface-container rounded-lg border border-dark-outline-variant p-6 sm:p-8 flex flex-col gap-6"
        >
          <ErrorBanner message={error} onDismiss={() => setError(null)} />

          {/* Avatar Section */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-dark-outline-variant">
            <Avatar
              src={avatarUrl || null}
              name={displayName || user.username}
              sizeClass="w-20 h-20 text-display-md-mobile"
              className="border-2 border-dark-primary-container"
            />
            <div className="flex flex-col gap-2">
              <p className="font-title text-title-md text-dark-on-surface">Foto de perfil</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleAvatarUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:border-dark-outline font-label text-label-md"
                >
                  <Icon name="photo_camera" className="text-[16px]" />
                  <span>{isUploading ? 'Enviando...' : 'Alterar foto'}</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="px-3 py-2 rounded text-dark-on-surface-variant hover:text-dark-error font-label text-label-md"
                  >
                    Remover
                  </button>
                )}
              </div>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Nome de exibição</span>
            <input
              type="text"
              required
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Username</span>
            <div className="relative flex items-center">
              <Icon
                name="alternate_email"
                className="text-[18px] text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
              />
              <input
                type="text"
                disabled
                value={user.username}
                className="w-full pl-10 pr-3.5 py-2.5 rounded bg-dark-surface-container-low/60 border border-dark-outline-variant text-dark-on-surface-variant font-body text-body-md cursor-not-allowed"
              />
            </div>
            <span className="font-label text-label-sm text-dark-on-surface-variant">
              O username é fixo e não pode ser alterado.
            </span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-dark-on-surface">Bio</span>
            <textarea
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Conte um pouco sobre seus gostos e listas..."
              className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
            />
            <span className="font-label text-label-sm text-dark-on-surface-variant tabular-nums">
              {bio.length}/300 caracteres
            </span>
          </label>

          <div className="pt-4 border-t border-dark-outline-variant flex items-center justify-end gap-3">
            <Link
              to={`/u/${encodeURIComponent(user.username)}`}
              className="px-4 py-2.5 rounded text-dark-on-surface-variant hover:text-dark-on-surface font-label text-label-lg"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 transition-colors duration-state-change font-label text-label-lg disabled:opacity-50"
            >
              {isSaving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

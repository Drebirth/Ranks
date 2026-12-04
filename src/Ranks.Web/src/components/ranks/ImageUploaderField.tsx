import { useRef, useState, type DragEvent } from 'react';
import { extractErrorMessage } from '../../services/apiClient';
import { uploadsApi } from '../../services/endpoints';
import { resolveMediaUrl } from '../../utils/format';
import { Icon } from '../common/Icon';

interface ImageUploaderFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function ImageUploaderField({
  label,
  value,
  onChange,
  hint = 'PNG, JPG ou WebP até 5 MB',
}: ImageUploaderFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Formato não suportado. Use PNG, JPG ou WebP.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('A imagem excede o limite de 5 MB.');
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await uploadsApi.uploadImage(file);
      onChange(uploaded.url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Falha ao enviar a imagem.'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const previewUrl = resolveMediaUrl(value);
  const isUploadedImage = value.trim().startsWith('/uploads/');

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="font-label text-label-lg text-dark-on-surface">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="font-label text-label-md text-dark-on-surface-variant hover:text-dark-error"
          >
            Remover imagem
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-md border border-dashed p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors duration-state-change ${
          isDragging
            ? 'border-dark-primary-container bg-dark-surface-container-high'
            : 'border-dark-outline bg-dark-surface-container-low hover:border-dark-primary-container'
        }`}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Pré-visualização"
            className="max-h-40 rounded object-cover border border-dark-outline-variant"
          />
        ) : (
          <Icon name="cloud_upload" className="text-[32px] text-dark-on-surface-variant" />
        )}
        <p className="font-title text-title-md text-dark-on-surface">
          {isUploading
            ? 'Enviando imagem...'
            : isUploadedImage
              ? 'Imagem enviada — clique ou arraste para trocar'
              : 'Arraste uma imagem ou clique para enviar'}
        </p>
        <p className="font-body text-body-md text-dark-on-surface-variant">{hint}</p>
      </div>

      {error && <p className="font-body text-body-md text-dark-error">{error}</p>}

      {!isUploadedImage && (
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-dark-on-surface-variant">Ou cole a URL da imagem (opcional)</span>
          <input
            type="text"
            inputMode="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://..."
            className="w-full px-3.5 py-2 rounded bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-md focus:border-dark-primary-container focus:ring-1 focus:ring-dark-primary-container focus:outline-none"
          />
        </label>
      )}
    </div>
  );
}

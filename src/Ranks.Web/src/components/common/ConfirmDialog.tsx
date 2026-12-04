import { Icon } from './Icon';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  isBusy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md bg-dark-surface-container rounded-lg border border-dark-outline-variant p-6 flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <Icon
            name={destructive ? 'warning' : 'help'}
            className={`text-[22px] shrink-0 mt-0.5 ${destructive ? 'text-dark-error' : 'text-dark-primary-container'}`}
          />
          <div className="flex flex-col gap-1.5">
            <h2 id="confirm-dialog-title" className="font-headline text-headline-sm text-dark-on-surface">
              {title}
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">{description}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-dark-outline-variant">
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            className="px-4 py-2 rounded text-dark-on-surface-variant hover:text-dark-on-surface font-label text-label-lg"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className={`px-4 py-2 rounded font-label text-label-lg transition-opacity duration-state-change disabled:opacity-50 ${
              destructive
                ? 'bg-dark-error-container text-dark-on-error-container hover:opacity-90'
                : 'bg-dark-primary-container text-dark-on-primary-container hover:opacity-90'
            }`}
          >
            {isBusy ? 'Processando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

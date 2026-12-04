import { Icon } from './Icon';

interface ErrorBannerProps {
  message?: string | null;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-md bg-dark-error-container/60 border border-dark-error/60 px-4 py-3 flex items-start justify-between gap-3 text-dark-on-error-container"
    >
      <div className="flex items-start gap-2.5">
        <Icon name="error" className="text-[18px] text-dark-error shrink-0 mt-0.5" />
        <p className="font-body text-body-md">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className="text-dark-on-error-container/80 hover:text-dark-on-error-container shrink-0"
        >
          <Icon name="close" className="text-[18px]" />
        </button>
      )}
    </div>
  );
}

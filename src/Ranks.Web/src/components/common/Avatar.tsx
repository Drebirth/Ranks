import { useState } from 'react';
import { resolveMediaUrl } from '../../utils/format';

interface AvatarProps {
  src?: string | null;
  name: string;
  sizeClass?: string;
  className?: string;
}

export function Avatar({ src, name, sizeClass = 'w-8 h-8 text-label-md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);
  const initial = (name.trim().charAt(0) || '?').toUpperCase();

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={name}
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-dark-outline-variant shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${sizeClass} rounded-full bg-dark-surface-container-highest text-dark-primary border border-dark-outline-variant inline-flex items-center justify-center font-label shrink-0 ${className}`}
    >
      {initial}
    </span>
  );
}

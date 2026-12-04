import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { RankSummaryResponse } from '../../types/api';
import { formatNumber, getCategoryIcon, resolveMediaUrl } from '../../utils/format';
import { Icon } from '../common/Icon';

interface RankCardProps {
  rank: RankSummaryResponse;
  hideCreator?: boolean;
}

export function RankCard({ rank, hideCreator = false }: RankCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const coverUrl = resolveMediaUrl(rank.coverImageUrl);
  const iconName = getCategoryIcon(rank.category.slug);

  return (
    <Link
      to={`/ranks/${rank.id}`}
      className="group h-full bg-dark-surface-container rounded-md border border-dark-outline-variant overflow-hidden flex flex-col hover:border-dark-outline transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-dark-primary"
    >
      <div className="relative aspect-[16/9] w-full bg-dark-surface-container-high overflow-hidden">
        {coverUrl && !imgFailed ? (
          <img
            src={coverUrl}
            alt={`Capa de ${rank.title}`}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-surface-enter"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-dark-surface-container-high via-dark-surface-container to-dark-surface-dim flex items-center justify-center text-dark-on-surface-variant/50">
            <Icon name={iconName} className="text-[44px]" />
          </div>
        )}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-dark-surface-dim/90 text-dark-on-surface border border-dark-outline-variant font-label text-label-sm">
          {rank.category.name}
        </span>
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
        <header className="flex flex-col gap-1">
          <h2 className="font-title text-title-md text-dark-on-surface group-hover:text-dark-primary transition-colors duration-state-change text-balance">
            {rank.title}
          </h2>
          {!hideCreator && (
            <p className="font-body text-body-md text-dark-on-surface-variant">
              por @{rank.creator.username}
            </p>
          )}
        </header>

        <div className="flex items-center justify-between pt-2.5 border-t border-dark-outline-variant text-dark-on-surface-variant">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 font-label text-label-md tabular-nums">
              <Icon name="group" className="text-[15px]" />
              {formatNumber(rank.participantsCount)}
            </span>
            <span className="inline-flex items-center gap-1 font-label text-label-md tabular-nums">
              <Icon name="format_list_numbered" className="text-[15px]" />
              {formatNumber(rank.itemsCount)} {rank.itemsCount === 1 ? 'item' : 'itens'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-label text-label-md text-dark-primary-container tabular-nums">
            <Icon name="favorite" filled className="text-[15px]" />
            {formatNumber(rank.likesCount)}
          </span>
        </div>
      </div>
    </Link>
  );
}

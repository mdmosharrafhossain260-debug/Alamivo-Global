import { useEffect, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import type { AdSlot } from '../types';
import { ResilientImage } from './ResilientImage';

interface AdBannerProps {
  slotId: string;
  adSlots?: AdSlot[];
  className?: string;
  variant?: 'leaderboard' | 'sidebar' | 'inline';
  dismissible?: boolean;
  compact?: boolean;
  leaderboard728?: boolean;
}

export function AdBanner({
  slotId,
  adSlots: propSlots,
  className = '',
  variant = 'leaderboard',
  dismissible = false,
  compact = false,
  leaderboard728 = false,
}: AdBannerProps) {
  const { adSlots: ctxSlots, settings, trackAdClick, trackAdImpression, route, navigate, t } = useNews();
  const [dismissed, setDismissed] = useState(false);

  const list = propSlots || ctxSlots;
  const slot = list.find((s) => s.id === slotId);
  const canShow = Boolean(settings.allAdsEnabled && !dismissed && slot && slot.isEnabled);

  useEffect(() => {
    if (canShow && slot && route !== 'admin') {
      trackAdImpression(slot.id);
    }
  }, [canShow, slot?.id, route, trackAdImpression]);

  if (!canShow || !slot) return null;

  const isInternalTarget = Boolean(slot.targetUrl?.startsWith('/'));

  const handleInternalClick = () => {
    void trackAdClick(slot.id);
    const route = (slot.targetUrl || '/').slice(1) as 'epaper';
    navigate(route || 'home');
  };

  if (variant === 'sidebar') {
    const inner = (
      <>
        {slot.imageUrl && (
          <div className="aspect-[16/9] max-h-40 w-full mx-auto overflow-hidden bg-stone-100 dark:bg-stone-800">
            <ResilientImage
              src={slot.imageUrl}
              alt={slot.name}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
            />
          </div>
        )}
        <div className="p-2.5 space-y-1 flex flex-col items-center text-center">
          <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 line-clamp-2 group-hover:text-rose-800 dark:group-hover:text-rose-400 transition-colors">
            {slot.adText || slot.name}
          </p>
          <span className="inline-flex items-center justify-center gap-1 text-[11px] font-medium text-rose-800 dark:text-rose-400">
            {t.learnMore} <ExternalLink className="w-3 h-3" />
          </span>
        </div>
      </>
    );

    return (
      <div
        className={`relative mx-auto w-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900/90 rounded overflow-hidden text-center ${className}`}
      >
        <div className="px-3 py-1 border-b border-stone-100 dark:border-stone-800 flex items-center justify-center gap-2 text-[10px] font-medium text-stone-500 dark:text-stone-400">
          <span>{t.sponsored}</span>
          <span>·</span>
          <span className="font-mono">{slot.id}</span>
        </div>
        {dismissible && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDismissed(true);
            }}
            aria-label={t.close}
            title={t.close}
            className="absolute top-1 right-1 z-10 p-0.5 rounded bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
        {isInternalTarget || !slot.targetUrl ? (
          <button
            type="button"
            onClick={handleInternalClick}
            className="w-full text-center group block cursor-pointer"
          >
            {inner}
          </button>
        ) : (
          <a
            href={slot.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void trackAdClick(slot.id)}
            className="w-full text-center group block cursor-pointer"
          >
            {inner}
          </a>
        )}
      </div>
    );
  }

  // Dedicated full 728x90 leaderboard slot layout
  if (leaderboard728) {
    const body = (
      <div className="w-full min-h-[70px] sm:min-h-[90px] flex items-center justify-between gap-3 sm:gap-4 px-3 sm:px-4 py-2 hover:bg-stone-100/80 dark:hover:bg-stone-800/70 transition-colors">
        {slot.imageUrl && (
          <div className="w-20 sm:w-28 h-12 sm:h-[68px] rounded-sm overflow-hidden shrink-0 bg-stone-200 dark:bg-stone-800">
            <ResilientImage
              src={slot.imageUrl}
              alt={slot.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="flex-1 min-w-0 text-left space-y-0.5">
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-stone-500 dark:text-stone-400">
            <span>{t.advertisement}</span>
            <span>·</span>
            <span className="font-mono">{slot.id}</span>
            <span className="hidden sm:inline">· 728×90</span>
          </div>
          <p className="text-xs sm:text-sm font-bold text-stone-950 dark:text-stone-100 line-clamp-1">
            {slot.adText || slot.name}
          </p>
          <p className="hidden sm:block text-[11px] text-stone-600 dark:text-stone-400 truncate">
            {slot.name}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#D92027] hover:bg-[#b81b21] text-white rounded-sm shrink-0 whitespace-nowrap">
          <span>{t.explore}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </div>
    );

    return (
      <div
        className={`relative w-full max-w-[728px] min-h-[72px] sm:min-h-[90px] border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/80 rounded-sm overflow-hidden ${className}`}
      >
        {isInternalTarget || !slot.targetUrl ? (
          <button
            type="button"
            onClick={handleInternalClick}
            className="w-full block cursor-pointer"
          >
            {body}
          </button>
        ) : (
          <a
            href={slot.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void trackAdClick(slot.id)}
            className="w-full block cursor-pointer"
          >
            {body}
          </a>
        )}
      </div>
    );
  }

  const standardBody = (
    <>
      {slot.imageUrl && (
        <div
          className={`${
            compact ? 'w-14 h-9' : 'w-20 h-11'
          } rounded-sm overflow-hidden shrink-0 bg-stone-200 dark:bg-stone-800`}
        >
          <ResilientImage src={slot.imageUrl} alt={slot.name} className="w-full h-full object-cover" />
        </div>
      )}
      <div className="min-w-0 max-w-xl text-center">
        <p className="text-xs sm:text-[13px] font-semibold text-stone-900 dark:text-stone-100 line-clamp-1">
          {slot.adText || slot.name}
        </p>
        {!compact && (
          <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">{slot.name}</p>
        )}
      </div>
      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#D92027] text-white rounded-sm shrink-0 whitespace-nowrap">
        {t.explore} <ExternalLink className="w-3 h-3" />
      </span>
    </>
  );

  return (
    <div
      className={`relative mx-auto w-full max-w-[728px] border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 rounded-sm overflow-hidden text-center ${className}`}
    >
      <div className="px-3 py-0.5 flex items-center justify-center gap-2 text-[10px] text-stone-500 dark:text-stone-400 border-b border-stone-200/70 dark:border-stone-800">
        <span>{t.advertisement}</span>
        <span>·</span>
        <span className="font-mono">{slot.id}</span>
      </div>
      {dismissible && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDismissed(true);
          }}
          aria-label={t.close}
          title={t.close}
          className="absolute top-0.5 right-1 z-10 p-1 rounded hover:bg-rose-600 text-stone-500 dark:text-stone-300 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
      {isInternalTarget || !slot.targetUrl ? (
        <button
          type="button"
          onClick={handleInternalClick}
          className={`w-full flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 ${
            compact ? 'px-3 py-2 min-h-[64px]' : 'px-4 py-2.5 min-h-[72px]'
          } text-center hover:bg-stone-100/70 dark:hover:bg-stone-800/60 transition-colors cursor-pointer`}
        >
          {standardBody}
        </button>
      ) : (
        <a
          href={slot.targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void trackAdClick(slot.id)}
          className={`w-full flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 ${
            compact ? 'px-3 py-2 min-h-[64px]' : 'px-4 py-2.5 min-h-[72px]'
          } text-center hover:bg-stone-100/70 dark:hover:bg-stone-800/60 transition-colors cursor-pointer`}
        >
          {standardBody}
        </a>
      )}
    </div>
  );
}

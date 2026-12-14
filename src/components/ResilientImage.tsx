import { useState } from 'react';
import { Newspaper } from 'lucide-react';
import { useNews } from '../context/NewsContext';

interface ResilientImageProps {
  src?: string;
  alt: string;
  title?: string;
  itemProp?: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}

export function ResilientImage({
  src,
  alt,
  title,
  itemProp,
  className = '',
  fallbackLabel,
  priority = false,
  width,
  height,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { t } = useNews();

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-stone-900 via-stone-800 to-rose-950 text-stone-100 p-4 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
        title={title}
      >
        <Newspaper className="w-6 h-6 text-rose-300/80 mb-1.5 shrink-0" />
        <span className="font-serif text-xs font-semibold tracking-wide text-stone-200 line-clamp-2 max-w-[220px]">
          {fallbackLabel || alt || t.dispatchFallback}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      title={title}
      itemProp={itemProp}
      width={width}
      height={height}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`object-center transition-opacity duration-200 ${
        loaded ? 'opacity-100' : 'opacity-90'
      } ${className}`}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}

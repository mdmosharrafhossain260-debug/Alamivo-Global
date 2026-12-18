import { useEffect, useState } from 'react';
import { getRealArticleImage } from '../data/seedData';

interface ResilientImageProps {
  src?: string;
  alt: string;
  title?: string;
  itemProp?: string;
  className?: string;
  fallbackLabel?: string;
  articleId?: string;
  categoryId?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}

function buildResolvePhotoUrl(alt: string, articleId?: string, categoryId?: string, dedup = false): string {
  const params = new URLSearchParams();
  if (articleId) params.set('id', articleId);
  if (categoryId) params.set('cat', categoryId);
  if (alt) params.set('title', alt.slice(0, 140));
  if (dedup) params.set('dedup', '1');
  return `/api/news/resolve-photo?${params.toString()}`;
}

export function ResilientImage({
  src,
  alt,
  title,
  itemProp,
  className = '',
  articleId,
  categoryId,
  priority = false,
  width,
  height,
}: ResilientImageProps) {
  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const initialSrc = cleanSrc || buildResolvePhotoUrl(alt, articleId, categoryId);
  const [currentSrc, setCurrentSrc] = useState(initialSrc);
  const [attempt, setAttempt] = useState(cleanSrc ? 0 : 1);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const nextClean = typeof src === 'string' ? src.trim() : '';
    setCurrentSrc(nextClean || buildResolvePhotoUrl(alt, articleId, categoryId));
    setAttempt(nextClean ? 0 : 1);
    setLoaded(false);
  }, [src, alt, articleId, categoryId]);

  const handleError = () => {
    if (attempt === 0) {
      setAttempt(1);
      setCurrentSrc(buildResolvePhotoUrl(alt, articleId, categoryId, cleanSrc.includes('/api/news/resolve-photo')));
      return;
    }
    if (attempt === 1) {
      setAttempt(2);
      setCurrentSrc(getRealArticleImage(`${articleId || ''}:${alt}`, categoryId || 'international'));
    }
  };

  return (
    <img
      src={currentSrc}
      alt={alt}
      title={title}
      itemProp={itemProp}
      width={width}
      height={height}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={handleError}
      className={`object-center transition-opacity duration-200 ${
        loaded ? 'opacity-100' : 'opacity-95'
      } ${className}`}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
    />
  );
}

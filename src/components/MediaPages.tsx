import { useState } from 'react';
import { Camera, Play } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import { AdBanner } from './AdBanner';
import { ResilientImage } from './ResilientImage';

export function PhotoGalleryPage() {
  const { articles, adSlots, navigate, t } = useNews();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const photos = articles.slice(0, 12);
  const active = photos.find((a) => a.id === selectedId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <AdBanner slotId="AD-02" adSlots={adSlots} />
      <div className="border-b border-stone-200 dark:border-stone-800 pb-5 flex items-center gap-3">
        <Camera className="w-6 h-6 text-rose-800 dark:text-rose-400" />
        <div>
          <h1 className="font-serif text-3xl font-bold text-stone-950 dark:text-white">
            {t.photoArchiveTitle}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t.photoArchiveSubtitle}
          </p>
        </div>
      </div>

      {active && (
        <div className="bg-stone-950 text-white rounded-lg overflow-hidden p-5 space-y-4">
          <div className="aspect-[16/9] max-h-[520px] w-full overflow-hidden rounded">
            <ResilientImage
              src={active.featuredImage}
              alt={active.imageAlt || active.title}
              title={active.imageTitle || active.imageCaption || active.title}
              className="w-full h-full object-contain bg-black"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-rose-400">{active.categoryName}</span>
              <h2 className="font-serif text-xl font-bold">{active.title}</h2>
              <p className="text-xs text-stone-300">
                {active.imageCaption || active.excerpt} — {active.imagePhotographer || t.photoArchiveTitle}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('article', active.slug)}
                className="px-4 py-2 text-xs font-semibold bg-rose-800 hover:bg-rose-700 rounded cursor-pointer"
              >
                {t.readFullReport}
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="px-3 py-2 text-xs font-semibold border border-stone-700 rounded cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {photos.map((art) => (
          <article
            key={art.id}
            onClick={() => setSelectedId(art.id)}
            className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded overflow-hidden cursor-pointer group"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-stone-800">
              <ResilientImage
                src={art.featuredImage}
                alt={art.imageAlt || art.title}
                title={art.imageTitle || art.imageCaption || art.title}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
              />
            </div>
            <div className="p-4 space-y-1.5">
              <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-400">
                {t.photojournalism} · {art.categoryName}
              </span>
              <h2 className="font-serif text-base font-bold text-stone-950 dark:text-white line-clamp-2">
                {art.title}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {art.imagePhotographer || t.photoArchiveTitle}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function VideoPage() {
  const { articles, adSlots, navigate, t } = useNews();
  const videos = articles.filter((a) => Boolean(a.videoUrl));
  const displayList = videos.length > 0 ? videos : articles.slice(0, 6);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <AdBanner slotId="AD-02" adSlots={adSlots} />
      <div className="border-b border-stone-200 dark:border-stone-800 pb-5 flex items-center gap-3">
        <Play className="w-6 h-6 text-rose-800 dark:text-rose-400 fill-current" />
        <div>
          <h1 className="font-serif text-3xl font-bold text-stone-950 dark:text-white">
            {t.videoDeskTitle}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {t.videoDeskSubtitle}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayList.map((art) => (
          <article
            key={art.id}
            onClick={() => navigate('article', art.slug)}
            className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded overflow-hidden cursor-pointer group"
          >
            <div className="relative aspect-video bg-stone-900 overflow-hidden">
              <ResilientImage
                src={art.featuredImage}
                alt={art.imageAlt || art.title}
                title={art.imageTitle || art.imageCaption || art.title}
                className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform duration-200"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="w-12 h-12 rounded-full bg-rose-900/90 text-white flex items-center justify-center shadow-lg">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </span>
              </div>
            </div>
            <div className="p-4 space-y-2">
              <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-400">
                {art.categoryName}
              </span>
              <h2 className="font-serif text-base font-bold text-stone-950 dark:text-white line-clamp-2">
                {art.title}
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                {art.excerpt}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

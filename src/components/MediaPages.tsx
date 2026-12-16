import { Fragment, useState } from 'react';
import { Camera, Play } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import { AdBanner } from './AdBanner';
import { ResilientImage } from './ResilientImage';

export function PhotoGalleryPage() {
  const { articles, adSlots, navigate, t } = useNews();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const photos = articles.slice(0, 12);
  const active = photos.find((a) => a.id === selectedId);
  const photoChunks = Array.from({ length: Math.ceil(photos.length / 6) }, (_, i) =>
    photos.slice(i * 6, i * 6 + 6)
  );
  const photoSlots = ['AD-07', 'AD-MORE-TOP', 'AD-MORE-BOTTOM'];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3.5 space-y-4">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-3 flex items-center gap-3">
        <Camera className="w-6 h-6 text-rose-800 dark:text-rose-400" />
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-950 dark:text-white">
            {t.photoArchiveTitle}
          </h1>
          <p className="text-base text-stone-600 dark:text-stone-400 editorial-justify">
            {t.photoArchiveSubtitle}
          </p>
        </div>
      </div>

      {active && (
        <div className="bg-stone-950 text-white rounded-lg overflow-hidden p-3.5 space-y-3">
          <div className="aspect-[16/9] max-h-[520px] w-full overflow-hidden rounded">
            <ResilientImage
              src={active.featuredImage}
              alt={active.imageAlt || active.title}
              title={active.imageTitle || active.imageCaption || active.title}
              className="w-full h-full object-contain bg-black"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-rose-400">{active.categoryName}</span>
              <h2 className="font-serif text-2xl font-bold editorial-justify">{active.title}</h2>
              <p className="text-sm text-stone-300 editorial-justify">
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

      <div className="space-y-4">
        {photoChunks.map((group, cIdx) => (
          <Fragment key={`pg-chunk-${cIdx}`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {group.map((art) => (
                <article
                  key={art.id}
                  onClick={() => setSelectedId(art.id)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden cursor-pointer group"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.imageCaption || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                    <span className="absolute bottom-2.5 right-2.5 p-2 rounded-sm bg-black/75 text-white">
                      <Camera className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="p-3 space-y-1.5">
                    <span className="text-sm font-semibold text-rose-800 dark:text-rose-400">
                      {t.photojournalism} · {art.categoryName}
                    </span>
                    <h2 className="font-serif text-xl font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h2>
                    <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                      {art.imageCaption || art.excerpt}
                    </p>
                    <p className="text-sm text-stone-500 dark:text-stone-400 pt-0.5">
                      {art.imagePhotographer || t.photoArchiveTitle}
                    </p>
                  </div>
                </article>
              ))}
            </div>
            {(cIdx < photoChunks.length - 1 || group.length >= 6) && (
              <div className="flex justify-center">
                <AdBanner
                  slotId={photoSlots[cIdx % photoSlots.length]}
                  adSlots={adSlots}
                  compact
                  className="max-w-4xl"
                />
              </div>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export function VideoPage() {
  const { articles, adSlots, navigate, t } = useNews();
  const videos = articles.filter((a) => Boolean(a.videoUrl));
  const displayList = (
    videos.length >= 6
      ? videos
      : [...videos, ...articles.filter((a) => !a.videoUrl)]
  ).slice(0, 12);
  const videoChunks = Array.from({ length: Math.ceil(displayList.length / 6) }, (_, i) =>
    displayList.slice(i * 6, i * 6 + 6)
  );
  const videoSlots = ['AD-14', 'AD-MORE-TOP', 'AD-MORE-BOTTOM'];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3.5 space-y-4">
      <div className="bg-[#16181d] text-white rounded-sm p-3 sm:p-4 space-y-3.5">
        <div className="border-b border-stone-700/80 pb-3 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-[#D92027] text-white flex items-center justify-center shrink-0">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </span>
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white">
              {t.videoDeskTitle}
            </h1>
            <p className="text-base sm:text-lg text-stone-300 mt-0.5">
              {t.videoDeskSubtitle}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {videoChunks.map((group, cIdx) => (
            <Fragment key={`vg-chunk-${cIdx}`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {group.map((art) => (
            <article
              key={art.id}
              onClick={() => navigate('article', art.slug)}
              className="bg-stone-900/90 border border-stone-800 rounded-sm overflow-hidden cursor-pointer group flex flex-col"
            >
              <div className="relative aspect-video bg-black overflow-hidden">
                <ResilientImage
                  src={art.featuredImage}
                  alt={art.imageAlt || art.title}
                  title={art.imageTitle || art.imageCaption || art.title}
                  articleId={art.id}
                  categoryId={art.categoryId}
                  className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                  <span className="w-14 h-14 rounded-full bg-[#D92027]/95 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform duration-200">
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </span>
                </div>
              </div>
              <div className="p-3 space-y-1.5 flex-1">
                <span className="text-sm font-semibold text-rose-400">
                  {art.categoryName}
                </span>
                <h2 className="font-serif text-xl font-bold leading-snug text-white group-hover:text-rose-300 transition-colors line-clamp-2 editorial-justify">
                  {art.title}
                </h2>
                <p className="text-base text-stone-300 line-clamp-2 leading-relaxed editorial-justify">
                  {art.excerpt}
                </p>
              </div>
            </article>
          ))}
              </div>
              {(cIdx < videoChunks.length - 1 || group.length >= 6) && (
                <div className="flex justify-center">
                  <AdBanner
                    slotId={videoSlots[cIdx % videoSlots.length]}
                    adSlots={adSlots}
                    compact
                    className="max-w-4xl"
                  />
                </div>
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

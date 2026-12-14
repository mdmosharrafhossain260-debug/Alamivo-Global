import { useState } from 'react';
import { ArrowRight, Camera, Clock, Play } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import type { Article, HomepageSection } from '../types';
import { AdBanner } from './AdBanner';
import { ResilientImage } from './ResilientImage';

function formatRelativeTime(
  iso: string,
  locale: string,
  mAgo: string,
  hAgo: string,
  fmtDigits: (val: string | number) => string
): string {
  const diff = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diff < 60) {
    return fmtDigits(`${diff}${mAgo.startsWith('m') || mAgo.startsWith('分') ? mAgo : ' ' + mAgo}`);
  }
  const hrs = Math.floor(diff / 60);
  if (hrs < 24) {
    return fmtDigits(`${hrs}${hAgo.startsWith('h') || hAgo.startsWith('時') ? hAgo : ' ' + hAgo}`);
  }
  return fmtDigits(new Date(iso).toLocaleDateString(locale, { month: 'short', day: 'numeric' }));
}

export function HomePage() {
  const { articles, homepageSections, adSlots, categories, navigate, t, langMeta, fmtNum, fmtDigits } = useNews();
  const [railTab, setRailTab] = useState<'latest' | 'mostRead'>('latest');

  const enabledSections = [...homepageSections]
    .filter((s) => s.isEnabled)
    .sort((a, b) => a.order - b.order);

  const rel = (iso: string) =>
    formatRelativeTime(iso, langMeta.locale, t.mAgo, t.hAgo, fmtDigits);

  const renderSectionHeader = (
    sec: HomepageSection,
    accentClass = 'border-[#D92027]',
    darkBg = false
  ) => {
    const matchedCategory = categories.find((c) => c.id === sec.categoryId);
    return (
      <div
        className={`flex items-center justify-between gap-4 border-b pb-2 ${
          darkBg ? 'border-stone-700/80' : 'border-stone-200 dark:border-stone-800'
        }`}
      >
        <h2
          className={`font-serif text-lg sm:text-xl font-extrabold border-b-2 ${accentClass} pb-2 -mb-[9px] ${
            darkBg ? 'text-white' : 'text-stone-950 dark:text-white'
          }`}
        >
          {sec.title}
        </h2>
        {matchedCategory && (
          <button
            type="button"
            onClick={() => navigate('category', matchedCategory.slug)}
            className={`inline-flex items-center gap-1 text-xs font-bold hover:underline whitespace-nowrap cursor-pointer ${
              darkBg ? 'text-rose-400' : 'text-[#D92027] dark:text-rose-400'
            }`}
          >
            <span>
              {t.moreIn} {matchedCategory.name}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
        {sec.type === 'video' && (
          <button
            type="button"
            onClick={() => navigate('video')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#D92027] dark:text-rose-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>{t.allVideoBriefs}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
        {sec.type === 'photo_gallery' && (
          <button
            type="button"
            onClick={() => navigate('photo-gallery')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>{t.openArchive}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  const renderSection = (sec: HomepageSection) => {
    if (sec.type === 'hero') {
      const featured = articles.filter((a) => a.isFeatured);
      const lead = featured[0] || articles[0];
      const pool = articles.filter((a) => a.id !== lead?.id);
      const leftStack = (featured.length > 3 ? featured.slice(1, 4) : pool.slice(0, 3)).filter(Boolean);
      const leftIds = new Set(leftStack.map((a) => a.id));
      const subLeads = pool.filter((a) => !leftIds.has(a.id)).slice(0, 2);

      const latestRail = articles.slice(0, 6);
      const mostReadRail = [...articles]
        .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
        .slice(0, 6);
      const activeRail = railTab === 'latest' ? latestRail : mostReadRail;

      if (!lead) return null;

      return (
        <section key={sec.id} className="space-y-4">
          <div className="flex justify-center">
            <AdBanner slotId="AD-02" adSlots={adSlots} className="max-w-4xl" />
          </div>

          {/* Prothom Alo Compact 3-Column Front Page Lead Grid (Left 3 + Center 6 + Right 3) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-5 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800 border-b border-stone-200 dark:border-stone-800 pb-6">
            {/* Left Column: Compact Stacked Dispatches + Bottom Left Sidebar Ad Parallel to AD-11 */}
            <div className="lg:col-span-3 lg:pr-4 flex flex-col justify-between space-y-4 order-2 lg:order-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4 lg:gap-0 divide-y sm:divide-y-0 lg:divide-y divide-stone-200 dark:divide-stone-800">
                {leftStack.map((art, idx) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="py-3 first:pt-0 last:pb-0 sm:py-0 lg:py-3 lg:first:pt-0 lg:last:pb-0 group cursor-pointer space-y-1.5"
                  >
                    {idx === 0 ? (
                      <div className="aspect-[16/9] max-h-36 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                        <ResilientImage
                          src={art.featuredImage}
                          alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5">
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <span className="text-[10.5px] font-bold text-[#D92027] dark:text-rose-400">
                            {art.categoryName}
                          </span>
                          <h2 className="font-serif text-[14px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-3">
                            {art.title}
                          </h2>
                        </div>
                        <div className="w-20 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                          <ResilientImage
                            src={art.featuredImage}
                            alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                        </div>
                      </div>
                    )}

                    {idx === 0 && (
                      <>
                        <div className="flex items-center gap-1.5 text-[10.5px] text-stone-500 dark:text-stone-400">
                          <span className="font-bold text-[#D92027] dark:text-rose-400">
                            {art.categoryName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{rel(art.publishedAt)}</span>
                        </div>
                        <h2 className="font-serif text-base font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2">
                          {art.title}
                        </h2>
                        <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                          {art.excerpt}
                        </p>
                      </>
                    )}
                    {idx !== 0 && (
                      <div className="flex items-center gap-1.5 text-[10.5px] text-stone-500 dark:text-stone-400">
                        <span>{rel(art.publishedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{fmtNum(art.readingTimeMinutes)} {t.minRead}</span>
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {/* Left Sidebar Ad Matching AD-11 Directly Across the Row */}
              <AdBanner slotId="AD-22" adSlots={adSlots} variant="sidebar" />
            </div>

            {/* Center Column: Dominant Compact Lead + 2 Sub-Leads */}
            <div className="lg:col-span-6 lg:px-5 flex flex-col justify-between order-1 lg:order-2">
              <article
                onClick={() => navigate('article', lead.slug)}
                className="group cursor-pointer space-y-2.5"
              >
                <div className="aspect-[16/9] max-h-[290px] w-full overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                  <ResilientImage
                    src={lead.featuredImage}
                    alt={lead.imageAlt || lead.title} title={lead.imageTitle || lead.title}
                    priority
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  <span className="font-bold text-[#D92027] dark:text-rose-400">
                    {lead.categoryName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{rel(lead.publishedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{fmtNum(lead.readingTimeMinutes)} {t.minRead}</span>
                </div>
                <h1 className="font-serif text-xl sm:text-2xl lg:text-[1.85rem] font-extrabold leading-[1.22] text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors">
                  {lead.title}
                </h1>
                <p className="text-[13px] sm:text-sm text-stone-600 dark:text-stone-300 leading-snug line-clamp-2">
                  {lead.excerpt}
                </p>
                <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                  <span>{t.by} {lead.authorName}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#D92027] dark:text-rose-400">
                    {t.readDispatch} <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </article>

              {subLeads.length > 0 && (
                <div className="mt-4 pt-3.5 border-t border-stone-200 dark:border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:divide-x divide-stone-200 dark:divide-stone-800">
                  {subLeads.map((sub, i) => (
                    <article
                      key={sub.id}
                      onClick={() => navigate('article', sub.slug)}
                      className={`group cursor-pointer space-y-1.5 ${i === 1 ? 'sm:pl-4' : ''}`}
                    >
                      <div className="aspect-[16/9] max-h-28 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                        <ResilientImage
                          src={sub.featuredImage}
                          alt={sub.imageAlt || sub.title} title={sub.imageTitle || sub.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 text-[10.5px] text-stone-500 dark:text-stone-400">
                        <span className="font-bold text-[#D92027] dark:text-rose-400">
                          {sub.categoryName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rel(sub.publishedAt)}</span>
                      </div>
                      <h2 className="font-serif text-[14.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2">
                        {sub.title}
                      </h2>
                      <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                        {sub.excerpt}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Latest / Most Read Tabs + AD-11 */}
            <aside className="lg:col-span-3 lg:pl-4 flex flex-col justify-between space-y-4 order-3">
              <div>
                <div className="flex items-center border-b border-stone-200 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => setRailTab('latest')}
                    className={`flex-1 py-1.5 text-xs font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                      railTab === 'latest'
                        ? 'border-[#D92027] text-stone-950 dark:text-white'
                        : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                    }`}
                  >
                    {t.latest}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRailTab('mostRead')}
                    className={`flex-1 py-1.5 text-xs font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                      railTab === 'mostRead'
                        ? 'border-[#D92027] text-stone-950 dark:text-white'
                        : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                    }`}
                  >
                    {t.mostRead}
                  </button>
                </div>

                <div className="divide-y divide-stone-200 dark:divide-stone-800 mt-1">
                  {activeRail.map((art, index) => (
                    <article
                      key={art.id}
                      onClick={() => navigate('article', art.slug)}
                      className="py-2.5 group cursor-pointer flex items-start gap-2.5"
                    >
                      <span className="font-serif text-base font-extrabold text-stone-300 dark:text-stone-600 group-hover:text-[#D92027] tabular-nums leading-none pt-0.5 transition-colors">
                        {fmtDigits(String(index + 1))}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <h3 className="font-serif text-[13px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2">
                          {art.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-[10.5px] text-stone-500 dark:text-stone-400">
                          <span>{art.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rel(art.publishedAt)}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="pt-2 border-t border-stone-200 dark:border-stone-800 text-right">
                  <button
                    type="button"
                    onClick={() => navigate('latest')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#D92027] dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    <span>{t.allStories}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <AdBanner slotId="AD-11" adSlots={adSlots} variant="sidebar" />
            </aside>
          </div>
        </section>
      );
    }

    const sectionArticles: Article[] = sec.categoryId
      ? articles.filter(
          (a) =>
            a.categoryId === sec.categoryId ||
            a.categoryName.toLowerCase() === sec.categoryId?.toLowerCase()
        )
      : articles;

    const list = (
      sec.type === 'video'
        ? articles.filter((a) => Boolean(a.videoUrl))
        : sec.type === 'trending'
        ? articles.filter((a) => a.isTrending)
        : sectionArticles
    ).slice(0, sec.postCount || 5);

    if (list.length === 0) return null;

    const sectionAdTop =
      sec.adEnabled && sec.adSlotId ? (
        <div className="flex justify-center">
          <AdBanner slotId={sec.adSlotId} adSlots={adSlots} className="max-w-4xl" />
        </div>
      ) : null;

    const key = sec.categoryId || sec.type;

    // 1. BANGLADESH: Asymmetric 3-Column Feature Split (Lead Left + Thumbnail Stack Mid + Text Wire Right)
    if (key === 'bangladesh') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec)}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="lg:col-span-5 lg:pr-5 group cursor-pointer space-y-2"
            >
              <div className="aspect-[16/9] max-h-52 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                <ResilientImage
                  src={list[0].featuredImage}
                  alt={list[0].imageAlt || list[0].title} title={list[0].imageTitle || list[0].title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                <span className="font-bold text-[#D92027] dark:text-rose-400">{list[0].categoryName}</span>
                <span>·</span>
                <span>{rel(list[0].publishedAt)}</span>
              </div>
              <h3 className="font-serif text-lg font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] line-clamp-2">
                {list[0].title}
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2 leading-snug">
                {list[0].excerpt}
              </p>
            </article>

            <div className="lg:col-span-4 lg:px-5 divide-y divide-stone-200 dark:divide-stone-800">
              {list.slice(1, 3).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-3 first:pt-0 last:pb-0 group cursor-pointer flex items-start gap-3"
                >
                  <div className="w-20 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-serif text-[14px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] line-clamp-2">
                      {art.title}
                    </h3>
                    <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-3 lg:pl-5 divide-y divide-stone-200 dark:divide-stone-800">
              {list.slice(3, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-3 first:pt-0 last:pb-0 group cursor-pointer space-y-1"
                >
                  <span className="text-[10.5px] font-semibold text-[#D92027] dark:text-rose-400">
                    {art.authorName} · {rel(art.publishedAt)}
                  </span>
                  <h3 className="font-serif text-[14px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] line-clamp-2">
                    {art.title}
                  </h3>
                  <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                    {art.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 2. POLITICS: Horizontal Spotlight Banner Top + 4 Compact Cards Strip Below
    if (key === 'politics') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-rose-700')}
          <div className="space-y-4">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-stone-50 dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer"
            >
              <div className="md:col-span-5 aspect-[16/9] max-h-52 w-full overflow-hidden bg-stone-200 dark:bg-stone-800">
                <ResilientImage
                  src={list[0].featuredImage}
                  alt={list[0].imageAlt || list[0].title} title={list[0].imageTitle || list[0].title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="md:col-span-7 p-4 flex flex-col justify-center space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                  <span>{list[0].categoryName}</span>
                  <span>·</span>
                  <span className="text-stone-500 dark:text-stone-400">{rel(list[0].publishedAt)}</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027]">
                  {list[0].title}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 line-clamp-2 leading-snug">
                  {list[0].excerpt}
                </p>
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  {t.by} {list[0].authorName}
                </span>
              </div>
            </article>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {list.slice(1, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="border-t-2 border-stone-300 dark:border-stone-700 hover:border-[#D92027] pt-2.5 group cursor-pointer space-y-1.5 transition-colors"
                >
                  <div className="aspect-[16/10] max-h-28 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <h4 className="font-serif text-[14px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] line-clamp-2">
                    {art.title}
                  </h4>
                  <span className="block text-[10.5px] text-stone-500 dark:text-stone-400">
                    {art.authorName} · {rel(art.publishedAt)}
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 3. ECONOMY: 2 Asymmetric Visual Cards Left + 3 Numbered Financial Ledger Rows Right
    if (key === 'economy') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-emerald-700')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] max-h-36 w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-3 space-y-1.5">
                      <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                        {art.categoryName} · {rel(art.publishedAt)}
                      </span>
                      <h3 className="font-serif text-[15px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 line-clamp-2">
                        {art.title}
                      </h3>
                      <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                        {art.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="px-3 py-2 border-t border-stone-200/70 dark:border-stone-800 text-[10.5px] text-stone-500 dark:text-stone-400 flex justify-between">
                    <span>{art.authorName}</span>
                    <span className="tabular-nums">{fmtNum(art.readingTimeMinutes)} {t.minRead}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm divide-y divide-stone-200 dark:divide-stone-800 px-3.5">
              {list.slice(2, 5).map((art, i) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-3 group cursor-pointer flex items-center gap-3"
                >
                  <span className="font-mono text-lg font-extrabold text-emerald-700/40 dark:text-emerald-500/40 group-hover:text-emerald-700 tabular-nums shrink-0">
                    {fmtDigits(`0${i + 1}`)}
                  </span>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <h4 className="font-serif text-[14px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 line-clamp-2">
                      {art.title}
                    </h4>
                    <span className="block text-[10.5px] text-stone-500 dark:text-stone-400">
                      {art.authorName} · {rel(art.publishedAt)}
                    </span>
                  </div>
                  <div className="w-16 aspect-square overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 4. INTERNATIONAL: Deep Slate Global Bureau Band (1 Left Global Hero + 2x2 Right Mini Grid)
    if (key === 'international') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          <div className="bg-slate-900 text-white rounded-sm p-4 sm:p-5 space-y-4">
            {renderSectionHeader(sec, 'border-sky-400', true)}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <article
                onClick={() => navigate('article', list[0].slug)}
                className="lg:col-span-5 group cursor-pointer flex flex-col justify-between bg-slate-800/70 rounded-sm overflow-hidden border border-slate-700/60"
              >
                <div className="aspect-[16/9] max-h-52 w-full overflow-hidden bg-slate-800">
                  <ResilientImage
                    src={list[0].featuredImage}
                    alt={list[0].imageAlt || list[0].title} title={list[0].imageTitle || list[0].title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-3.5 space-y-1.5">
                  <span className="text-[10.5px] font-bold text-sky-400">
                    {list[0].categoryName} · {rel(list[0].publishedAt)}
                  </span>
                  <h3 className="font-serif text-lg font-bold leading-snug text-white group-hover:text-sky-300 line-clamp-2">
                    {list[0].title}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-2 leading-snug">{list[0].excerpt}</p>
                </div>
              </article>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {list.slice(1, 5).map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 rounded-sm p-3 group cursor-pointer flex items-start gap-2.5 transition-colors"
                  >
                    <div className="w-20 aspect-[4/3] overflow-hidden rounded-sm bg-slate-700 shrink-0">
                      <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h4 className="font-serif text-[13.5px] font-bold leading-snug text-slate-100 group-hover:text-sky-300 line-clamp-2">
                        {art.title}
                      </h4>
                      <span className="block text-[10.5px] text-slate-400">
                        {art.authorName} · {rel(art.publishedAt)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    // 5. SPORTS: Matchday Green Arena (Top 2 Feature Action Cards + Bottom 3 Horizontal Ticker Cards)
    if (key === 'sports') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-emerald-600')}
          <div className="bg-emerald-950/[0.04] dark:bg-emerald-950/20 border border-emerald-800/20 rounded-sm p-3.5 sm:p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer grid grid-cols-1 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5 aspect-[16/10] sm:aspect-[4/3] w-full h-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <div className="sm:col-span-7 p-3 flex flex-col justify-center space-y-1.5">
                    <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-400">
                      {art.categoryName} · {rel(art.publishedAt)}
                    </span>
                    <h3 className="font-serif text-[15px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-emerald-700 line-clamp-2">
                      {art.title}
                    </h3>
                    <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-emerald-800/15">
              {list.slice(2, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 px-3 py-2.5 rounded-sm border border-stone-200 dark:border-stone-800 group cursor-pointer flex items-center gap-2.5"
                >
                  <div className="w-16 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h4 className="font-serif text-[13px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 line-clamp-2">
                      {art.title}
                    </h4>
                    <span className="block text-[10px] text-stone-500 dark:text-stone-400">
                      {rel(art.publishedAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 6. PHOTO GALLERY: Dark Cinema Mosaic
    if (sec.type === 'photo_gallery') {
      const leadPhoto = list[0];
      const otherPhotos = list.slice(1, 5);
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          <div className="bg-[#16181d] text-white rounded-sm p-4 sm:p-5 space-y-4">
            {renderSectionHeader(sec, 'border-[#D92027]', true)}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {leadPhoto && (
                <article
                  onClick={() => navigate('article', leadPhoto.slug)}
                  className="lg:col-span-6 group cursor-pointer space-y-2"
                >
                  <div className="relative aspect-[16/9] max-h-60 w-full overflow-hidden rounded-sm bg-stone-800">
                    <ResilientImage
                      src={leadPhoto.featuredImage}
                      alt={leadPhoto.imageAlt || leadPhoto.title} title={leadPhoto.imageTitle || leadPhoto.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <span className="absolute bottom-2.5 right-2.5 p-1.5 rounded-sm bg-black/75 text-white">
                      <Camera className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold leading-snug text-white group-hover:text-rose-300 transition-colors line-clamp-2">
                    {leadPhoto.title}
                  </h3>
                  <p className="text-xs text-stone-300 line-clamp-2 leading-snug">{leadPhoto.excerpt}</p>
                </article>
              )}
              <div className="lg:col-span-6 grid grid-cols-2 gap-3">
                {otherPhotos.map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="group cursor-pointer space-y-1.5"
                  >
                    <div className="relative aspect-[16/10] max-h-28 w-full overflow-hidden rounded-sm bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                      <span className="absolute bottom-1.5 right-1.5 p-1 rounded-sm bg-black/75 text-white">
                        <Camera className="w-3 h-3" />
                      </span>
                    </div>
                    <h4 className="font-serif text-[13px] font-bold leading-snug text-stone-100 group-hover:text-rose-300 transition-colors line-clamp-2">
                      {art.title}
                    </h4>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    // 7. VIDEO: Main Studio Player Preview Left + 4 Playlist Items Right
    if (sec.type === 'video' || key === 'video') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec)}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="lg:col-span-6 group cursor-pointer space-y-2"
            >
              <div className="relative aspect-[16/9] max-h-60 w-full overflow-hidden rounded-sm bg-stone-900">
                <ResilientImage
                  src={list[0].featuredImage}
                  alt={list[0].imageAlt || list[0].title} title={list[0].imageTitle || list[0].title}
                  className="w-full h-full object-cover opacity-90 group-hover:scale-[1.02] transition-transform duration-200"
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full bg-[#D92027] text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </span>
                </span>
              </div>
              <h3 className="font-serif text-lg font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] line-clamp-2">
                {list[0].title}
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                {list[0].excerpt}
              </p>
            </article>

            <div className="lg:col-span-6 divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded-sm px-3.5">
              {list.slice(1, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-2.5 group cursor-pointer flex items-center gap-3"
                >
                  <div className="relative w-24 aspect-[16/10] overflow-hidden rounded-sm bg-stone-900 shrink-0">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 left-1 w-5 h-5 rounded-full bg-[#D92027] text-white flex items-center justify-center">
                      <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h4 className="font-serif text-[13.5px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] line-clamp-2">
                      {art.title}
                    </h4>
                    <span className="block text-[10.5px] text-stone-500 dark:text-stone-400">
                      {art.categoryName} · {rel(art.publishedAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 8. TECHNOLOGY: 2 Top Indigo Split Tech Cards + 3 Text-First Spec Briefs Below
    if (key === 'technology') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-indigo-600')}
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="p-3 bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-800/50 rounded-sm group cursor-pointer flex items-start gap-3"
                >
                  <div className="w-28 aspect-[4/3] overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800 shrink-0">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="text-[10.5px] font-bold text-indigo-700 dark:text-indigo-400">
                      {art.categoryName} · {rel(art.publishedAt)}
                    </span>
                    <h3 className="font-serif text-[15px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 line-clamp-2">
                      {art.title}
                    </h3>
                    <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {list.slice(2, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="p-3 border border-stone-200 dark:border-stone-800 rounded-sm bg-white dark:bg-stone-900 hover:border-indigo-500 group cursor-pointer space-y-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between text-[10.5px] text-stone-500 dark:text-stone-400">
                    <span className="font-bold text-indigo-700 dark:text-indigo-400">{art.authorName}</span>
                    <span>{rel(art.publishedAt)}</span>
                  </div>
                  <h4 className="font-serif text-[14px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-indigo-600 line-clamp-2">
                    {art.title}
                  </h4>
                  <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                    {art.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 9. ENTERTAINMENT: 5 Magazine Overlay Portrait Cards
    if (key === 'entertainment') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-pink-600')}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {list.map((art) => (
              <article
                key={art.id}
                onClick={() => navigate('article', art.slug)}
                className="relative aspect-[4/5] max-h-56 w-full overflow-hidden rounded-sm bg-stone-900 group cursor-pointer"
              >
                <ResilientImage
                  src={art.featuredImage}
                  alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent p-3 flex flex-col justify-end space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-pink-300">
                    {art.categoryName}
                  </span>
                  <h3 className="font-serif text-[13.5px] font-bold leading-snug text-white group-hover:text-pink-200 line-clamp-3">
                    {art.title}
                  </h3>
                </div>
              </article>
            ))}
          </div>
        </section>
      );
    }

    // 10. EDUCATION: Left Numbered Academic Index (3 Stories) + Right 2 Campus Cards
    if (key === 'education') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-sky-600')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-sky-50/50 dark:bg-sky-950/20 border border-sky-200/70 dark:border-sky-900/50 rounded-sm divide-y divide-sky-200/60 dark:divide-sky-900/50 px-4">
              {list.slice(0, 3).map((art, i) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-3 group cursor-pointer flex items-start gap-3"
                >
                  <span className="font-serif text-xl font-extrabold text-sky-700/60 dark:text-sky-400/60 tabular-nums leading-none pt-0.5">
                    {fmtDigits(String(i + 1))}
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-serif text-[14.5px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-sky-700 line-clamp-2">
                      {art.title}
                    </h3>
                    <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {list.slice(3, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden bg-white dark:bg-stone-900 group cursor-pointer"
                >
                  <div className="aspect-[16/10] max-h-36 w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-3 space-y-1.5">
                    <span className="text-[10.5px] font-bold text-sky-700 dark:text-sky-400">
                      {art.authorName} · {rel(art.publishedAt)}
                    </span>
                    <h4 className="font-serif text-[15px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-sky-700 line-clamp-2">
                      {art.title}
                    </h4>
                    <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 11. LIFESTYLE: Editorial Centerpiece Spotlight (2 Compact Flanks Left + 1 Big Centerpiece + 2 Compact Flanks Right)
    if (key === 'lifestyle') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-violet-600')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
            <div className="lg:col-span-3 lg:pr-4 grid grid-cols-2 lg:grid-cols-1 gap-3.5 lg:gap-0 lg:divide-y divide-stone-200 dark:divide-stone-800">
              {list.slice(1, 3).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="lg:py-3 lg:first:pt-0 lg:last:pb-0 group cursor-pointer space-y-1.5"
                >
                  <div className="aspect-[16/10] max-h-24 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                  <h4 className="font-serif text-[14px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-violet-700 line-clamp-2">
                    {art.title}
                  </h4>
                  <span className="block text-[10.5px] text-stone-500 dark:text-stone-400">{rel(art.publishedAt)}</span>
                </article>
              ))}
            </div>

            <article
              onClick={() => navigate('article', list[0].slug)}
              className="lg:col-span-6 lg:px-5 group cursor-pointer space-y-2 text-center"
            >
              <div className="aspect-[16/9] max-h-60 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                <ResilientImage src={list[0].featuredImage} alt={list[0].imageAlt || list[0].title} title={list[0].imageTitle || list[0].title} className="w-full h-full object-cover" />
              </div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                {list[0].categoryName}
              </span>
              <h3 className="font-serif text-xl font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-violet-700">
                {list[0].title}
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 line-clamp-2 leading-snug">
                {list[0].excerpt}
              </p>
            </article>

            <div className="lg:col-span-3 lg:pl-4 grid grid-cols-2 lg:grid-cols-1 gap-3.5 lg:gap-0 lg:divide-y divide-stone-200 dark:divide-stone-800">
              {list.slice(3, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="lg:py-3 lg:first:pt-0 lg:last:pb-0 group cursor-pointer space-y-1.5"
                >
                  <div className="aspect-[16/10] max-h-24 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                  <h4 className="font-serif text-[14px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-violet-700 line-clamp-2">
                    {art.title}
                  </h4>
                  <span className="block text-[10.5px] text-stone-500 dark:text-stone-400">{rel(art.publishedAt)}</span>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 12. HEALTH: Soft Teal Horizontal Briefing Strip (1 Top Banner + 2x2 Compact Horizontal Cards)
    if (key === 'health') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-teal-600')}
          <div className="bg-teal-50/40 dark:bg-teal-950/15 border border-teal-200/70 dark:border-teal-900/40 rounded-sm p-3.5 sm:p-4 space-y-3.5">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="flex flex-col sm:flex-row items-center gap-4 pb-3 border-b border-teal-200/60 dark:border-teal-900/40 group cursor-pointer"
            >
              <div className="w-full sm:w-56 aspect-[16/10] max-h-32 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800 shrink-0">
                <ResilientImage src={list[0].featuredImage} alt={list[0].imageAlt || list[0].title} title={list[0].imageTitle || list[0].title} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <span className="text-[10.5px] font-bold text-teal-700 dark:text-teal-400">
                  {list[0].categoryName} · {rel(list[0].publishedAt)}
                </span>
                <h3 className="font-serif text-lg font-bold leading-snug text-stone-950 dark:text-white group-hover:text-teal-700">
                  {list[0].title}
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2 leading-snug">
                  {list[0].excerpt}
                </p>
              </div>
            </article>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {list.slice(1, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 p-2.5 rounded-sm border border-stone-200 dark:border-stone-800 flex items-center gap-3 group cursor-pointer"
                >
                  <div className="w-20 aspect-square overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h4 className="font-serif text-[14px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-teal-700 line-clamp-2">
                      {art.title}
                    </h4>
                    <span className="block text-[10.5px] text-stone-500 dark:text-stone-400">
                      {art.authorName} · {rel(art.publishedAt)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 13. CRIME & LAW: Investigative Dossier (2 Red-Accent Left Cards + 3 Compact Case Rows Right)
    if (key === 'crime') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-rose-800')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 space-y-3">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="border-l-4 border-[#D92027] bg-stone-50 dark:bg-stone-900 p-3 rounded-r-sm flex items-start gap-3 group cursor-pointer"
                >
                  <div className="w-24 aspect-[4/3] overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800 shrink-0">
                    <ResilientImage src={art.featuredImage} alt={art.imageAlt || art.title} title={art.imageTitle || art.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="text-[10.5px] font-bold text-[#D92027] dark:text-rose-400">
                      {art.authorName} · {rel(art.publishedAt)}
                    </span>
                    <h3 className="font-serif text-[15px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] line-clamp-2">
                      {art.title}
                    </h3>
                    <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-6 border border-stone-200 dark:border-stone-800 rounded-sm divide-y divide-stone-200 dark:divide-stone-800 px-3.5 bg-white dark:bg-stone-900">
              {list.slice(2, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-3 group cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between text-[10.5px] text-stone-500 dark:text-stone-400">
                    <span className="font-bold text-rose-800 dark:text-rose-400">{art.categoryName}</span>
                    <span>{rel(art.publishedAt)}</span>
                  </div>
                  <h4 className="font-serif text-[14.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] line-clamp-2">
                    {art.title}
                  </h4>
                  <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-1">
                    {art.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 14. OPINION: Warm Broadsheet Editorial Columns (Author Monograms + Text Focus)
    if (sec.type === 'opinion' || key === 'opinion') {
      return (
        <section key={sec.id} className="space-y-4">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-amber-700')}
          <div className="bg-[#FAF8F4] dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-sm p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
              {list.map((art, i) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className={`group cursor-pointer flex flex-col justify-between space-y-2.5 ${
                    i === 0 ? 'lg:pr-3.5' : i === list.length - 1 ? 'lg:pl-3.5' : 'lg:px-3.5'
                  }`}
                >
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#D92027] dark:text-rose-400">
                      {t.editorialCommentary}
                    </span>
                    <h3 className="font-serif text-[15px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-3">
                      {art.title}
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2 leading-snug">
                      {art.excerpt}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-stone-200/70 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                    <span className="font-semibold text-stone-800 dark:text-stone-200 truncate">
                      {art.authorName}
                    </span>
                    <span className="tabular-nums shrink-0">{fmtNum(art.readingTimeMinutes)} {t.minRead}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 15. BUSINESS & DEFAULT GRID: Classic 5-Column Divided Broadsheet Row
    return (
      <section key={sec.id} className="space-y-4">
        {sectionAdTop}
        {renderSectionHeader(sec)}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
          {list.map((art, idx) => (
            <article
              key={art.id}
              onClick={() => navigate('article', art.slug)}
              className={`group cursor-pointer flex flex-col justify-between space-y-2 ${
                idx === 0 ? 'lg:pr-3.5' : idx === list.length - 1 ? 'lg:pl-3.5' : 'lg:px-3.5'
              }`}
            >
              <div className="space-y-1.5">
                <div className="aspect-[16/9] max-h-28 w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                  <ResilientImage
                    src={art.featuredImage}
                    alt={art.imageAlt || art.title} title={art.imageTitle || art.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-[10.5px] text-stone-500 dark:text-stone-400">
                  <span className="font-bold text-[#D92027] dark:text-rose-400 truncate">
                    {art.categoryName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0">{rel(art.publishedAt)}</span>
                </div>
                <h3 className="font-serif text-[14.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2">
                  {art.title}
                </h3>
                <p className="text-[11.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-snug">
                  {art.excerpt}
                </p>
              </div>
              <div className="pt-1 flex items-center justify-between text-[10.5px] text-stone-500 dark:text-stone-400">
                <span className="truncate">{art.authorName}</span>
                <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                  <Clock className="w-2.5 h-2.5" /> {fmtNum(art.readingTimeMinutes)} {t.minRead}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-7">
      {enabledSections.map((sec) => renderSection(sec))}
    </div>
  );
}

import { Fragment, useEffect, useState } from 'react';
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
  fmtDigits: (val: string | number) => string,
  nowMs: number
): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diff = Math.max(1, Math.floor((nowMs - ts) / 60000));
  if (diff < 60) {
    return fmtDigits(`${diff}${mAgo.startsWith('m') || mAgo.startsWith('分') ? mAgo : ' ' + mAgo}`);
  }
  const hrs = Math.floor(diff / 60);
  if (hrs < 24) {
    return fmtDigits(`${hrs}${hAgo.startsWith('h') || hAgo.startsWith('時') ? hAgo : ' ' + hAgo}`);
  }
  return fmtDigits(new Date(ts).toLocaleDateString(locale, { month: 'short', day: 'numeric' }));
}

export function HomePage() {
  const { articles, homepageSections, adSlots, categories, navigate, t, langMeta, fmtNum, fmtDigits } = useNews();
  const [railTab, setRailTab] = useState<'latest' | 'mostRead'>('latest');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [chronologicalLimit, setChronologicalLimit] = useState(20);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const enabledSections = [...homepageSections]
    .filter((s) => s.isEnabled)
    .sort((a, b) => a.order - b.order);

  const rel = (iso: string) =>
    formatRelativeTime(iso, langMeta.locale, t.mAgo, t.hAgo, fmtDigits, nowMs);

  const fmtTimeStamp = (iso: string) => {
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return '';
    const d = new Date(ts);
    const sameDay = new Date(nowMs).toDateString() === d.toDateString();
    const timePart = d.toLocaleTimeString(langMeta.locale, { hour: '2-digit', minute: '2-digit' });
    if (sameDay) return fmtDigits(timePart);
    const datePart = d.toLocaleDateString(langMeta.locale, { month: 'short', day: 'numeric' });
    return fmtDigits(`${datePart}, ${timePart}`);
  };

  const renderSectionHeader = (
    sec: HomepageSection,
    accentClass = 'border-[#D92027]',
    darkBg = false
  ) => {
    const matchedCategory = categories.find((c) => c.id === sec.categoryId);
    return (
      <div
        className={`flex items-center justify-between gap-4 border-b pb-1.5 ${
          darkBg ? 'border-stone-700/80' : 'border-stone-200 dark:border-stone-800'
        }`}
      >
        <h2
          className={`font-serif text-2xl sm:text-[1.75rem] font-extrabold border-b-2 ${accentClass} pb-1.5 -mb-[7px] ${
            darkBg ? 'text-white' : 'text-stone-950 dark:text-white'
          }`}
        >
          {sec.title}
        </h2>
        {matchedCategory && (
          <button
            type="button"
            onClick={() => navigate('category', matchedCategory.slug)}
            className={`inline-flex items-center gap-1 text-[15px] font-bold hover:underline whitespace-nowrap cursor-pointer ${
              darkBg ? 'text-rose-400' : 'text-[#D92027] dark:text-rose-400'
            }`}
          >
            <span>
              {t.moreIn} {matchedCategory.name}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
        {sec.type === 'video' && (
          <button
            type="button"
            onClick={() => navigate('video')}
            className={`inline-flex items-center gap-1 text-[15px] font-bold hover:underline whitespace-nowrap cursor-pointer ${
              darkBg ? 'text-rose-400' : 'text-[#D92027] dark:text-rose-400'
            }`}
          >
            <span>{t.allVideoBriefs}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
        {sec.type === 'photo_gallery' && (
          <button
            type="button"
            onClick={() => navigate('photo-gallery')}
            className={`inline-flex items-center gap-1 text-[15px] font-bold hover:underline whitespace-nowrap cursor-pointer ${
              darkBg ? 'text-rose-400' : 'text-[#D92027] dark:text-rose-400'
            }`}
          >
            <span>{t.openArchive}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  const renderSectionBody = (sec: HomepageSection) => {
    if (sec.type === 'hero') {
      const newestArticle = articles[0];
      const newestPubMs = newestArticle ? Date.parse(newestArticle.publishedAt) || 0 : 0;
      const featured = articles.filter((a) => {
        if (!a.isFeatured) return false;
        const fMs = Date.parse(a.publishedAt) || 0;
        return newestPubMs - fMs <= 5 * 60_000;
      });
      const lead = featured[0] || newestArticle;
      const pool = articles.filter((a) => a.id !== lead?.id);
      const featuredIds = new Set(featured.map((a) => a.id));
      const leftStack = (
        featured.length > 3
          ? featured.slice(1, 4)
          : [...featured.slice(1), ...pool.filter((a) => !featuredIds.has(a.id))].slice(0, 3)
      ).filter(Boolean);
      const leftIds = new Set(leftStack.map((a) => a.id));
      const subLeads = pool.filter((a) => !leftIds.has(a.id)).slice(0, 2);

      const latestRail = articles.slice(0, 6);
      const mostReadRail = [...articles]
        .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
        .slice(0, 6);
      const activeRail = railTab === 'latest' ? latestRail : mostReadRail;

      if (!lead) return null;

      return (
        <section key={sec.id} className="space-y-1.5">
          {/* 3-Column Broadsheet Front Page Lead Grid (Left 3 + Center 6 + Right 3) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-2 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800 border-b border-stone-200 dark:border-stone-800 pb-2.5">
            {/* Left Column: Stacked Dispatches + Bottom Left Sidebar Ad */}
            <div className="lg:col-span-3 lg:pr-3 flex flex-col justify-between space-y-2 order-2 lg:order-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2 lg:gap-0 divide-y sm:divide-y-0 lg:divide-y divide-stone-200 dark:divide-stone-800">
                {leftStack.map((art, idx) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="py-1.5 first:pt-0 last:pb-0 sm:py-0 lg:py-1.5 lg:first:pt-0 lg:last:pb-0 group cursor-pointer space-y-1"
                  >
                    {idx === 0 ? (
                      <div className="aspect-[16/9] max-h-[145px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                        <ResilientImage
                          src={art.featuredImage}
                          alt={art.imageAlt || art.title}
                          title={art.imageTitle || art.title}
                          articleId={art.id}
                          categoryId={art.categoryId}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5">
                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="text-sm font-bold text-[#D92027] dark:text-rose-400">
                            {art.categoryName}
                          </span>
                          <h2 className="font-serif text-[18.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-3 editorial-justify">
                            {art.title}
                          </h2>
                        </div>
                        <div className="w-22 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                          <ResilientImage
                            src={art.featuredImage}
                            alt={art.imageAlt || art.title}
                            title={art.imageTitle || art.title}
                            articleId={art.id}
                            categoryId={art.categoryId}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                        </div>
                      </div>
                    )}

                    {idx === 0 ? (
                      <>
                        <div className="flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                          <span className="font-bold text-[#D92027] dark:text-rose-400">
                            {art.categoryName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{rel(art.publishedAt)}</span>
                        </div>
                        <h2 className="font-serif text-[20px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2 editorial-justify">
                          {art.title}
                        </h2>
                        <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                          {art.excerpt}
                        </p>
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                        <span>{rel(art.publishedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{fmtNum(art.readingTimeMinutes)} {t.minRead}</span>
                      </div>
                    )}
                  </article>
                ))}
              </div>

              <AdBanner slotId="AD-22" adSlots={adSlots} variant="sidebar" />
            </div>

            {/* Center Column: Dominant Lead + 2 Sub-Leads */}
            <div className="lg:col-span-6 lg:px-3.5 flex flex-col justify-between order-1 lg:order-2">
              <article
                onClick={() => navigate('article', lead.slug)}
                className="group cursor-pointer space-y-1.5"
              >
                <div className="aspect-[2/1] max-h-[250px] w-full overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                  <ResilientImage
                    src={lead.featuredImage}
                    alt={lead.imageAlt || lead.title}
                    title={lead.imageTitle || lead.title}
                    articleId={lead.id}
                    categoryId={lead.categoryId}
                    priority
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-stone-500 dark:text-stone-400">
                  <span className="font-bold text-[#D92027] dark:text-rose-400">
                    {lead.categoryName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{rel(lead.publishedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{fmtNum(lead.readingTimeMinutes)} {t.minRead}</span>
                </div>
                <h1 className="font-serif text-[1.8rem] sm:text-4xl lg:text-[2.45rem] font-extrabold leading-[1.24] text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors editorial-justify">
                  {lead.title}
                </h1>
                <p className="text-[17px] sm:text-lg text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-3 editorial-justify">
                  {lead.excerpt}
                </p>
                <div className="flex items-center justify-between text-sm text-stone-500 dark:text-stone-400 pt-0.5">
                  <span>{t.by} {lead.authorName}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#D92027] dark:text-rose-400">
                    {t.readDispatch} <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </article>

              {subLeads.length > 0 && (
                <div className="mt-2 pt-2 border-t border-stone-200 dark:border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:divide-x divide-stone-200 dark:divide-stone-800">
                  {subLeads.map((sub, i) => (
                    <article
                      key={sub.id}
                      onClick={() => navigate('article', sub.slug)}
                      className={`group cursor-pointer space-y-1 ${i === 1 ? 'sm:pl-2.5' : ''}`}
                    >
                      <div className="aspect-[16/9] max-h-[135px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                        <ResilientImage
                          src={sub.featuredImage}
                          alt={sub.imageAlt || sub.title}
                          title={sub.imageTitle || sub.title}
                          articleId={sub.id}
                          categoryId={sub.categoryId}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                        <span className="font-bold text-[#D92027] dark:text-rose-400">
                          {sub.categoryName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rel(sub.publishedAt)}</span>
                      </div>
                      <h2 className="font-serif text-[19px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2 editorial-justify">
                        {sub.title}
                      </h2>
                      <p className="text-[15.5px] text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                        {sub.excerpt}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Latest / Most Read Tabs + AD-11 */}
            <aside className="lg:col-span-3 lg:pl-3 flex flex-col justify-between space-y-2 order-3">
              <div>
                <div className="flex items-center border-b border-stone-200 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => setRailTab('latest')}
                    className={`flex-1 py-1.5 text-[15.5px] font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer whitespace-nowrap ${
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
                    className={`flex-1 py-1.5 text-[15.5px] font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer whitespace-nowrap ${
                      railTab === 'mostRead'
                        ? 'border-[#D92027] text-stone-950 dark:text-white'
                        : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                    }`}
                  >
                    {t.mostRead}
                  </button>
                </div>

                <div className="divide-y divide-stone-200 dark:divide-stone-800 mt-0.5">
                  {activeRail.map((art, index) => (
                    <article
                      key={art.id}
                      onClick={() => navigate('article', art.slug)}
                      className="py-1.5 group cursor-pointer flex items-start gap-2"
                    >
                      <span className="w-4 shrink-0 font-serif text-lg font-extrabold text-stone-300 dark:text-stone-600 group-hover:text-[#D92027] tabular-nums leading-none pt-0.5 transition-colors">
                        {fmtDigits(String(index + 1))}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="font-serif text-[16.5px] sm:text-[17px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2 editorial-justify">
                          {art.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-[13.5px] text-stone-500 dark:text-stone-400">
                          <span className="truncate">{art.categoryName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{rel(art.publishedAt)}</span>
                        </div>
                      </div>
                      <div className="w-20 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0 border border-stone-200/70 dark:border-stone-800">
                        <ResilientImage
                          src={art.featuredImage}
                          alt={art.imageAlt || art.title}
                          title={art.imageTitle || art.title}
                          articleId={art.id}
                          categoryId={art.categoryId}
                          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-200"
                        />
                      </div>
                    </article>
                  ))}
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
        ? [
            ...articles.filter((a) => Boolean(a.videoUrl)),
            ...articles.filter((a) => !a.videoUrl),
          ]
        : sec.type === 'trending'
        ? articles.filter((a) => a.isTrending)
        : sectionArticles
    ).slice(0, sec.postCount || 5);

    if (list.length === 0) return null;

    const sectionAdTop = null;

    const key = sec.categoryId || sec.type;

    // 1. BANGLADESH: Asymmetric 3-Column Broadsheet Split
    if (key === 'bangladesh') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec)}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="lg:col-span-5 lg:pr-3 group cursor-pointer space-y-1"
            >
              <div className="aspect-[16/9] max-h-[165px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                <ResilientImage
                  src={list[0].featuredImage}
                  alt={list[0].imageAlt || list[0].title}
                  title={list[0].imageTitle || list[0].title}
                  articleId={list[0].id}
                  categoryId={list[0].categoryId}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                <span className="font-bold text-[#D92027] dark:text-rose-400">{list[0].categoryName}</span>
                <span>·</span>
                <span>{rel(list[0].publishedAt)}</span>
              </div>
              <h3 className="font-serif text-xl sm:text-[1.6rem] font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                {list[0].title}
              </h3>
              <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-3 leading-relaxed editorial-justify">
                {list[0].excerpt}
              </p>
            </article>

            <div className="lg:col-span-4 lg:px-3 divide-y divide-stone-200 dark:divide-stone-800">
              {list.slice(1, 3).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-2 first:pt-0 last:pb-0 group cursor-pointer flex items-start gap-2.5"
                >
                  <div className="w-24 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-serif text-[18px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-3 lg:pl-3 divide-y divide-stone-200 dark:divide-stone-800">
              {list.slice(3, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-2 first:pt-0 last:pb-0 group cursor-pointer space-y-1"
                >
                  <span className="text-sm font-semibold text-[#D92027] dark:text-rose-400">
                    {art.authorName} · {rel(art.publishedAt)}
                  </span>
                  <h3 className="font-serif text-[18px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                    {art.title}
                  </h3>
                  <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                    {art.excerpt}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 2. POLITICS: Horizontal 12-Col Feature Banner + 4-Col Editorial Grid Below
    if (key === 'politics') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-rose-700')}
          <div className="space-y-2">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="grid grid-cols-1 md:grid-cols-12 items-stretch bg-[#FAF8F4] dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer"
            >
              <div className="md:col-span-5 min-h-[120px] max-h-[165px] aspect-[16/9] md:aspect-auto w-full overflow-hidden bg-stone-200 dark:bg-stone-800">
                <ResilientImage
                  src={list[0].featuredImage}
                  alt={list[0].imageAlt || list[0].title}
                  title={list[0].imageTitle || list[0].title}
                  articleId={list[0].id}
                  categoryId={list[0].categoryId}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="md:col-span-7 p-2.5 sm:p-3 flex flex-col justify-center space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-400">
                  <span>{list[0].categoryName}</span>
                  <span>·</span>
                  <span className="text-stone-500 dark:text-stone-400 font-medium">{rel(list[0].publishedAt)}</span>
                </div>
                <h3 className="font-serif text-2xl sm:text-[1.7rem] font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 editorial-justify">
                  {list[0].title}
                </h3>
                <p className="text-base sm:text-[17px] text-stone-600 dark:text-stone-300 line-clamp-3 leading-relaxed editorial-justify">
                  {list[0].excerpt}
                </p>
                <span className="text-sm text-stone-500 dark:text-stone-400 pt-0.5">
                  {t.by} {list[0].authorName} · {fmtNum(list[0].readingTimeMinutes)} {t.minRead}
                </span>
              </div>
            </article>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {list.slice(1, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:border-[#D92027]/60 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="aspect-[16/9] max-h-[120px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2 sm:p-2.5 space-y-1">
                      <h4 className="font-serif text-[18px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h4>
                      <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                        {art.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="px-3 py-1.5 border-t border-stone-100 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400">
                    {art.authorName} · {rel(art.publishedAt)}
                  </div>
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
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-emerald-700')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] max-h-[145px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2.5 space-y-1">
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {art.categoryName} · {rel(art.publishedAt)}
                      </span>
                      <h3 className="font-serif text-[19.5px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h3>
                      <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                        {art.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 border-t border-stone-200/70 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400 flex justify-between">
                    <span>{art.authorName}</span>
                    <span className="tabular-nums">{fmtNum(art.readingTimeMinutes)} {t.minRead}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-5 bg-[#FAF8F4] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm divide-y divide-stone-200 dark:divide-stone-800 px-2.5">
              {list.slice(2, 5).map((art, i) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-2 group cursor-pointer flex items-center gap-2.5"
                >
                  <span className="font-mono text-xl font-extrabold text-emerald-700/50 dark:text-emerald-500/50 group-hover:text-emerald-700 tabular-nums shrink-0">
                    {fmtDigits(`0${i + 1}`)}
                  </span>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h4>
                    <span className="block text-sm text-stone-500 dark:text-stone-400">
                      {art.authorName} · {rel(art.publishedAt)}
                    </span>
                  </div>
                  <div className="w-20 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 4. INTERNATIONAL: Clean White Global Bureau Band
    if (key === 'international') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-950 dark:text-white rounded-sm p-2.5 sm:p-3 space-y-2">
            {renderSectionHeader(sec, 'border-sky-600 dark:border-sky-400')}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
              <article
                onClick={() => navigate('article', list[0].slug)}
                className="lg:col-span-5 group cursor-pointer flex flex-col justify-between bg-white dark:bg-stone-800/70 rounded-sm overflow-hidden border border-stone-200 dark:border-slate-700/60"
              >
                <div className="aspect-[16/9] max-h-[160px] w-full overflow-hidden bg-stone-100 dark:bg-slate-800">
                  <ResilientImage
                    src={list[0].featuredImage}
                    alt={list[0].imageAlt || list[0].title}
                    title={list[0].imageTitle || list[0].title}
                    articleId={list[0].id}
                    categoryId={list[0].categoryId}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-2.5 space-y-1">
                  <span className="text-sm font-bold text-sky-700 dark:text-sky-400">
                    {list[0].categoryName} · {rel(list[0].publishedAt)}
                  </span>
                  <h3 className="font-serif text-xl sm:text-[1.45rem] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 line-clamp-2 editorial-justify">
                    {list[0].title}
                  </h3>
                  <p className="text-base text-stone-600 dark:text-slate-300 line-clamp-2 leading-relaxed editorial-justify">{list[0].excerpt}</p>
                </div>
              </article>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {list.slice(1, 5).map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="bg-white dark:bg-slate-800/50 hover:bg-stone-50 dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-700/50 rounded-sm p-2 group cursor-pointer flex items-start gap-2.5 transition-colors"
                  >
                    <div className="w-24 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-slate-700 shrink-0">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-300 line-clamp-2 editorial-justify">
                        {art.title}
                      </h4>
                      <span className="block text-sm text-stone-500 dark:text-slate-400">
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

    // 5. SPORTS: Clean Gallery Surface (Top 2 Feature Split + Bottom 3 Crisp Match Cards)
    if (key === 'sports') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-emerald-700')}
          <div className="bg-[#FAF8F4] dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 rounded-sm p-2.5 space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer grid grid-cols-1 sm:grid-cols-12 items-stretch"
                >
                  <div className="sm:col-span-5 aspect-[16/9] sm:aspect-auto min-h-[115px] max-h-[145px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <div className="sm:col-span-7 p-2.5 flex flex-col justify-center space-y-1">
                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {art.categoryName} · {rel(art.publishedAt)}
                    </span>
                    <h3 className="font-serif text-[19px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
              {list.slice(2, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 p-2 rounded-sm border border-stone-200 dark:border-stone-800 group cursor-pointer flex items-center gap-2.5"
                >
                  <div className="w-22 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h4 className="font-serif text-[17px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h4>
                    <span className="block text-sm text-stone-500 dark:text-stone-400">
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
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-950 dark:text-white rounded-sm p-2.5 sm:p-3 space-y-2">
            {renderSectionHeader(sec, 'border-[#D92027]')}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
              {leadPhoto && (
                <article
                  onClick={() => navigate('article', leadPhoto.slug)}
                  className="lg:col-span-6 group cursor-pointer flex flex-col justify-between space-y-1.5"
                >
                  <div className="space-y-1.5">
                    <div className="relative aspect-[16/9] max-h-[210px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={leadPhoto.featuredImage}
                        alt={leadPhoto.imageAlt || leadPhoto.title}
                        title={leadPhoto.imageTitle || leadPhoto.title}
                        articleId={leadPhoto.id}
                        categoryId={leadPhoto.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <span className="absolute bottom-2.5 right-2.5 p-1.5 rounded-sm bg-black/75 text-white">
                        <Camera className="w-4 h-4" />
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl sm:text-[1.7rem] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2 editorial-justify">
                      {leadPhoto.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed editorial-justify">{leadPhoto.excerpt}</p>
                  </div>
                  <span className="text-sm text-stone-500 dark:text-stone-400">
                    {leadPhoto.categoryName} · {rel(leadPhoto.publishedAt)}
                  </span>
                </article>
              )}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {otherPhotos.map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="group cursor-pointer space-y-1"
                  >
                    <div className="relative aspect-[16/9] max-h-[120px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                      <span className="absolute bottom-2 right-2 p-1.5 rounded-sm bg-black/75 text-white">
                        <Camera className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2 editorial-justify">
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

    // 7. VIDEO GALLERY: Clean White Cinema Mosaic with Dead-Center Play Buttons
    if (sec.type === 'video' || key === 'video') {
      const leadVideo = list[0];
      const otherVideos = list.slice(1, 5);
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-950 dark:text-white rounded-sm p-2.5 sm:p-3 space-y-2">
            {renderSectionHeader(sec, 'border-[#D92027]')}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
              {leadVideo && (
                <article
                  onClick={() => navigate('article', leadVideo.slug)}
                  className="lg:col-span-6 group cursor-pointer flex flex-col justify-between space-y-1.5"
                >
                  <div className="space-y-1.5">
                    <div className="relative aspect-[16/9] max-h-[210px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={leadVideo.featuredImage}
                        alt={leadVideo.imageAlt || leadVideo.title}
                        title={leadVideo.imageTitle || leadVideo.title}
                        articleId={leadVideo.id}
                        categoryId={leadVideo.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <span className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <span className="w-14 h-14 rounded-full bg-[#D92027]/95 text-white flex items-center justify-center shadow-2xl ring-4 ring-white/20 group-hover:scale-110 transition-transform">
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        </span>
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl sm:text-[1.7rem] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2 editorial-justify">
                      {leadVideo.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed editorial-justify">
                      {leadVideo.excerpt}
                    </p>
                  </div>
                  <span className="text-sm text-stone-500 dark:text-stone-400">
                    {leadVideo.categoryName} · {rel(leadVideo.publishedAt)}
                  </span>
                </article>
              )}

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {otherVideos.map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="group cursor-pointer space-y-1"
                  >
                    <div className="relative aspect-[16/9] max-h-[120px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                      <span className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <span className="w-11 h-11 rounded-full bg-[#D92027]/95 text-white flex items-center justify-center shadow-lg ring-2 ring-white/25 group-hover:scale-110 transition-transform">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </span>
                      </span>
                    </div>
                    <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-2 editorial-justify">
                      {art.title}
                    </h4>
                    <span className="block text-sm text-stone-500 dark:text-stone-400">
                      {art.categoryName} · {rel(art.publishedAt)}
                    </span>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    // 8. TECHNOLOGY: Clean 2 Top Split Cards + 3 Crisp Visual Tech Briefs Below
    if (key === 'technology') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-indigo-700')}
          <div className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:border-indigo-600/60 rounded-sm overflow-hidden group cursor-pointer grid grid-cols-1 sm:grid-cols-12 items-stretch transition-colors"
                >
                  <div className="sm:col-span-5 aspect-[16/9] sm:aspect-auto min-h-[115px] max-h-[145px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <div className="sm:col-span-7 p-2.5 flex flex-col justify-center space-y-1">
                    <span className="text-sm font-bold text-indigo-700 dark:text-indigo-400">
                      {art.categoryName} · {rel(art.publishedAt)}
                    </span>
                    <h3 className="font-serif text-[19.5px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 line-clamp-2 editorial-justify">
                      {art.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {list.slice(2, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="p-2 border border-stone-200 dark:border-stone-800 rounded-sm bg-white dark:bg-stone-900 hover:border-indigo-600/60 group cursor-pointer flex items-start gap-2.5 transition-colors"
                >
                  <div className="w-22 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 line-clamp-2 editorial-justify">
                      {art.title}
                    </h4>
                    <span className="block text-sm text-stone-500 dark:text-stone-400">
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

    // 9. ENTERTAINMENT: 5 Magazine Overlay Portrait Cards
    if (key === 'entertainment') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-pink-600')}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {list.map((art) => (
              <article
                key={art.id}
                onClick={() => navigate('article', art.slug)}
                className="relative aspect-[4/3] max-h-[200px] w-full overflow-hidden rounded-sm bg-stone-900 group cursor-pointer"
              >
                <ResilientImage
                  src={art.featuredImage}
                  alt={art.imageAlt || art.title}
                  title={art.imageTitle || art.title}
                  articleId={art.id}
                  categoryId={art.categoryId}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent p-2.5 flex flex-col justify-end space-y-1">
                  <span className="text-[13px] font-bold uppercase tracking-wide text-pink-300">
                    {art.categoryName}
                  </span>
                  <h3 className="font-serif text-[17.5px] font-bold leading-snug text-white group-hover:text-pink-200 line-clamp-3 editorial-justify">
                    {art.title}
                  </h3>
                </div>
              </article>
            ))}
          </div>
        </section>
      );
    }

    // 10. EDUCATION: Left Numbered Academic Index on Warm Archival Paper + Right 2 Campus Cards
    if (key === 'education') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-sky-700')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
            <div className="lg:col-span-5 bg-[#FAF8F4] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm divide-y divide-stone-200 dark:divide-stone-800 px-2.5">
              {list.slice(0, 3).map((art, i) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-2 group cursor-pointer flex items-start gap-2.5"
                >
                  <span className="font-serif text-2xl font-extrabold text-sky-700/60 dark:text-sky-400/60 tabular-nums leading-none pt-0.5 shrink-0">
                    {fmtDigits(String(i + 1))}
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-serif text-[18px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {list.slice(3, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden bg-white dark:bg-stone-900 group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] max-h-[140px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2.5 space-y-1">
                      <span className="text-sm font-bold text-sky-700 dark:text-sky-400">
                        {art.authorName} · {rel(art.publishedAt)}
                      </span>
                      <h4 className="font-serif text-[19px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h4>
                      <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                        {art.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="px-3 py-1.5 border-t border-stone-100 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400">
                    {fmtNum(art.readingTimeMinutes)} {t.minRead}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 11. LIFESTYLE: Asymmetric Magazine Spotlight (Left Visual Hero + Right 2x2 Photo Grid)
    if (key === 'lifestyle') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-violet-700')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="lg:col-span-6 bg-[#FAF8F4] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/9] max-h-[195px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                  <ResilientImage
                    src={list[0].featuredImage}
                    alt={list[0].imageAlt || list[0].title}
                    title={list[0].imageTitle || list[0].title}
                    articleId={list[0].id}
                    categoryId={list[0].categoryId}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-2.5 space-y-1">
                  <span className="inline-block text-sm font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                    {list[0].categoryName} · {rel(list[0].publishedAt)}
                  </span>
                  <h3 className="font-serif text-2xl sm:text-[1.7rem] font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-violet-700 dark:group-hover:text-violet-400 editorial-justify">
                    {list[0].title}
                  </h3>
                  <p className="text-base sm:text-[17px] text-stone-600 dark:text-stone-300 line-clamp-3 leading-relaxed editorial-justify">
                    {list[0].excerpt}
                  </p>
                </div>
              </div>
              <div className="px-2.5 py-1.5 border-t border-stone-200 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400 flex justify-between">
                <span>{t.by} {list[0].authorName}</span>
                <span className="tabular-nums">{fmtNum(list[0].readingTimeMinutes)} {t.minRead}</span>
              </div>
            </article>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {list.slice(1, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] max-h-[120px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2 sm:p-2.5 space-y-1">
                      <h4 className="font-serif text-[18px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-violet-700 dark:group-hover:text-violet-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h4>
                      <span className="block text-sm text-stone-500 dark:text-stone-400">
                        {art.authorName} · {rel(art.publishedAt)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 12. HEALTH: Clean Gallery Wellness Briefing (1 Horizontal Feature + 2x2 Crisp Briefing Cards)
    if (key === 'health') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-teal-700')}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm p-2.5 space-y-2">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="grid grid-cols-1 sm:grid-cols-12 items-stretch gap-2.5 pb-2 border-b border-stone-200 dark:border-stone-800 group cursor-pointer"
            >
              <div className="sm:col-span-4 aspect-[16/9] max-h-[145px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                <ResilientImage
                  src={list[0].featuredImage}
                  alt={list[0].imageAlt || list[0].title}
                  title={list[0].imageTitle || list[0].title}
                  articleId={list[0].id}
                  categoryId={list[0].categoryId}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="sm:col-span-8 flex flex-col justify-center space-y-1">
                <span className="text-sm font-bold text-teal-700 dark:text-teal-400">
                  {list[0].categoryName} · {rel(list[0].publishedAt)}
                </span>
                <h3 className="font-serif text-xl sm:text-[1.6rem] font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 editorial-justify">
                  {list[0].title}
                </h3>
                <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed editorial-justify">
                  {list[0].excerpt}
                </p>
              </div>
            </article>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {list.slice(1, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-[#FAF8F4] dark:bg-stone-900/70 p-2 rounded-sm border border-stone-200 dark:border-stone-800 flex items-center gap-2.5 group cursor-pointer"
                >
                  <div className="w-24 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h4>
                    <span className="block text-sm text-stone-500 dark:text-stone-400">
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

    // 13. CRIME & LAW: Clean Investigative Dossier (Zero Left-Accent Bars)
    if (key === 'crime') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-rose-800')}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-stretch">
            <div className="lg:col-span-7 space-y-2">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-[#FAF8F4] dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 p-2.5 rounded-sm flex flex-col sm:flex-row items-start gap-2.5 group cursor-pointer"
                >
                  <div className="w-full sm:w-36 aspect-[16/9] max-h-[135px] sm:aspect-[4/3] overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="text-sm font-bold text-[#D92027] dark:text-rose-400">
                      {art.authorName} · {rel(art.publishedAt)}
                    </span>
                    <h3 className="font-serif text-[19.5px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                      {art.excerpt}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="lg:col-span-5 border border-stone-200 dark:border-stone-800 rounded-sm divide-y divide-stone-200 dark:divide-stone-800 px-2.5 bg-white dark:bg-stone-900">
              {list.slice(2, 5).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="py-2 group cursor-pointer flex items-center gap-2.5"
                >
                  <div className="w-20 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={art.featuredImage}
                      alt={art.imageAlt || art.title}
                      title={art.imageTitle || art.title}
                      articleId={art.id}
                      categoryId={art.categoryId}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between text-sm text-stone-500 dark:text-stone-400">
                      <span className="font-bold text-rose-800 dark:text-rose-400">{art.categoryName}</span>
                      <span>{rel(art.publishedAt)}</span>
                    </div>
                    <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h4>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 14. NATIONAL: 2 Top Visual Feature Cards + 3 Regional Hairline Dispatch Cards Below
    if (key === 'national') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec)}
          <div className="space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {list.slice(0, 2).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] max-h-[175px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2.5 space-y-1">
                      <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
                        <span className="font-bold text-[#D92027] dark:text-rose-400">{art.categoryName}</span>
                        <span>·</span>
                        <span>{rel(art.publishedAt)}</span>
                      </div>
                      <h3 className="font-serif text-xl sm:text-[1.45rem] font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h3>
                      <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                        {art.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 border-t border-stone-100 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400 flex justify-between">
                    <span>{art.authorName}</span>
                    <span>{fmtNum(art.readingTimeMinutes)} {t.minRead}</span>
                  </div>
                </article>
              ))}
            </div>

            {list.length > 2 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {list.slice(2, 5).map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="bg-[#FAF8F4] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm p-2 group cursor-pointer flex items-center gap-2.5"
                  >
                    <div className="w-24 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h4>
                      <span className="block text-sm text-stone-500 dark:text-stone-400">
                        {rel(art.publishedAt)}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    // 15. JOBS & CAREER: Clean Opportunity Spotlight + 3 Practical Career Grids
    if (key === 'jobs') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-amber-700')}
          <div className="space-y-2">
            <article
              onClick={() => navigate('article', list[0].slug)}
              className="grid grid-cols-1 md:grid-cols-12 items-stretch bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer"
            >
              <div className="md:col-span-5 min-h-[120px] max-h-[160px] aspect-[16/9] md:aspect-auto w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                <ResilientImage
                  src={list[0].featuredImage}
                  alt={list[0].imageAlt || list[0].title}
                  title={list[0].imageTitle || list[0].title}
                  articleId={list[0].id}
                  categoryId={list[0].categoryId}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="md:col-span-7 p-2.5 sm:p-3 flex flex-col justify-center space-y-1">
                <span className="text-sm font-bold text-amber-700 dark:text-amber-400">
                  {list[0].categoryName} · {rel(list[0].publishedAt)}
                </span>
                <h3 className="font-serif text-2xl sm:text-[1.7rem] font-extrabold leading-snug text-stone-950 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-400 editorial-justify">
                  {list[0].title}
                </h3>
                <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed editorial-justify">
                  {list[0].excerpt}
                </p>
                <span className="text-sm text-stone-500 dark:text-stone-400">
                  {t.by} {list[0].authorName}
                </span>
              </div>
            </article>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {list.slice(1, 4).map((art) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] max-h-[125px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2.5 space-y-1">
                      <h4 className="font-serif text-[18.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-amber-700 dark:group-hover:text-amber-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h4>
                      <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                        {art.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="px-3 py-1.5 border-t border-stone-100 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400">
                    {art.authorName} · {rel(art.publishedAt)}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 16. FAITH & HERITAGE (RELIGION): Warm Archival Broadsheet Feature
    if (key === 'religion') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-emerald-800')}
          <div className="bg-[#FAF8F4] dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 rounded-sm p-2.5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
              <article
                onClick={() => navigate('article', list[0].slug)}
                className="lg:col-span-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] max-h-[155px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientImage
                      src={list[0].featuredImage}
                      alt={list[0].imageAlt || list[0].title}
                      title={list[0].imageTitle || list[0].title}
                      articleId={list[0].id}
                      categoryId={list[0].categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                  <div className="p-2.5 space-y-1">
                    <span className="text-sm font-bold text-emerald-800 dark:text-emerald-400">
                      {list[0].categoryName} · {rel(list[0].publishedAt)}
                    </span>
                    <h3 className="font-serif text-xl sm:text-[1.45rem] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-emerald-800 dark:group-hover:text-emerald-400 line-clamp-2 editorial-justify">
                      {list[0].title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-3 leading-relaxed editorial-justify">
                      {list[0].excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 border-t border-stone-100 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400">
                  {t.by} {list[0].authorName}
                </div>
              </article>

              <div className="lg:col-span-7 divide-y divide-stone-200 dark:divide-stone-800 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm px-2.5">
                {list.slice(1, 4).map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="py-2 group cursor-pointer flex items-center gap-2.5"
                  >
                    <div className="w-28 aspect-[4/3] overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800 shrink-0">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-400">
                        {art.authorName} · {rel(art.publishedAt)}
                      </span>
                      <h4 className="font-serif text-[18.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-emerald-800 dark:group-hover:text-emerald-400 line-clamp-2 editorial-justify">
                        {art.title}
                      </h4>
                      <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-1 editorial-justify">
                        {art.excerpt}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    // 17. SPECIAL REPORTS: Clean White Documentary Showcase
    if (key === 'special') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-950 dark:text-white rounded-sm p-2.5 sm:p-3 space-y-2">
            {renderSectionHeader(sec, 'border-amber-600 dark:border-amber-400')}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
              <article
                onClick={() => navigate('article', list[0].slug)}
                className="lg:col-span-6 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700/70 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] max-h-[195px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientImage
                      src={list[0].featuredImage}
                      alt={list[0].imageAlt || list[0].title}
                      title={list[0].imageTitle || list[0].title}
                      articleId={list[0].id}
                      categoryId={list[0].categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                  <div className="p-2.5 space-y-1">
                    <span className="text-sm font-bold text-amber-700 dark:text-amber-400">
                      {list[0].categoryName} · {rel(list[0].publishedAt)}
                    </span>
                    <h3 className="font-serif text-2xl sm:text-[1.7rem] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300 line-clamp-2 editorial-justify">
                      {list[0].title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed editorial-justify">
                      {list[0].excerpt}
                    </p>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 border-t border-stone-200 dark:border-stone-800 text-sm text-stone-500 dark:text-stone-400">
                  {t.by} {list[0].authorName} · {fmtNum(list[0].readingTimeMinutes)} {t.minRead}
                </div>
              </article>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {list.slice(1, 5).map((art) => (
                  <article
                    key={art.id}
                    onClick={() => navigate('article', art.slug)}
                    className="bg-white dark:bg-stone-900/70 hover:bg-stone-50 dark:hover:bg-stone-900 border border-stone-200 dark:border-stone-700/60 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div className="aspect-[16/9] max-h-[120px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                        <ResilientImage
                          src={art.featuredImage}
                          alt={art.imageAlt || art.title}
                          title={art.imageTitle || art.title}
                          articleId={art.id}
                          categoryId={art.categoryId}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </div>
                      <div className="p-2 sm:p-2.5 space-y-1">
                        <h4 className="font-serif text-[17.5px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-amber-700 dark:group-hover:text-amber-300 line-clamp-2 editorial-justify">
                          {art.title}
                        </h4>
                        <span className="block text-sm text-stone-500 dark:text-stone-400">
                          {art.authorName} · {rel(art.publishedAt)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    // 18. OPINION: Warm Broadsheet Editorial Columns (Author Monograms + Generous Serif Titles)
    if (sec.type === 'opinion' || key === 'opinion') {
      return (
        <section key={sec.id} className="space-y-1.5">
          {sectionAdTop}
          {renderSectionHeader(sec, 'border-amber-700')}
          <div className="bg-[#FAF8F4] dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-sm p-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800">
              {list.slice(0, 4).map((art, i, arr) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className={`group cursor-pointer flex flex-col justify-between space-y-1.5 ${
                    i === 0 ? 'lg:pr-3' : i === arr.length - 1 ? 'lg:pl-3' : 'lg:px-3'
                  }`}
                >
                  <div className="space-y-1">
                    <span className="text-sm font-bold text-[#D92027] dark:text-rose-400">
                      {t.editorialCommentary}
                    </span>
                    <h3 className="font-serif text-[19px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors line-clamp-3 editorial-justify">
                      {art.title}
                    </h3>
                    <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-3 leading-relaxed editorial-justify">
                      {art.excerpt}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 flex items-center justify-between gap-2 text-sm text-stone-500 dark:text-stone-400">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-stone-900 dark:bg-stone-700 text-white text-xs font-bold flex items-center justify-center shrink-0 uppercase">
                        {art.authorName.charAt(0)}
                      </span>
                      <span className="font-semibold text-stone-800 dark:text-stone-200 truncate">
                        {art.authorName}
                      </span>
                    </div>
                    <span className="tabular-nums shrink-0">{fmtNum(art.readingTimeMinutes)} {t.minRead}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    // 19. BUSINESS & DEFAULT GRID: Top 2 Large Editorial Leads + Bottom 3 Divided Cards (Readable Spacing)
    return (
      <section key={sec.id} className="space-y-1.5">
        {sectionAdTop}
        {renderSectionHeader(sec)}
        <div className="space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {list.slice(0, 2).map((art) => (
              <article
                key={art.id}
                onClick={() => navigate('article', art.slug)}
                className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer grid grid-cols-1 sm:grid-cols-12 items-stretch"
              >
                <div className="sm:col-span-5 aspect-[16/9] sm:aspect-auto min-h-[115px] max-h-[145px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                  <ResilientImage
                    src={art.featuredImage}
                    alt={art.imageAlt || art.title}
                    title={art.imageTitle || art.title}
                    articleId={art.id}
                    categoryId={art.categoryId}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <div className="sm:col-span-7 p-2.5 flex flex-col justify-center space-y-1">
                  <div className="flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                    <span className="font-bold text-[#D92027] dark:text-rose-400">{art.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rel(art.publishedAt)}</span>
                  </div>
                  <h3 className="font-serif text-[19.5px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                    {art.title}
                  </h3>
                  <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                    {art.excerpt}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {list.length > 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 lg:gap-0 lg:divide-x divide-stone-200 dark:divide-stone-800 border-t border-stone-200 dark:border-stone-800 pt-2">
              {list.slice(2, 5).map((art, idx, arr) => (
                <article
                  key={art.id}
                  onClick={() => navigate('article', art.slug)}
                  className={`group cursor-pointer flex flex-col justify-between space-y-1.5 ${
                    idx === 0 ? 'lg:pr-3' : idx === arr.length - 1 ? 'lg:pl-3' : 'lg:px-3'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="aspect-[16/9] max-h-[130px] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                      <ResilientImage
                        src={art.featuredImage}
                        alt={art.imageAlt || art.title}
                        title={art.imageTitle || art.title}
                        articleId={art.id}
                        categoryId={art.categoryId}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <h4 className="font-serif text-[18px] font-bold leading-snug text-stone-950 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                      {art.title}
                    </h4>
                    <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                      {art.excerpt}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-sm text-stone-500 dark:text-stone-400">
                    <span className="truncate">{art.authorName}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                      <Clock className="w-3.5 h-3.5" /> {fmtNum(art.readingTimeMinutes)} {t.minRead}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  const activeBannerPool = Array.from(
    new Set([
      ...[
        'AD-18',
        'AD-03',
        'AD-04',
        'AD-05',
        'AD-06',
        'AD-25',
        'AD-07',
        'AD-14',
        'AD-15',
        'AD-19',
        'AD-20',
        'AD-21',
        'AD-23',
        'AD-24',
        'AD-08',
        'AD-MORE-TOP',
        'AD-MORE-BOTTOM',
        'AD-CAT-TOP',
        'AD-LATEST-TOP',
        'AD-SINGLE-TITLE',
        'AD-10',
      ].filter((id) => adSlots.some((s) => s.id === id && s.isEnabled)),
      ...adSlots
        .filter(
          (s) =>
            s.isEnabled &&
            (s.adType === 'banner' || !s.adType) &&
            !['AD-STICKY', 'AD-01', 'AD-02', 'AD-FOOTER-MID'].includes(s.id)
        )
        .map((s) => s.id),
    ])
  );

  const renderSection = (sec: HomepageSection, secIdx: number) => {
    const body = renderSectionBody(sec);
    if (!body) return null;

    let afterSlotId: string | undefined;
    if (sec.type === 'hero') {
      afterSlotId =
        adSlots.find((s) => s.id === 'AD-SINGLE-TITLE' && s.isEnabled)?.id ||
        adSlots.find((s) => s.id === 'AD-10' && s.isEnabled)?.id ||
        activeBannerPool.find((id) => id !== 'AD-18') ||
        activeBannerPool[0];
    } else if (
      sec.adSlotId &&
      sec.adSlotId !== 'AD-02' &&
      adSlots.some((s) => s.id === sec.adSlotId && s.isEnabled)
    ) {
      afterSlotId = sec.adSlotId;
    } else if (activeBannerPool.length > 0) {
      afterSlotId = activeBannerPool[secIdx % activeBannerPool.length];
    }

    return (
      <Fragment key={sec.id}>
        {body}
        {afterSlotId && (
          <div className="flex justify-center">
            <AdBanner slotId={afterSlotId} adSlots={adSlots} className="max-w-4xl" />
          </div>
        )}
      </Fragment>
    );
  };

  const chronologicalArticles = articles.slice(0, chronologicalLimit);
  const hasMoreChronological = chronologicalLimit < articles.length;
  const chronologicalChunks = Array.from(
    { length: Math.ceil(chronologicalArticles.length / 8) },
    (_, i) => chronologicalArticles.slice(i * 8, i * 8 + 8)
  );

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-5 py-2 space-y-2.5">
      {enabledSections.map((sec, secIdx) => renderSection(sec, secIdx))}

      {articles.length > 0 && (
        <section className="space-y-2 pt-2.5 border-t-2 border-stone-900 dark:border-stone-700">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-1.5">
            <div className="flex items-center gap-2.5 border-b-2 border-[#D92027] pb-1.5 -mb-[7px]">
              <h2 className="font-serif text-2xl sm:text-[1.75rem] font-extrabold text-stone-950 dark:text-white">
                {t.latestDispatchesTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('latest')}
              className="inline-flex items-center gap-1 text-[15px] font-bold text-[#D92027] dark:text-rose-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>{t.allStories}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            {chronologicalChunks.map((group, cIdx) => {
              const chronoSlotId =
                activeBannerPool.length > 0
                  ? activeBannerPool[(cIdx + 4) % activeBannerPool.length]
                  : 'AD-10';
              const showAdAfterChunk =
                cIdx < chronologicalChunks.length - 1 || (group.length >= 8 && hasMoreChronological);
              return (
                <Fragment key={`chrono-chunk-${cIdx}`}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {group.map((art) => (
                      <article
                        key={`chrono-${art.id}`}
                        onClick={() => navigate('article', art.slug)}
                        className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm overflow-hidden group cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          <div className="aspect-[16/9] max-h-[125px] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
                            <ResilientImage
                              src={art.featuredImage}
                              alt={art.imageAlt || art.title}
                              title={art.imageTitle || art.title}
                              articleId={art.id}
                              categoryId={art.categoryId}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                            />
                          </div>
                          <div className="p-2 sm:p-2.5 space-y-1">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-stone-500 dark:text-stone-400">
                              <span className="font-bold text-[#D92027] dark:text-rose-400">
                                {art.categoryName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{fmtTimeStamp(art.publishedAt)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-stone-700 dark:text-stone-300">
                                {rel(art.publishedAt)}
                              </span>
                            </div>
                            <h3 className="font-serif text-[18.5px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                              {art.title}
                            </h3>
                            <p className="text-base text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed editorial-justify">
                              {art.excerpt}
                            </p>
                          </div>
                        </div>
                        <div className="px-3 py-1.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-sm text-stone-500 dark:text-stone-400">
                          <span className="truncate">{art.authorName}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                            <Clock className="w-3.5 h-3.5" /> {fmtNum(art.readingTimeMinutes)} {t.minRead}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                  {showAdAfterChunk && (
                    <div className="flex justify-center pt-0.5">
                      <AdBanner slotId={chronoSlotId} adSlots={adSlots} compact className="max-w-4xl" />
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {hasMoreChronological && (
              <button
                type="button"
                onClick={() => setChronologicalLimit((prev) => Math.min(articles.length, prev + 20))}
                className="px-5 py-2 rounded-sm border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-[#D92027] hover:text-[#D92027] dark:hover:text-rose-400 text-base font-bold text-stone-900 dark:text-stone-100 cursor-pointer transition-colors"
              >
                {t.loadMore}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('latest')}
              className="px-5 py-2 rounded-sm bg-[#D92027] hover:bg-rose-700 text-base font-bold text-white cursor-pointer transition-colors"
            >
              {t.allStories}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

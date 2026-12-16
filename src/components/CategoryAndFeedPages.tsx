import { Fragment, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Eye, Radio, Search } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import type { AdSlot, Article, BreakingNewsItem, Category } from '../types';
import { AdBanner } from './AdBanner';
import { ResilientImage } from './ResilientImage';

function formatRelativeTimeAgo(
  isoDate: string,
  locale: string,
  fmtDigits: (s: string) => string,
  nowMs: number
): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.round((ts - nowMs) / 1000);
  const absSec = Math.abs(diffSec);

  const pickUnit = (): { value: number; unit: Intl.RelativeTimeFormatUnit } => {
    if (absSec < 60) return { value: diffSec === 0 ? -1 : diffSec, unit: 'second' };
    const diffMin = Math.round(diffSec / 60);
    if (Math.abs(diffMin) < 60) return { value: diffMin, unit: 'minute' };
    const diffHour = Math.round(diffSec / 3600);
    if (Math.abs(diffHour) < 24) return { value: diffHour, unit: 'hour' };
    const diffDay = Math.round(diffSec / 86400);
    if (Math.abs(diffDay) < 30) return { value: diffDay, unit: 'day' };
    const diffMonth = Math.round(diffDay / 30);
    if (Math.abs(diffMonth) < 12) return { value: diffMonth, unit: 'month' };
    return { value: Math.round(diffDay / 365), unit: 'year' };
  };

  const { value, unit } = pickUnit();
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
    return fmtDigits(rtf.format(value, unit));
  } catch {
    try {
      const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });
      return fmtDigits(rtf.format(value, unit));
    } catch {
      return '';
    }
  }
}

function ArticleCard({ article, nowMs }: { article: Article; nowMs: number }) {
  const { navigate, langMeta, fmtNum, fmtDigits } = useNews();
  const pubDate = new Date(article.publishedAt);
  const formattedDate = fmtDigits(
    `${pubDate.toLocaleDateString(langMeta.locale, { month: 'short', day: 'numeric' })}, ${pubDate.toLocaleTimeString(langMeta.locale, { hour: '2-digit', minute: '2-digit' })}`
  );
  const relativeAgo = formatRelativeTimeAgo(article.publishedAt, langMeta.locale, fmtDigits, nowMs);
  return (
    <article
      onClick={() => navigate('article', article.slug)}
      className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded overflow-hidden group cursor-pointer flex flex-col justify-between"
    >
      <div>
        <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100 dark:bg-stone-800">
          <ResilientImage
            src={article.featuredImage}
            alt={article.imageAlt || article.title}
            title={article.imageTitle || article.imageCaption || article.title}
            articleId={article.id}
            categoryId={article.categoryId}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        </div>
        <div className="p-2.5 sm:p-3 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-stone-500 dark:text-stone-400">
            <span className="font-semibold text-rose-800 dark:text-rose-400">
              {article.categoryName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formattedDate}</span>
            {relativeAgo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-stone-600 dark:text-stone-300 font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  {relativeAgo}
                </span>
              </>
            )}
          </div>
          <h3 className="font-serif text-[19.5px] font-bold leading-snug text-stone-950 dark:text-white group-hover:text-rose-900 dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
            {article.title}
          </h3>
          <p className="text-base text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed editorial-justify">
            {article.excerpt}
          </p>
        </div>
      </div>
      <div className="px-3 py-1.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-sm text-stone-500 dark:text-stone-400 tabular-nums">
        <span className="truncate">{article.authorName}</span>
        <span className="inline-flex items-center gap-1 shrink-0">
          <Eye className="w-4 h-4" /> {fmtNum(article.viewCount)}
        </span>
      </div>
    </article>
  );
}

const ROWS_PER_AD_CHUNK = 8; // 2 desktop rows × 4 cards per row = 8 articles between ads

function ArticleGridWithRowAds({
  items,
  adSlots,
  preferredSlotIds,
}: {
  items: Article[];
  adSlots: AdSlot[];
  preferredSlotIds: string[];
}) {
  const activeBannerIds = adSlots
    .filter((s) => s.isEnabled && (s.adType === 'banner' || !s.adType) && s.id !== 'AD-STICKY')
    .map((s) => s.id);

  const rotationPool = Array.from(
    new Set([
      ...preferredSlotIds.filter((id) => activeBannerIds.includes(id)),
      ...activeBannerIds,
    ])
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const chunks: Article[][] = [];
  for (let i = 0; i < items.length; i += ROWS_PER_AD_CHUNK) {
    chunks.push(items.slice(i, i + ROWS_PER_AD_CHUNK));
  }

  return (
    <div className="space-y-3.5">
      {chunks.map((group, idx) => {
        const slotId =
          rotationPool.length > 0 ? rotationPool[idx % rotationPool.length] : 'AD-CAT-TOP';
        const showAdAfterChunk = idx < chunks.length - 1 || group.length >= ROWS_PER_AD_CHUNK;
        return (
          <Fragment key={`chunk-${idx}-${group[0]?.id || idx}`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {group.map((art) => (
                <ArticleCard key={art.id} article={art} nowMs={nowMs} />
              ))}
            </div>
            {showAdAfterChunk && (
              <div className="py-0.5">
                <AdBanner slotId={slotId} adSlots={adSlots} compact />
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

export function CategoryPage({
  category,
  initialSubFilter = 'all',
}: {
  category: Category;
  initialSubFilter?: string;
}) {
  const { articles, adSlots, t } = useNews();
  const [subFilter, setSubFilter] = useState(initialSubFilter);

  useEffect(() => {
    setSubFilter(initialSubFilter || 'all');
  }, [category.id, initialSubFilter]);

  const catArticles = articles.filter(
    (a) =>
      a.categoryId === category.id ||
      a.categoryName.toLowerCase() === category.name.toLowerCase()
  );

  const filtered =
    subFilter === 'all'
      ? catArticles
      : catArticles.filter(
          (a) =>
            a.subCategoryId === subFilter ||
            a.tags.some((tItem) => tItem.toLowerCase().includes(subFilter.toLowerCase()))
        );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3 space-y-3">
      <AdBanner slotId="AD-CAT-TOP" adSlots={adSlots} compact />

      <div className="border-b border-stone-200 dark:border-stone-800 pb-2.5 space-y-1.5">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-950 dark:text-white">
          {category.name}
        </h1>
        {category.description && (
          <p className="text-base text-stone-600 dark:text-stone-400 editorial-justify">
            {category.description}
          </p>
        )}

        {category.subCategories && category.subCategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSubFilter('all')}
              className={`px-3 py-1.5 text-sm font-semibold rounded cursor-pointer transition-colors ${
                subFilter === 'all'
                  ? 'bg-rose-900 text-white'
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
              }`}
            >
              {t.allCategoryPrefix} {category.name}
            </button>
            {category.subCategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubFilter(sub.id)}
                className={`px-3 py-1.5 text-sm font-semibold rounded cursor-pointer transition-colors ${
                  subFilter === sub.id
                    ? 'bg-rose-900 text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="text-base text-stone-500 dark:text-stone-400 py-10 text-center">
          {t.noReportsFound}
        </p>
      ) : (
        <ArticleGridWithRowAds
          items={filtered}
          adSlots={adSlots}
          preferredSlotIds={[
            'AD-MORE-TOP',
            'AD-SINGLE-TOP',
            'AD-SINGLE-TITLE',
            'AD-MORE-BOTTOM',
            'AD-LATEST-TOP',
          ]}
        />
      )}

      {/* Bottom Placement Across Every Category Page */}
      <div className="pt-2 border-t border-stone-200 dark:border-stone-800">
        <AdBanner slotId="AD-FOOTER-MID" adSlots={adSlots} />
      </div>
    </div>
  );
}

const LATEST_PAGE_SIZE = 100;

export function LatestPage() {
  const { articles, adSlots, t, fmtNum } = useNews();
  const [page, setPage] = useState(() => {
    if (typeof window === 'undefined') return 1;
    const raw = new URLSearchParams(window.location.search).get('page');
    const parsed = Number.parseInt(raw || '1', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  });

  const totalPages = Math.max(1, Math.ceil(articles.length / LATEST_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * LATEST_PAGE_SIZE;
  const pageArticles = articles.slice(startIdx, startIdx + LATEST_PAGE_SIZE);

  useEffect(() => {
    const syncFromUrl = () => {
      const raw = new URLSearchParams(window.location.search).get('page');
      const parsed = Number.parseInt(raw || '1', 10);
      setPage(Number.isFinite(parsed) && parsed > 0 ? parsed : 1);
    };
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    try {
      const url = new URL(window.location.href);
      if (clamped > 1) url.searchParams.set('page', String(clamped));
      else url.searchParams.delete('page');
      const nextRelative = `${url.pathname}${url.search}`;
      if (window.location.pathname + window.location.search !== nextRelative) {
        window.history.pushState(null, '', nextRelative);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3 space-y-3">
      <AdBanner slotId="AD-LATEST-TOP" adSlots={adSlots} compact />
      <div className="border-b border-stone-200 dark:border-stone-800 pb-2.5">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-950 dark:text-white">
          {t.latestDispatchesTitle}
        </h1>
        <p className="text-base text-stone-600 dark:text-stone-400 mt-0.5 editorial-justify">
          {t.latestDispatchesSubtitle}
        </p>
      </div>

      <ArticleGridWithRowAds
        items={pageArticles}
        adSlots={adSlots}
        preferredSlotIds={[
          'AD-MORE-TOP',
          'AD-CAT-TOP',
          'AD-SINGLE-TOP',
          'AD-SINGLE-TITLE',
          'AD-MORE-BOTTOM',
          'AD-FOOTER-MID',
        ]}
      />

      {totalPages > 1 && (
        <nav
          aria-label="Latest pagination"
          className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-center gap-1.5"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => goToPage(safePage - 1)}
            className="p-2 rounded border border-stone-300 dark:border-stone-700 disabled:opacity-40 hover:border-[#D92027] text-stone-700 dark:text-stone-200 cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => goToPage(p)}
              className={`min-w-8 px-2.5 py-1.5 rounded text-xs font-bold tabular-nums border cursor-pointer transition-colors ${
                p === safePage
                  ? 'bg-[#D92027] border-[#D92027] text-white'
                  : 'border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:border-[#D92027]'
              }`}
            >
              {fmtNum(p)}
            </button>
          ))}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => goToPage(safePage + 1)}
            className="p-2 rounded border border-stone-300 dark:border-stone-700 disabled:opacity-40 hover:border-[#D92027] text-stone-700 dark:text-stone-200 cursor-pointer"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </div>
  );
}

export function BreakingPage() {
  const { breakingNews, articles, navigate, t, langMeta, fmtNum, fmtDigits } = useNews();
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  const active = breakingNews.filter((b) => {
    if (!b.isActive) return false;
    const createdMs = Date.parse(b.startTime || b.createdAt);
    if (Number.isNaN(createdMs) || nowMs - createdMs > 12 * 3600_000) return false;
    if (b.expiresAt && Date.parse(b.expiresAt) < nowMs) return false;
    return true;
  });

  const openAlert = (item: BreakingNewsItem) => {
    if (item.articleSlug) navigate('article', item.articleSlug);
    else {
      const match = articles.find((a) => a.id === item.articleId);
      if (match) navigate('article', match.slug);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-3.5 space-y-3.5">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-2.5 flex items-center gap-3">
        <Radio className="w-6 h-6 text-rose-700 dark:text-rose-400" />
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-950 dark:text-white">
            {t.breakingDeskTitle}
          </h1>
          <p className="text-base text-stone-600 dark:text-stone-400">
            {t.breakingDeskSubtitle}
          </p>
        </div>
      </div>

      <div className="divide-y divide-stone-200 dark:divide-stone-800 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded">
        {active.map((item) => (
          <div
            key={item.id}
            onClick={() => openAlert(item)}
            className="p-3 sm:p-3.5 hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer flex items-start justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
                <span className="font-bold text-rose-700 dark:text-rose-400">
                  {t.priority} #{fmtNum(item.priority)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {fmtDigits(
                    new Date(item.createdAt).toLocaleTimeString(langMeta.locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  )}
                </span>
              </div>
              <h2 className="font-serif text-xl font-bold text-stone-950 dark:text-white editorial-justify">
                {item.title}
              </h2>
            </div>
            <span className="text-sm font-semibold text-rose-800 dark:text-rose-400 shrink-0">
              {t.readArrow}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SearchPage({ initialQuery = '' }: { initialQuery?: string }) {
  const { articles, t, fmtNum } = useNews();
  const [query, setQuery] = useState(initialQuery);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const q = query.trim().toLowerCase();
  const results = q
    ? articles.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.categoryName.toLowerCase().includes(q) ||
          a.authorName.toLowerCase().includes(q) ||
          a.tags.some((tItem) => tItem.toLowerCase().includes(q))
      )
    : articles.slice(0, 12);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3.5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-950 dark:text-white">
            {t.archiveSearchTitle}
          </h1>
          <p className="text-base text-stone-500 dark:text-stone-400 tabular-nums">
            {fmtNum(results.length)} {t.articlesFound}
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.filterPlaceholder}
            className="w-full pl-9 pr-4 py-2 text-base rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {results.map((art) => (
          <ArticleCard key={art.id} article={art} nowMs={nowMs} />
        ))}
      </div>
    </div>
  );
}

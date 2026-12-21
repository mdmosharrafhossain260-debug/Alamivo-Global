import { Suspense, lazy, useState, type ComponentType } from 'react';
import { Bell, Check, X } from 'lucide-react';
import { NewsProvider, useNews } from './context/NewsContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BreakingTicker, PortalHeader } from './components/HeaderAndTicker';
import { HomePage } from './components/HomePage';
import { ArticleDetailPage } from './components/ArticleDetailPage';
import { CategoryPage, LatestPage, BreakingPage, SearchPage } from './components/CategoryAndFeedPages';
import { EPaperPage } from './components/EPaperPage';
import { PhotoGalleryPage, VideoPage } from './components/MediaPages';
import { PhotocardModal } from './components/PhotocardModal';
import { AccountModal } from './components/AccountModal';
import { AdBanner } from './components/AdBanner';
import { EntryAdsOverlay, PortalFooter, StaticInfoPage, StickyAdBar } from './components/FooterAndOverlays';
import { SeoHead } from './components/SeoHead';
import { NOT_FOUND_COPY } from './data/translations';
import type { Article } from './types';

function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        sessionStorage.removeItem('alamivo_chunk_retry');
      } catch {
        // ignore
      }
      return mod;
    } catch (firstErr) {
      await new Promise((r) => setTimeout(r, 400));
      try {
        return await factory();
      } catch (secondErr) {
        try {
          if (!sessionStorage.getItem('alamivo_chunk_retry')) {
            sessionStorage.setItem('alamivo_chunk_retry', '1');
            window.location.reload();
          }
        } catch {
          // ignore
        }
        throw secondErr || firstErr;
      }
    }
  });
}

const AdminDashboard = lazyWithRetry(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

function LoadingSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
      <div className="h-8 w-56 bg-stone-200 dark:bg-stone-800 rounded" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 h-72 bg-stone-200 dark:bg-stone-800 rounded" />
        <div className="h-72 bg-stone-200 dark:bg-stone-800 rounded" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="h-44 bg-stone-200 dark:bg-stone-800 rounded" />
        <div className="h-44 bg-stone-200 dark:bg-stone-800 rounded" />
        <div className="h-44 bg-stone-200 dark:bg-stone-800 rounded" />
      </div>
    </div>
  );
}

function NotFoundView({ onHome, onLatest }: { onHome: () => void; onLatest: () => void }) {
  const { language, t, fmtDigits } = useNews();
  const copy = NOT_FOUND_COPY[language] || NOT_FOUND_COPY.en;
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-5">
      <p className="font-mono text-xs uppercase tracking-widest text-rose-800 dark:text-rose-400 font-bold">
        {fmtDigits(copy.badge)}
      </p>
      <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-stone-950 dark:text-white">
        {copy.title}
      </h1>
      <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
        {copy.subtitle}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onHome}
          className="px-5 py-2.5 bg-[#D92027] hover:bg-[#b81b21] text-white text-xs font-bold rounded-sm cursor-pointer"
        >
          {t.frontPage}
        </button>
        <button
          type="button"
          onClick={onLatest}
          className="px-5 py-2.5 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 text-xs font-bold rounded-sm hover:border-[#D92027] cursor-pointer"
        >
          {t.latest}
        </button>
      </div>
    </div>
  );
}

function PortalShell() {
  const {
    articles,
    allArticles,
    categories,
    adSlots,
    language,
    langMeta,
    setLanguage,
    route,
    routeParam,
    navigate,
    toastMessage,
    showToast,
    settings,
    t,
    workspaceLoaded,
  } = useNews();
  const [authOpen, setAuthOpen] = useState(false);
  const [cardArticle, setCardArticle] = useState<Article | null>(null);
  const [notifBannerOpen, setNotifBannerOpen] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    try {
      if (localStorage.getItem('alamivo_notif_dismissed') === 'true') return false;
    } catch {
      // ignore
    }
    return Notification.permission === 'default';
  });

  const handleEnableNotifs = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifBannerOpen(false);
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        showToast(t.notifEnabledToast);
      } else {
        localStorage.setItem('alamivo_notif_dismissed', 'true');
      }
    } catch {
      // ignore
    } finally {
      setNotifBannerOpen(false);
    }
  };

  if (route === 'admin') {
    return (
      <>
        <SeoHead />
        <Suspense fallback={<LoadingSkeleton />}>
          <AdminDashboard
            onNavigate={navigate}
            onOpenNewsCardGenerator={(art) => setCardArticle(art)}
          />
        </Suspense>
        {toastMessage && (
          <div className="fixed bottom-6 right-4 z-[92] bg-stone-900 dark:bg-stone-800 text-white px-3.5 py-2 rounded shadow-xl border border-stone-700 flex items-center gap-2 text-xs font-semibold">
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
        {cardArticle && (
          <Suspense fallback={null}>
            <PhotocardModal article={cardArticle} onClose={() => setCardArticle(null)} />
          </Suspense>
        )}
      </>
    );
  }

  const renderPage = () => {
    if (route === 'home') return <HomePage />;
    if (route === 'epaper') return <EPaperPage />;
    if (route === 'latest') return <LatestPage />;
    if (route === 'breaking') return <BreakingPage />;
    if (route === 'photo-gallery') return <PhotoGalleryPage />;
    if (route === 'video') return <VideoPage />;
    if (route === 'search') return <SearchPage initialQuery={routeParam} />;
    if (route === 'not-found') {
      return (
        <NotFoundView
          onHome={() => navigate('home')}
          onLatest={() => navigate('latest')}
        />
      );
    }
    if (route === 'category') {
      const [slug, sub] = (routeParam || '').split('::');
      const cat = categories.find((c) => c.slug === slug || c.id === slug);
      if (!cat) {
        return (
          <NotFoundView
            onHome={() => navigate('home')}
            onLatest={() => navigate('latest')}
          />
        );
      }
      return <CategoryPage category={cat} initialSubFilter={sub || 'all'} />;
    }
    if (route === 'article') {
      const article = articles.find((a) => a.slug === routeParam || a.id === routeParam);
      if (!article) {
        if (!workspaceLoaded) return <LoadingSkeleton />;
        const existsUntranslated =
          language !== 'en' &&
          allArticles.some((a) => a.slug === routeParam || a.id === routeParam);
        if (existsUntranslated) {
          return (
            <div className="max-w-xl mx-auto px-4 py-16 text-center">
              <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#171a21] rounded-sm p-8 space-y-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#D92027]">
                  {langMeta.nativeName}
                </p>
                <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
                  {language === 'bn' ? 'অনুবাদ প্রক্রিয়াধীন রয়েছে' : 'Translation in progress'}
                </h1>
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  {language === 'bn'
                    ? 'এই প্রতিবেদনটি এখনো বাংলায় অনুবাদ হয়নি। অনুবাদ সম্পন্ন হলে এখানে স্বয়ংক্রিয়ভাবে দেখাবে—ততক্ষণ ইংরেজি সংস্করণে পড়তে পারেন।'
                    : `This report is not yet translated into ${langMeta.englishName}. Once translated, it will appear automatically here. You can read the original English edition now.`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className="px-5 py-2.5 bg-[#D92027] text-white text-xs font-bold rounded-sm hover:bg-red-700 cursor-pointer"
                  >
                    Read in English
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('home')}
                    className="px-5 py-2.5 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 text-xs font-bold rounded-sm hover:border-[#D92027] cursor-pointer"
                  >
                    {t.frontPage}
                  </button>
                </div>
              </div>
            </div>
          );
        }
        return (
          <NotFoundView
            onHome={() => navigate('home')}
            onLatest={() => navigate('latest')}
          />
        );
      }
      const related = articles.filter(
        (a) =>
          a.id !== article.id &&
          (a.categoryId === article.categoryId || a.categoryName === article.categoryName)
      );
      const fill =
        related.length < 6
          ? [
              ...related,
              ...articles.filter(
                (a) => a.id !== article.id && !related.some((r) => r.id === a.id)
              ),
            ]
          : related;
      return (
        <ArticleDetailPage
          article={article}
          relatedArticles={fill.slice(0, 12)}
          onOpenNewsCardGenerator={(art) => setCardArticle(art)}
          onOpenAuth={() => setAuthOpen(true)}
        />
      );
    }

    const staticMap = {
      about: 'about',
      contact: 'contact',
      'editorial-policy': 'editorial',
      'corrections-policy': 'corrections',
      'privacy-policy': 'privacy',
      terms: 'terms',
      'ad-policy': 'ad-policy',
    } as const;
    return <StaticInfoPage type={staticMap[route as keyof typeof staticMap] || 'about'} />;
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-white dark:bg-[#0f1115] text-[#121212] dark:text-[#f3f4f6] overflow-x-clip">
      <SeoHead />
      <div>
        {notifBannerOpen && route !== 'epaper' && (
          <div className="w-full bg-rose-950 text-white border-b border-rose-800/80 px-3 sm:px-6 py-2 text-xs print:hidden">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                <p className="font-medium truncate sm:whitespace-normal">
                  {t.notifBannerPrefix} <strong>{settings.siteName}</strong> {t.notifBannerSuffix}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleEnableNotifs()}
                  className="px-3 py-1 rounded bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold cursor-pointer whitespace-nowrap"
                >
                  {t.allow}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.setItem('alamivo_notif_dismissed', 'true');
                    } catch {
                      // ignore
                    }
                    setNotifBannerOpen(false);
                  }}
                  className="p-1 text-stone-300 hover:text-white cursor-pointer"
                  aria-label={t.dismissNotifLabel}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {route !== 'epaper' && (
          <>
            <PortalHeader
              onOpenAuth={() => setAuthOpen(true)}
              onQuickSubscribe={() =>
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
              }
            />
            <BreakingTicker />
            <div className="max-w-[1280px] mx-auto px-3 sm:px-5 pt-2.5 flex justify-center print:hidden">
              <AdBanner
                slotId={
                  route === 'category' && adSlots.some((s) => s.id === 'AD-CAT-TOP' && s.isEnabled)
                    ? 'AD-CAT-TOP'
                    : route === 'latest' && adSlots.some((s) => s.id === 'AD-LATEST-TOP' && s.isEnabled)
                    ? 'AD-LATEST-TOP'
                    : route === 'article' && adSlots.some((s) => s.id === 'AD-SINGLE-TOP' && s.isEnabled)
                    ? 'AD-SINGLE-TOP'
                    : 'AD-02'
                }
                adSlots={adSlots}
                className="max-w-4xl"
              />
            </div>
          </>
        )}

        <main>
          <Suspense fallback={<LoadingSkeleton />}>{renderPage()}</Suspense>
        </main>
      </div>

      {route !== 'epaper' && (
        <>
          <StickyAdBar onNavigateContact={() => navigate('contact')} />
          <PortalFooter onOpenAuth={() => setAuthOpen(true)} />
        </>
      )}
      <EntryAdsOverlay />

      {toastMessage && (
        <div className="fixed bottom-16 right-4 z-[92] bg-stone-900 dark:bg-stone-800 text-white px-3.5 py-2 rounded shadow-xl border border-stone-700 flex items-center gap-2 text-xs font-semibold">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {authOpen && (
        <Suspense fallback={null}>
          <AccountModal
            open={authOpen}
            onClose={() => setAuthOpen(false)}
            onNavigate={navigate}
          />
        </Suspense>
      )}

      {cardArticle && (
        <Suspense fallback={null}>
          <PhotocardModal article={cardArticle} onClose={() => setCardArticle(null)} />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <NewsProvider>
        <PortalShell />
      </NewsProvider>
    </ErrorBoundary>
  );
}

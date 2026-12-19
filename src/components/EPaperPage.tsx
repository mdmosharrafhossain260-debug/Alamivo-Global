import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Columns,
  FileText,
  List,
  Printer,
  Scissors,
  Search,
  Square,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useNews } from '../context/NewsContext';
import type { Article } from '../types';
import { BrandMark } from './BrandMark';
import { ResilientImage } from './ResilientImage';
import { generateFreshUniqueShortUrl } from '../utils/shareLinks';

interface EPaperPageModel {
  pageNumber: number;
  pageTitle: string;
  lead: Article;
  sideStories: Article[];
  bottomStories: Article[];
  briefs: Article[];
}

export function EPaperPage() {
  const { articles, settings, navigate, showToast, t, language, langMeta, fmtNum, fmtDigits } = useNews();

  const [editionDate, setEditionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editionName, setEditionName] = useState(settings.epaperEdition || 'Dhaka Print Edition');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'single' | 'double'>('single');
  const [zoom, setZoom] = useState(1);
  const [indexOpen, setIndexOpen] = useState(false);
  const [clipMode, setClipMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const pages = useMemo<EPaperPageModel[]>(() => {
    const pageDefs = [
      { title: t.epaperPages[0] || 'Front Page', filter: () => articles },
      {
        title: t.epaperPages[1] || 'National & Politics',
        filter: () => articles.filter((a) => ['bangladesh', 'politics', 'national'].includes(a.categoryId)),
      },
      {
        title: t.epaperPages[2] || 'Economy & Business',
        filter: () => articles.filter((a) => ['economy', 'business'].includes(a.categoryId)),
      },
      {
        title: t.epaperPages[3] || 'World & Climate',
        filter: () => articles.filter((a) => ['international', 'special'].includes(a.categoryId)),
      },
      {
        title: t.epaperPages[4] || 'Tech, Science & Education',
        filter: () => articles.filter((a) => ['technology', 'education', 'health'].includes(a.categoryId)),
      },
      {
        title: t.epaperPages[5] || 'Sports & Culture',
        filter: () => articles.filter((a) => ['sports', 'entertainment', 'lifestyle', 'opinion'].includes(a.categoryId)),
      },
    ];

    return pageDefs.map((def, idx) => {
      const pool = def.filter();
      const source = pool.length >= 6 ? pool : articles;
      const offset = (idx * 3) % Math.max(1, source.length);
      const rotated = [...source.slice(offset), ...source.slice(0, offset)];
      return {
        pageNumber: idx + 1,
        pageTitle: def.title,
        lead: rotated[0] || articles[0],
        sideStories: rotated.slice(1, 5),
        bottomStories: rotated.slice(5, 8),
        briefs: rotated.slice(8, 12),
      };
    });
  }, [articles, t]);

  const shiftDate = (days: number) => {
    const d = new Date(editionDate);
    d.setDate(d.getDate() + days);
    setEditionDate(d.toISOString().slice(0, 10));
  };

  const toggleListen = (art: Article) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`${art.title}. ${art.excerpt}. ${art.content}`);
    u.lang = langMeta.locale;
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  const handleStoryClick = (art: Article) => {
    setSelectedArticle(art);
    if (clipMode) {
      void generateFreshUniqueShortUrl(art.id, language).then((safeLink) => {
        const clipText = `${settings.siteName} (${fmtDigits(editionDate)} · ${editionDisplayLabel}):\n${art.title}\n\n${art.excerpt}${safeLink ? `\n${safeLink}` : ''}`;
        navigator.clipboard?.writeText(clipText).catch(() => {});
        showToast(t.clipCopiedToast);
      });
    }
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return articles.slice(0, 10);
    return articles.filter(
      (a) => a.title.toLowerCase().includes(q) || a.categoryName.toLowerCase().includes(q)
    );
  }, [articles, searchQuery]);

  const editionDisplayLabel =
    editionName === 'Global Edition'
      ? t.globalEdition
      : editionName === 'North America Edition'
      ? t.northAmericaEdition
      : t.dhakaPrintEdition;

  const formattedIssueDate = fmtDigits(
    new Date(editionDate).toLocaleDateString(langMeta.locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  );

  const renderBroadsheetPage = (page: EPaperPageModel) => {
    if (!page.lead) return null;
    const isFront = page.pageNumber === 1;

    return (
      <div
        key={page.pageNumber}
        className="bg-[#FFFDF7] text-stone-950 border border-stone-400 shadow-[0_8px_28px_rgba(0,0,0,0.12)] px-4 sm:px-7 py-5 sm:py-6 w-full max-w-[860px] mx-auto space-y-4 font-serif"
      >
        {/* Top Metadata Hairline Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-sans font-semibold text-stone-700 border-b border-stone-300 pb-1.5">
          <span>
            {fmtDigits(settings.epaperVolume || `${t.pageLabel} 1`)} · {fmtDigits(settings.epaperIssue || '')} · {editionDisplayLabel}
          </span>
          <span>{formattedIssueDate}</span>
          <span>
            {t.pageLabel} {fmtNum(page.pageNumber)} / {fmtNum(pages.length)} · {t.priceLabel}:{' '}
            {fmtDigits(settings.epaperPrice || '$2.50')}
          </span>
        </div>

        {/* Prothom Alo E-Paper Print Masthead */}
        {isFront ? (
          <div className="border-b-[3px] border-double border-stone-950 pb-3 text-center space-y-1">
            <div className="flex items-center justify-center gap-3">
              <BrandMark size={44} variant="light" className="w-10 h-10 sm:w-11 sm:h-11" />
              <div className="inline-flex flex-col items-center leading-none">
                <h2 className="font-brand text-4xl sm:text-6xl font-black leading-[0.86] text-stone-950">
                  {settings.siteName}
                </h2>
                <span className="w-full inline-flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.05em] text-stone-700 mt-1">
                  <span className="flex-1 min-w-[14px] h-[1.5px] bg-[#D92027] rounded-full shrink-0" aria-hidden="true" />
                  <span className="italic shrink-0">{settings.siteTagline}</span>
                  <span className="flex-1 min-w-[14px] h-[1.5px] bg-[#D92027] rounded-full shrink-0" aria-hidden="true" />
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-stone-300 text-[10.5px] font-sans text-stone-700">
              <span className="font-bold text-[#D92027] uppercase tracking-wider">
                {page.pageTitle}
              </span>
              <span className="font-semibold">{formattedIssueDate}</span>
            </div>
          </div>
        ) : (
          <div className="border-b-2 border-stone-950 pb-2 flex items-baseline justify-between gap-3">
            <div className="flex items-center gap-2">
              <BrandMark size={22} variant="light" className="w-[22px] h-[22px]" />
              <span className="font-brand text-lg font-black text-stone-900">
                {settings.siteName}
              </span>
              <span className="text-stone-400">·</span>
              <h2 className="text-xl sm:text-2xl font-black text-[#D92027]">{page.pageTitle}</h2>
            </div>
            <span className="font-sans text-xs font-bold text-stone-700">
              {t.pageLabel} {fmtNum(page.pageNumber)}
            </span>
          </div>
        )}

        {/* Section Highlight Ticker Bar */}
        <div className="bg-stone-100 border-y border-stone-300 px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-sans">
          <div className="flex flex-wrap items-center gap-2 text-stone-800 font-semibold">
            {pages.map((p) => (
              <button
                key={`hdr-pg-${p.pageNumber}`}
                type="button"
                onClick={() => setCurrentPage(p.pageNumber)}
                className={`px-1.5 py-0.5 transition-colors cursor-pointer ${
                  p.pageNumber === page.pageNumber
                    ? 'bg-[#D92027] text-white font-bold'
                    : 'hover:text-[#D92027]'
                }`}
              >
                {fmtNum(p.pageNumber)}. {p.pageTitle}
              </button>
            ))}
          </div>
        </div>

        {/* Authentic 12-Column Broadsheet Grid */}
        <div className="grid grid-cols-12 gap-4 items-start">
          {/* Main Left 8 Columns */}
          <div className="col-span-12 lg:col-span-8 space-y-4">
            {/* Lead Front Banner Story */}
            <article
              onClick={() => handleStoryClick(page.lead)}
              className={`p-3 border transition-all cursor-pointer group ${
                clipMode
                  ? 'border-dashed border-[#D92027] bg-rose-50/50 hover:bg-rose-50'
                  : 'border-stone-300 hover:border-stone-900 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1 font-sans">
                <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#D92027]">
                  {page.lead.categoryName}
                </span>
                <span className="text-[10px] text-stone-500 font-medium">
                  {page.lead.authorName}
                </span>
              </div>
              <h3 className="text-2xl sm:text-[1.9rem] font-black leading-[1.18] text-stone-950 group-hover:text-[#D92027] mb-2.5">
                {page.lead.title}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                <div className="sm:col-span-7">
                  <div className="aspect-[16/10] w-full overflow-hidden border border-stone-300 bg-stone-100">
                    <ResilientImage
                      src={page.lead.featuredImage}
                      alt={page.lead.title}
                      priority
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="font-sans text-[10px] text-stone-500 mt-1 line-clamp-1">
                    {page.lead.imageCaption || page.lead.title}
                  </p>
                </div>
                <div className="sm:col-span-5 space-y-1.5 font-sans text-[12px] leading-[1.55] text-stone-800">
                  <p className="font-bold text-stone-950">{page.lead.excerpt}</p>
                  <p className="text-stone-700 line-clamp-6">
                    {page.lead.content.slice(0, 420)}
                  </p>
                </div>
              </div>
            </article>

            {/* Bottom 3-Column Print Fold */}
            {page.bottomStories.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 border border-stone-300 divide-y sm:divide-y-0 sm:divide-x divide-stone-300 bg-white">
                {page.bottomStories.map((st, idx) => (
                  <article
                    key={st.id}
                    onClick={() => handleStoryClick(st)}
                    className={`p-3 cursor-pointer transition-all group ${
                      clipMode ? 'hover:bg-rose-50/70' : 'hover:bg-stone-50'
                    }`}
                  >
                    <span className="font-sans text-[10px] font-bold uppercase text-[#D92027]">
                      {st.categoryName}
                    </span>
                    <h4 className="text-[15px] font-extrabold leading-snug text-stone-950 group-hover:text-[#D92027] mt-1 mb-2 line-clamp-3">
                      {st.title}
                    </h4>
                    {idx === 0 && (
                      <div className="aspect-[16/10] w-full overflow-hidden mb-2 border border-stone-200 bg-stone-100">
                        <ResilientImage
                          src={st.featuredImage}
                          alt={st.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <p className="font-sans text-[11px] leading-relaxed text-stone-700 line-clamp-3">
                      {st.excerpt}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Right 4 Columns (Prothom Alo Print Sidebar Column) */}
          <div className="col-span-12 lg:col-span-4 border border-stone-300 divide-y divide-stone-300 bg-white">
            {page.sideStories.map((st, idx) => (
              <article
                key={st.id}
                onClick={() => handleStoryClick(st)}
                className={`p-3 cursor-pointer transition-all group ${
                  clipMode ? 'hover:bg-rose-50/70' : 'hover:bg-stone-50'
                }`}
              >
                <span className="font-sans text-[10px] font-bold uppercase text-[#D92027]">
                  {st.categoryName}
                </span>
                <h4 className="text-[15px] font-extrabold leading-snug text-stone-950 group-hover:text-[#D92027] mt-0.5 mb-1.5">
                  {st.title}
                </h4>
                {idx === 0 && (
                  <div className="aspect-[16/10] w-full overflow-hidden mb-2 border border-stone-200 bg-stone-100">
                    <ResilientImage
                      src={st.featuredImage}
                      alt={st.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <p className="font-sans text-[11px] leading-relaxed text-stone-700 line-clamp-3">
                  {st.excerpt}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Newsprint Bottom Briefs Strip */}
        {page.briefs.length > 0 && (
          <div className="border-t-2 border-stone-900 pt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3 font-sans">
            {page.briefs.map((br) => (
              <button
                key={`brief-${br.id}`}
                type="button"
                onClick={() => handleStoryClick(br)}
                className="text-left group cursor-pointer border-l-2 border-[#D92027] pl-2"
              >
                <span className="block text-[9.5px] font-bold text-[#D92027] uppercase">
                  {br.categoryName}
                </span>
                <span className="block text-[11.5px] font-bold text-stone-900 group-hover:text-[#D92027] line-clamp-2 leading-snug">
                  {br.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const activePageObj = pages[currentPage - 1] || pages[0];
  const nextPageObj = currentPage < pages.length ? pages[currentPage] : null;

  return (
    <div className="min-h-screen bg-[#E9E6DD] dark:bg-[#0d0f13] text-stone-900 dark:text-stone-100">
      {/* Prothom Alo E-Paper Light Clean Sticky Toolbar */}
      <div className="sticky top-0 z-30 bg-white dark:bg-[#14171d] border-b border-stone-300 dark:border-stone-800 px-3 sm:px-5 py-2 shadow-sm print:hidden">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:border-[#D92027] hover:text-[#D92027] font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.portal}</span>
            </button>

            <div className="flex items-center gap-2 font-serif font-extrabold text-base sm:text-lg text-stone-950 dark:text-white">
              <BrandMark size={24} className="w-6 h-6" />
              <span>
                {settings.siteName} · {t.epaper}
              </span>
            </div>

            <select
              value={editionName}
              onChange={(e) => setEditionName(e.target.value)}
              className="bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-sm px-2.5 py-1.5 text-xs font-semibold"
            >
              <option value="Dhaka Print Edition">{t.dhakaPrintEdition}</option>
              <option value="Global Edition">{t.globalEdition}</option>
              <option value="North America Edition">{t.northAmericaEdition}</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Date Stepper */}
            <div className="flex items-center bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-sm">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                className="p-1.5 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                title={t.previousDay}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="inline-flex items-center gap-1 px-2">
                <Calendar className="w-3.5 h-3.5 text-[#D92027]" />
                <input
                  type="date"
                  value={editionDate}
                  onChange={(e) => setEditionDate(e.target.value)}
                  className="bg-transparent text-xs font-semibold focus:outline-none"
                />
              </span>
              <button
                type="button"
                onClick={() => shiftDate(1)}
                className="p-1.5 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                title={t.nextDay}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Page Selector */}
            <div className="flex items-center gap-0.5 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-sm px-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <select
                value={currentPage}
                onChange={(e) => setCurrentPage(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold py-1 focus:outline-none"
              >
                {pages.map((p) => (
                  <option key={p.pageNumber} value={p.pageNumber} className="text-stone-900">
                    {t.pageLabel} {fmtNum(p.pageNumber)} · {p.pageTitle}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={currentPage >= pages.length}
                onClick={() => setCurrentPage((p) => Math.min(pages.length, p + 1))}
                className="p-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIndexOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:border-[#D92027] font-semibold cursor-pointer"
            >
              <List className="w-3.5 h-3.5" />
              <span>{t.indexLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setClipMode((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border font-semibold cursor-pointer ${
                clipMode
                  ? 'bg-[#D92027] text-white border-[#D92027]'
                  : 'border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:border-[#D92027]'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>{t.clippingTool}</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'single' ? 'double' : 'single'))}
              className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:border-[#D92027] font-semibold cursor-pointer"
            >
              {viewMode === 'single' ? <Columns className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
              <span>{viewMode === 'single' ? t.twoPages : t.singlePage}</span>
            </button>

            <div className="flex items-center gap-1 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-sm px-1.5 py-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
                className="p-0.5 hover:text-[#D92027] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="tabular-nums w-10 text-center font-semibold">
                {fmtNum(Math.round(zoom * 100))}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.35, +(z + 0.1).toFixed(2)))}
                className="p-0.5 hover:text-[#D92027] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-1.5 rounded-sm border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:border-[#D92027] cursor-pointer"
              title={t.searchIssue}
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="p-1.5 rounded-sm border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:border-[#D92027] cursor-pointer"
              title={t.printBroadsheet}
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Page Index Grid */}
      {indexOpen && (
        <div className="max-w-[1440px] mx-auto px-4 pt-4 print:hidden">
          <div className="bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-sm p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {pages.map((p) => (
              <button
                key={p.pageNumber}
                type="button"
                onClick={() => {
                  setCurrentPage(p.pageNumber);
                  setIndexOpen(false);
                }}
                className={`p-3 rounded-sm border text-left cursor-pointer ${
                  currentPage === p.pageNumber
                    ? 'border-[#D92027] bg-rose-50 dark:bg-rose-950/30'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                <span className="text-[11px] font-mono font-bold text-[#D92027] dark:text-rose-400">
                  {t.pageLabel} {fmtNum(p.pageNumber)}
                </span>
                <p className="text-xs font-bold mt-0.5 line-clamp-1">{p.pageTitle}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Prothom Alo E-Paper Workspace: Left Visual Page Rail + Broadsheet Viewer */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-6 flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Vertical Miniature Broadsheet Page Thumbnails */}
        <aside className="hidden lg:flex flex-col gap-2.5 w-44 shrink-0 sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto no-scrollbar print:hidden">
          {pages.map((p) => {
            const active = currentPage === p.pageNumber;
            return (
              <button
                key={`thumb-${p.pageNumber}`}
                type="button"
                onClick={() => setCurrentPage(p.pageNumber)}
                className={`w-full text-left bg-[#FFFDF7] text-stone-900 p-2 border transition-all cursor-pointer shadow-sm ${
                  active
                    ? 'border-[#D92027] ring-2 ring-[#D92027]/30'
                    : 'border-stone-300 hover:border-stone-600 opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                  <span className={active ? 'text-[#D92027]' : 'text-stone-700'}>
                    {t.pageLabel} {fmtNum(p.pageNumber)}
                  </span>
                </div>
                {/* Miniature broadsheet preview wireframe */}
                <div className="border border-stone-300 bg-white p-1 space-y-1">
                  <div className="h-1.5 bg-stone-900 w-full" />
                  <div className="grid grid-cols-3 gap-1">
                    <div className="col-span-2 aspect-[16/10] bg-stone-200 overflow-hidden">
                      {p.lead && (
                        <ResilientImage
                          src={p.lead.featuredImage}
                          alt={p.pageTitle}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="h-1 bg-stone-300 w-full" />
                      <div className="h-1 bg-stone-300 w-4/5" />
                      <div className="h-1 bg-stone-300 w-full" />
                    </div>
                  </div>
                </div>
                <p className="mt-1 text-[10.5px] font-bold text-stone-900 truncate">
                  {p.pageTitle}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Center Broadsheet Spread & Bottom Page Switcher */}
        <div className="flex-1 min-w-0 space-y-5 overflow-x-auto">
          <div
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
            className={`mx-auto transition-transform duration-150 ${
              viewMode === 'double' ? 'grid grid-cols-1 xl:grid-cols-2 gap-5 max-w-[1720px]' : ''
            }`}
          >
            {renderBroadsheetPage(activePageObj)}
            {viewMode === 'double' && nextPageObj && renderBroadsheetPage(nextPageObj)}
          </div>

          {/* Bottom Page Strip */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 print:hidden">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded-sm bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5 inline" />
            </button>
            {pages.map((p) => (
              <button
                key={`pg-btn-${p.pageNumber}`}
                type="button"
                onClick={() => setCurrentPage(p.pageNumber)}
                className={`px-3 py-1.5 rounded-sm border text-xs font-bold cursor-pointer ${
                  currentPage === p.pageNumber
                    ? 'bg-[#D92027] text-white border-[#D92027]'
                    : 'bg-white dark:bg-stone-900 border-stone-300 dark:border-stone-700 hover:border-[#D92027]'
                }`}
              >
                {fmtNum(p.pageNumber)} · {p.pageTitle}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= pages.length}
              onClick={() => setCurrentPage((p) => Math.min(pages.length, p + 1))}
              className="px-2.5 py-1.5 rounded-sm bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5 inline" />
            </button>
          </div>
        </div>
      </div>

      {/* Story Clip Reader Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 max-w-2xl w-full max-h-[88vh] overflow-y-auto rounded-sm border border-stone-300 dark:border-stone-700 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
              <span className="text-xs font-bold text-[#D92027] dark:text-rose-400">
                {selectedArticle.categoryName} · {fmtDigits(editionDate)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleListen(selectedArticle)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-sm bg-stone-100 dark:bg-stone-800 cursor-pointer"
                >
                  {speaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{speaking ? t.stop : t.listen}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('article', selectedArticle.slug);
                    setSelectedArticle(null);
                  }}
                  className="px-2.5 py-1 text-xs font-semibold rounded-sm bg-[#D92027] text-white cursor-pointer"
                >
                  {t.readFullStoryPrefix}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArticle(null);
                    window.speechSynthesis?.cancel();
                    setSpeaking(false);
                  }}
                  className="p-1.5 rounded-sm hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <h2 className="font-serif text-2xl font-extrabold text-stone-950 dark:text-white leading-snug">
              {selectedArticle.title}
            </h2>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-sm">
              <ResilientImage
                src={selectedArticle.featuredImage}
                alt={selectedArticle.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-stone-800 dark:text-stone-300">
              {selectedArticle.content.split('\n\n').map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search Issue Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 max-w-lg w-full rounded-sm border border-stone-300 dark:border-stone-700 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold">{t.searchThisIssue}</h3>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchIssuePlaceholder}
              className="w-full px-3 py-2 text-sm rounded-sm border border-stone-300 dark:border-stone-700 bg-transparent"
              autoFocus
            />
            <div className="max-h-72 overflow-y-auto divide-y divide-stone-200 dark:divide-stone-800">
              {searchResults.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setSelectedArticle(a);
                    setSearchOpen(false);
                  }}
                  className="w-full text-left py-2.5 hover:text-[#D92027] dark:hover:text-rose-400 text-sm font-medium cursor-pointer"
                >
                  {a.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

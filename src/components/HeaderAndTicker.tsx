import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Calendar,
  Check,
  CloudSun,
  ExternalLink,
  Menu,
  Moon,
  Radio,
  Search,
  Share2,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useNews } from '../context/NewsContext';
import {
  FEATURE_LABELS,
  formatBanglaCalendarDate,
  formatHijriCalendarDate,
  SOCIAL_NETWORK_NAMES,
} from '../data/translations';
import type { AffiliateLink, Category } from '../types';
import { AdBanner } from './AdBanner';
import { BrandMark } from './BrandMark';
import { SocialBrandIcon } from './FooterAndOverlays';
import { ResilientImage } from './ResilientImage';

interface HeaderProps {
  onOpenAuth: () => void;
  onQuickSubscribe: () => void;
}

interface HoverMenuState {
  type: 'category' | 'more';
  category?: Category;
  left: number;
  top: number;
}

function GlobalTranslateIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="9.25" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.6" />
      <ellipse cx="12" cy="12" rx="4" ry="9.25" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.85 12h18.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path
        d="M5.1 7.35c2.1 1.05 4.45 1.55 6.9 1.55s4.8-.5 6.9-1.55"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M5.1 16.65c2.1-1.05 4.45-1.55 6.9-1.55s4.8.5 6.9 1.55"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PortalHeader({ onOpenAuth }: HeaderProps) {
  const {
    categories,
    route,
    routeParam,
    navigate,
    darkMode,
    toggleDarkMode,
    adSlots,
    affiliateLinks,
    trackAffiliateClick,
    showToast,
    settings,
    user,
    isAdmin,
    staffUser,
    language,
    setLanguage,
    prefetchLanguageBundle,
    langMeta,
    languages,
    t,
    fmtNum,
    fmtDigits,
  } = useNews();

  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerSearchOpen, setDrawerSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [hoverMenu, setHoverMenu] = useState<HoverMenuState | null>(null);
  const [isStuck, setIsStuck] = useState(false);
  const [copiedAffId, setCopiedAffId] = useState<string | null>(null);
  const [weather, setWeather] = useState<{ tempC: number; city: string }>({
    tempC: 29,
    city: '',
  });

  const fx = FEATURE_LABELS[language] || FEATURE_LABELS.en;
  const headerAffiliates = affiliateLinks.filter((a) => a.isActive !== false).slice(0, 3);

  const handleAffiliateShare = (aff: AffiliateLink) => {
    void trackAffiliateClick(aff.id);
    const shortSafeLink =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?ref=${encodeURIComponent(aff.id)}`
        : aff.productUrl;
    const postHeadline = aff.customShareTitle || aff.title;
    const postSummary = aff.customShareBody || `${aff.platform}${aff.priceText ? ` · ${aff.priceText}` : ''}`;
    const hashSlug = aff.platform.replace(/[^a-zA-Z0-9\u0980-\u09FF]+/g, '');
    const caption = `${postHeadline}\n\n${postSummary}\n\n${shortSafeLink}\n\n#${settings.siteName.replace(/\s+/g, '')} #${hashSlug || 'Partner'}`;
    navigator.clipboard?.writeText(caption).catch(() => {});
    setCopiedAffId(aff.id);
    showToast(fx.shareAffiliateCopied);
    window.setTimeout(() => {
      setCopiedAffId((cur) => (cur === aff.id ? null : cur));
    }, 2200);
  };

  const mobileLangRef = useRef<HTMLDivElement>(null);
  const desktopLangRef = useRef<HTMLDivElement>(null);
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  const closeHoverTimer = useRef<number | null>(null);
  const closeLangTimer = useRef<number | null>(null);

  const openLangHover = () => {
    if (closeLangTimer.current) {
      window.clearTimeout(closeLangTimer.current);
      closeLangTimer.current = null;
    }
    setHoverMenu(null);
    setLangOpen(true);
  };

  const scheduleCloseLang = () => {
    if (closeLangTimer.current) window.clearTimeout(closeLangTimer.current);
    closeLangTimer.current = window.setTimeout(() => {
      setLangOpen(false);
    }, 160);
  };

  useEffect(() => {
    return () => {
      if (closeLangTimer.current) window.clearTimeout(closeLangTimer.current);
    };
  }, []);

  // Track when the sticky menubar sticks to top of viewport
  useEffect(() => {
    const el = stickySentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setIsStuck(!entry.isIntersecting),
      { threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Lock body scroll & handle Escape when the Prothom Alo style drawer is open
  useEffect(() => {
    if (!menuDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [menuDrawerOpen]);

  // Close language dropdown on outside click / Escape
  useEffect(() => {
    if (!langOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inMobile = mobileLangRef.current?.contains(target);
      const inDesktop = desktopLangRef.current?.contains(target);
      if (!inMobile && !inDesktop) {
        setLangOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [langOpen]);

  // Fetch visitor live temperature + city
  useEffect(() => {
    let active = true;
    fetch(`/api/weather?lang=${encodeURIComponent(language)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.tempC === 'number' && data.city) {
          setWeather({ tempC: Math.round(data.tempC), city: String(data.city) });
        }
      })
      .catch(() => {
        // retain sensible default
      });
    return () => {
      active = false;
    };
  }, [language]);

  const activeCategorySlug = route === 'category' ? routeParam.split('::')[0] : '';
  const activeCategories = categories.filter((c) => c.isActive !== false);

  // Pull Health & Jobs & Career out of "More" onto the main menubar
  // Health sits between Entertainment (last of mainCategories) and Jobs & Career
  const healthCategory = activeCategories.find((c) => c.id === 'health');
  const jobsCategory = activeCategories.find((c) => c.id === 'jobs');
  const otherCategories = activeCategories.filter((c) => c.id !== 'jobs' && c.id !== 'health');
  const mainCategories = otherCategories.slice(0, 9);
  const moreCategories = otherCategories.slice(9);
  const drawerCategories = [
    ...mainCategories,
    ...(healthCategory ? [healthCategory] : []),
    ...(jobsCategory ? [jobsCategory] : []),
  ];

  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const formattedGregorianDate = fmtDigits(
    now.toLocaleDateString(langMeta.locale, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  );
  const formattedBanglaDate = formatBanglaCalendarDate(now, language);
  const formattedHijriDate = formatHijriCalendarDate(now, language);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('search', searchTerm.trim());
    setSearchOpen(false);
  };

  const cancelCloseHover = () => {
    if (closeHoverTimer.current) {
      window.clearTimeout(closeHoverTimer.current);
      closeHoverTimer.current = null;
    }
  };

  const scheduleCloseHover = () => {
    cancelCloseHover();
    closeHoverTimer.current = window.setTimeout(() => {
      setHoverMenu(null);
    }, 150);
  };

  const openCategoryHover = (cat: Category, el: HTMLElement) => {
    cancelCloseHover();
    const subs = (cat.subCategories || []).filter((s) => s.showInMenu !== false);
    if (subs.length === 0) {
      setHoverMenu(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const panelWidth = Math.min(320, window.innerWidth - 16);
    const preferredLeft = langMeta.dir === 'rtl' ? rect.right - panelWidth : rect.left;
    const clampedLeft = Math.max(8, Math.min(preferredLeft, window.innerWidth - panelWidth - 8));
    setHoverMenu({
      type: 'category',
      category: cat,
      left: clampedLeft,
      top: rect.bottom + 1,
    });
  };

  const openMoreHover = (el: HTMLElement) => {
    cancelCloseHover();
    const rect = el.getBoundingClientRect();
    const panelWidth = Math.min(360, window.innerWidth - 16);
    const preferredLeft = langMeta.dir === 'rtl' ? rect.right - panelWidth : rect.left;
    const clampedLeft = Math.max(8, Math.min(preferredLeft, window.innerWidth - panelWidth - 8));
    setHoverMenu({
      type: 'more',
      left: clampedLeft,
      top: rect.bottom + 1,
    });
  };

  const renderUserAvatar = () => {
    if (user?.photoURL) {
      return (
        <img
          src={user.photoURL}
          alt={user.displayName || t.account}
          referrerPolicy="no-referrer"
          className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover border border-stone-300 dark:border-stone-600"
        />
      );
    }
    const label = user?.displayName || user?.email || staffUser?.name || 'A';
    return (
      <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#D92027] text-white text-[11px] font-bold flex items-center justify-center uppercase">
        {label.charAt(0)}
      </span>
    );
  };

  const renderUtilityCluster = (
    refObj: React.RefObject<HTMLDivElement | null>,
    compactMobile = false,
    compactSticky = false
  ) => (
    <div
      className={`shrink-0 flex items-center ${
        compactMobile
          ? 'gap-0.5'
          : compactSticky
          ? 'gap-0.5 ps-1.5 border-s border-stone-200 dark:border-stone-800'
          : 'gap-0.5 sm:gap-1 ps-1.5 border-s border-stone-200 dark:border-stone-800'
      }`}
    >
      {/* 1. Global Translate Dropdown (Top 16 World Languages) */}
      <div
        ref={refObj}
        className="relative"
        onMouseEnter={openLangHover}
        onMouseLeave={scheduleCloseLang}
      >
        <button
          type="button"
          onClick={() => setLangOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={langOpen}
          aria-label={t.selectLanguage}
          title={t.selectLanguage}
          className={`inline-flex items-center gap-1.5 px-2 py-1 text-[10.5px] font-semibold border rounded-md shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            language !== 'en'
              ? 'border-[#D92027]/35 bg-rose-50/90 dark:bg-rose-950/45 text-[#D92027] dark:text-rose-300 hover:border-[#D92027]/60'
              : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:border-stone-400 dark:hover:border-stone-500 hover:bg-stone-50 dark:hover:bg-stone-800/80'
          }`}
        >
          <GlobalTranslateIcon className="w-[15px] h-[15px] shrink-0" />
          <span className="font-mono font-bold tracking-tight leading-none">{langMeta.shortCode}</span>
        </button>

        {langOpen && (
          <div
            className={`absolute top-full pt-2 z-50 w-[min(22.5rem,calc(100vw-1rem))] sm:w-[360px] ${
              langMeta.dir === 'rtl' ? 'left-0' : 'right-0'
            }`}
          >
            <div
              role="listbox"
              aria-label={t.topLanguagesLabel}
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-md shadow-2xl overflow-hidden"
            >
            <div className="px-3.5 py-2 bg-stone-50 dark:bg-stone-800/80 border-b border-stone-200 dark:border-stone-700 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-stone-900 dark:text-white">
                <GlobalTranslateIcon className="w-4 h-4 text-[#D92027] dark:text-rose-400 shrink-0" />
                <span>{t.topLanguagesLabel}</span>
              </div>
              <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
                {fmtNum(languages.length)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1.5">
              {languages.map((item) => {
                const active = item.code === language;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => prefetchLanguageBundle(item.code)}
                    onFocus={() => prefetchLanguageBundle(item.code)}
                    onClick={() => {
                      setLanguage(item.code);
                      setLangOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded border flex items-center justify-between gap-1.5 text-start transition-colors cursor-pointer min-w-0 ${
                      active
                        ? 'border-[#D92027]/40 bg-rose-50/90 dark:bg-rose-950/40 text-[#D92027] dark:text-rose-300'
                        : 'border-stone-200/70 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/60 hover:border-stone-300 dark:hover:border-stone-700 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[13px] font-bold truncate">{item.nativeName}</span>
                        <span className="hidden sm:inline text-[9px] font-mono px-1 py-0.5 rounded-sm bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 shrink-0">
                          {item.brandName}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-stone-500 dark:text-stone-400 truncate">
                        {item.englishName}
                      </p>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 text-[#D92027] dark:text-rose-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Search */}
      <button
        type="button"
        onClick={() => setSearchOpen((v) => !v)}
        className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-100 transition-colors cursor-pointer shrink-0"
        aria-label={t.search}
        title={t.search}
      >
        <Search className="w-4 h-4" />
      </button>

      {/* 3. E-Paper */}
      <button
        type="button"
        onClick={() => navigate('epaper')}
        className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-[#D92027] dark:text-rose-400 transition-colors cursor-pointer shrink-0"
        aria-label={t.epaper}
        title={t.epaper}
      >
        <BookOpen className="w-4 h-4" />
      </button>

      {/* 4. Dark Mode */}
      <button
        type="button"
        onClick={toggleDarkMode}
        className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition-colors cursor-pointer shrink-0"
        aria-label={t.toggleColorTheme}
        title={darkMode ? t.switchToLight : t.switchToDark}
      >
        {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* 5. Log In / Profile Pic ONLY when logged in */}
      {user || staffUser ? (
        <button
          type="button"
          onClick={onOpenAuth}
          className="p-0.5 rounded-full hover:ring-2 hover:ring-[#D92027] transition-all cursor-pointer shrink-0"
          aria-label={user?.displayName || staffUser?.name || t.account}
          title={user?.displayName || staffUser?.name || t.account}
        >
          {renderUserAvatar()}
        </button>
      ) : (
        <button
          type="button"
          onClick={onOpenAuth}
          className={`inline-flex items-center gap-1 ${
            compactMobile || compactSticky ? 'p-1.5' : 'px-2 py-1'
          } text-[11px] font-semibold border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 hover:border-[#D92027] hover:text-[#D92027] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
          aria-label={t.signIn}
          title={t.signIn}
        >
          <User className="w-3.5 h-3.5" />
          {!compactMobile && !compactSticky && <span className="hidden xl:inline">{t.signIn}</span>}
        </button>
      )}
    </div>
  );

  const renderMenuButtons = () => (
    <>
      <button
        type="button"
        onClick={() => {
          setHoverMenu(null);
          navigate('latest');
        }}
        onMouseEnter={() => setHoverMenu(null)}
        className={`py-2 border-b-2 -mb-[2px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
          route === 'latest'
            ? 'border-[#D92027] text-[#D92027] dark:text-rose-400 font-extrabold'
            : 'border-transparent text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400'
        }`}
      >
        {t.latest}
      </button>

      {mainCategories.map((cat) => {
        const isActive = activeCategorySlug === cat.slug || activeCategorySlug === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setHoverMenu(null);
              navigate('category', cat.slug);
            }}
            onMouseEnter={(e) => openCategoryHover(cat, e.currentTarget)}
            onMouseLeave={scheduleCloseHover}
            className={`py-2 border-b-2 -mb-[2px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isActive
                ? 'border-[#D92027] text-[#D92027] dark:text-rose-400 font-extrabold'
                : 'border-transparent text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400'
            }`}
          >
            {cat.name}
          </button>
        );
      })}

      {/* Health Menu — Evenly Spaced Between Entertainment and Jobs & Career */}
      {healthCategory && (
        <button
          type="button"
          onClick={() => {
            setHoverMenu(null);
            navigate('category', healthCategory.slug);
          }}
          onMouseEnter={(e) => openCategoryHover(healthCategory, e.currentTarget)}
          onMouseLeave={scheduleCloseHover}
          className={`py-2 border-b-2 -mb-[2px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeCategorySlug === healthCategory.slug || activeCategorySlug === healthCategory.id
              ? 'border-[#D92027] text-[#D92027] dark:text-rose-400 font-extrabold'
              : 'border-transparent text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400'
          }`}
        >
          {healthCategory.name}
        </button>
      )}

      {/* Jobs & Career Menu — Placed Right Before "More" */}
      {jobsCategory && (
        <button
          type="button"
          onClick={() => {
            setHoverMenu(null);
            navigate('category', jobsCategory.slug);
          }}
          onMouseEnter={(e) => openCategoryHover(jobsCategory, e.currentTarget)}
          onMouseLeave={scheduleCloseHover}
          className={`py-2 border-b-2 -mb-[2px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeCategorySlug === jobsCategory.slug || activeCategorySlug === jobsCategory.id
              ? 'border-[#D92027] text-[#D92027] dark:text-rose-400 font-extrabold'
              : 'border-transparent text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400'
          }`}
        >
          {jobsCategory.name}
        </button>
      )}

      {/* "More" Menu — Inline & Identical Style to Other Menus */}
      <button
        type="button"
        onClick={(e) => openMoreHover(e.currentTarget)}
        onMouseEnter={(e) => openMoreHover(e.currentTarget)}
        onMouseLeave={scheduleCloseHover}
        className={`py-2 border-b-2 -mb-[2px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
          moreCategories.some((mc) => mc.slug === activeCategorySlug || mc.id === activeCategorySlug) ||
          route === 'breaking' ||
          route === 'video' ||
          route === 'photo-gallery'
            ? 'border-[#D92027] text-[#D92027] dark:text-rose-400 font-extrabold'
            : 'border-transparent text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400'
        }`}
      >
        {t.more}
      </button>
    </>
  );

  return (
    <>
      <header className="bg-white dark:bg-[#12151a] print:hidden">
        {/* Top Single-Line Multi-Calendar Date & Temperature Bar (All Viewports) */}
        <div className="bg-stone-50 dark:bg-[#0d0f13] border-b border-stone-200 dark:border-stone-800">
          <div className="max-w-[1280px] mx-auto px-3 sm:px-5 py-1.5 flex items-center justify-between gap-3 text-[13.5px] sm:text-sm font-medium text-stone-700 dark:text-stone-300">
            <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar whitespace-nowrap flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-[#D92027] dark:text-rose-400 shrink-0" aria-hidden="true" />
              <span className="font-semibold text-stone-900 dark:text-stone-100">
                {formattedBanglaDate}
              </span>
              <span className="text-stone-400 dark:text-stone-600" aria-hidden="true">·</span>
              <span className="text-stone-800 dark:text-stone-200">{formattedGregorianDate}</span>
              <span className="text-stone-400 dark:text-stone-600" aria-hidden="true">·</span>
              <span className="text-stone-600 dark:text-stone-400">{formattedHijriDate}</span>
            </div>
            <div className="shrink-0 flex items-center gap-1.5 whitespace-nowrap ps-3 border-s border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 font-semibold">
              <CloudSun className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{fmtDigits(weather.tempC)}°C</span>
              {weather.city && (
                <span className="hidden sm:inline text-stone-500 dark:text-stone-400 font-normal">
                  ({weather.city})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Masthead Row: Larger Logo + Centered Full 728x90 Ad with Balanced Sides (+ Optional Affiliates Only When ON) */}
        {settings.showAffiliates === true && headerAffiliates.length > 0 ? (
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-3 flex flex-wrap min-[1360px]:flex-nowrap items-center justify-between gap-3">
            {/* Desktop & Tab Larger Hamburger + Larger Right-Shifted Logo */}
            <div className="hidden md:flex items-center gap-3.5 lg:gap-5 shrink-0">
              <button
                type="button"
                onClick={() => setMenuDrawerOpen((v) => !v)}
                className="p-2 -ms-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-100 transition-colors cursor-pointer shrink-0"
                aria-label={t.toggleMenu}
                aria-expanded={menuDrawerOpen}
              >
                {menuDrawerOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
              </button>

              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('home');
                }}
                dir={langMeta.dir}
                className="inline-flex items-center gap-3 lg:ms-4 group shrink-0"
              >
                <BrandMark
                  size={58}
                  className="w-12 h-12 lg:w-[58px] lg:h-[58px] transition-transform duration-200 group-hover:scale-105"
                />
                <div className="inline-flex flex-col items-center leading-none">
                  <span className="font-brand text-[2.15rem] lg:text-[2.7rem] xl:text-[2.95rem] font-black leading-[0.86] text-stone-950 dark:text-white whitespace-nowrap group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors">
                    {settings.siteName}
                  </span>
                  <span
                    dir={langMeta.dir}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-[9.5px] lg:text-[10.5px] font-bold tracking-[0.04em] text-stone-700 dark:text-stone-300 mt-[3px] whitespace-nowrap"
                  >
                    <span className="flex-1 min-w-[12px] h-[1.5px] bg-[#D92027] dark:bg-rose-500 rounded-full shrink-0" aria-hidden="true" />
                    <span className="shrink-0">{settings.siteTagline}</span>
                    <span className="flex-1 min-w-[12px] h-[1.5px] bg-[#D92027] dark:bg-rose-500 rounded-full shrink-0" aria-hidden="true" />
                  </span>
                </div>
              </a>
            </div>

            {/* Non-Dismissible Header Ad at Full 728x90 Leaderboard Size */}
            <div className="w-full md:flex-1 lg:w-[728px] lg:max-w-[728px] lg:flex-none flex justify-center shrink-0">
              <AdBanner
                slotId="AD-01"
                adSlots={adSlots}
                leaderboard728
                className="w-full"
              />
            </div>

            {/* Desktop 3 Affiliate Share-to-Earn Cards — Strictly Hidden Unless Turned ON in Admin */}
            <div className="hidden lg:grid grid-cols-3 gap-2.5 w-full min-[1360px]:w-auto min-[1360px]:flex-1 min-[1360px]:min-w-[390px]">
              {headerAffiliates.map((aff) => {
                const isCopied = copiedAffId === aff.id;
                return (
                  <div
                    key={aff.id}
                    className="flex flex-col rounded-sm border border-stone-200 dark:border-stone-800 bg-stone-50/90 dark:bg-stone-900/80 hover:border-[#D92027]/60 transition-colors overflow-hidden min-w-0"
                  >
                    <a
                      href={aff.productUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void trackAffiliateClick(aff.id)}
                      className="w-full aspect-[16/9] min-h-[76px] max-h-[112px] overflow-hidden bg-stone-200 dark:bg-stone-800 block shrink-0"
                    >
                      <ResilientImage
                        src={aff.imageUrl}
                        alt={aff.title}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-200"
                      />
                    </a>
                    <div className="p-2 flex-1 flex flex-col justify-between gap-1.5 min-w-0">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-1 text-[9.5px] font-bold text-[#D92027] dark:text-rose-400">
                          <span className="truncate">{aff.badgeText || aff.platform}</span>
                          {aff.priceText && (
                            <span className="text-stone-800 dark:text-stone-200 font-mono shrink-0">
                              {aff.priceText}
                            </span>
                          )}
                        </div>
                        <a
                          href={aff.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => void trackAffiliateClick(aff.id)}
                          className="block text-[11.5px] font-bold leading-snug text-stone-950 dark:text-stone-100 hover:text-[#D92027] dark:hover:text-rose-400 line-clamp-2"
                          title={aff.title}
                        >
                          {aff.title}
                        </a>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleAffiliateShare(aff)}
                          className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-sm text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            isCopied
                              ? 'bg-emerald-700 text-white'
                              : 'bg-[#D92027] hover:bg-[#b81b21] text-white'
                          }`}
                        >
                          {isCopied ? <Check className="w-3 h-3" /> : <Share2 className="w-3 h-3" />}
                          <span>{fx.shareAndEarn}</span>
                        </button>
                        <a
                          href={aff.productUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => void trackAffiliateClick(aff.id)}
                          className="p-1 border border-stone-200 dark:border-stone-700 rounded-sm text-stone-600 dark:text-stone-300 hover:text-[#D92027] hover:border-[#D92027]"
                          title={aff.ctaText || t.viewOffer}
                          aria-label={aff.ctaText || t.viewOffer}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-[1340px] mx-auto px-3 sm:px-5 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Left: Desktop & Tablet Hamburger + Brand Logo */}
            <div className="hidden md:flex items-center gap-3 lg:gap-5 shrink-0">
              <button
                type="button"
                onClick={() => setMenuDrawerOpen((v) => !v)}
                className="p-1.5 -ms-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-100 transition-colors cursor-pointer shrink-0"
                aria-label={t.toggleMenu}
                aria-expanded={menuDrawerOpen}
              >
                {menuDrawerOpen ? <X className="w-6 h-6 lg:w-7 lg:h-7" /> : <Menu className="w-6 h-6 lg:w-7 lg:h-7" />}
              </button>

              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('home');
                }}
                dir={langMeta.dir}
                className="inline-flex items-center gap-2.5 lg:gap-3 lg:ms-4 xl:ms-6 group shrink-0"
              >
                <BrandMark
                  size={60}
                  className="w-12 h-12 lg:w-[60px] lg:h-[60px] transition-transform duration-200 group-hover:scale-105"
                />
                <div className="inline-flex flex-col items-center leading-none">
                  <span className="font-brand text-[2.1rem] lg:text-[2.75rem] xl:text-[3.05rem] font-black leading-[0.86] text-stone-950 dark:text-white whitespace-nowrap group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors">
                    {settings.siteName}
                  </span>
                  <span
                    dir={langMeta.dir}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-[9.5px] lg:text-[10.5px] font-bold tracking-[0.04em] text-stone-700 dark:text-stone-300 mt-[3px] whitespace-nowrap"
                  >
                    <span className="flex-1 min-w-[12px] h-[1.5px] bg-[#D92027] dark:bg-rose-500 rounded-full shrink-0" aria-hidden="true" />
                    <span className="shrink-0">{settings.siteTagline}</span>
                    <span className="flex-1 min-w-[12px] h-[1.5px] bg-[#D92027] dark:bg-rose-500 rounded-full shrink-0" aria-hidden="true" />
                  </span>
                </div>
              </a>
            </div>

            {/* Right-Aligned AD-01 Responsive Across Mobile, Tablet & Desktop */}
            <div className="w-full min-w-0 md:flex-1 lg:w-[728px] lg:flex-none flex justify-center md:justify-end lg:mr-8 xl:mr-14">
              <AdBanner
                slotId="AD-01"
                adSlots={adSlots}
                leaderboard728
                className="w-full max-w-[728px]"
              />
            </div>
          </div>
        )}
      </header>

      {/* Sticky Sentinel (tracks when menubar sticks to viewport top) */}
      <div ref={stickySentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />

      {/* Sticky Menubar Across All Viewports — Identical Footprint Between Normal & Sticky */}
      <div className="sticky top-0 z-40 border-t border-stone-200 dark:border-stone-800 border-b-2 border-b-stone-900 dark:border-b-stone-700 bg-white/95 dark:bg-[#12151a]/95 backdrop-blur-sm print:hidden">
        {/* MOBILE Sticky Header Bar (< md): Original Crisp Mobile Menu + Logo + Utilities */}
        <div className="md:hidden">
          <div className="px-2.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setMenuDrawerOpen((v) => !v)}
                className="p-1.5 -ms-0.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-100 cursor-pointer shrink-0"
                aria-label={t.toggleMenu}
                aria-expanded={menuDrawerOpen}
              >
                {menuDrawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('home');
                }}
                dir={langMeta.dir}
                className="inline-flex items-center gap-1.5 min-w-0"
              >
                <BrandMark size={28} className="w-[28px] h-[28px] shrink-0" />
                <div className="inline-flex flex-col items-start leading-none min-w-0">
                  <span className="font-brand text-[19px] sm:text-[21px] font-black leading-[0.95] text-stone-950 dark:text-white whitespace-nowrap truncate max-w-[165px]">
                    {settings.siteName}
                  </span>
                  <span
                    dir={langMeta.dir}
                    className="inline-flex items-center gap-1 text-[8px] font-bold tracking-[0.02em] text-stone-700 dark:text-stone-300 mt-[2px] whitespace-nowrap truncate max-w-[165px]"
                  >
                    <span className="w-2.5 h-[1.5px] bg-[#D92027] dark:bg-rose-500 rounded-full shrink-0" aria-hidden="true" />
                    <span className="truncate">{settings.siteTagline}</span>
                  </span>
                </div>
              </a>
            </div>

            {/* Right of Logo on Mobile: Global Translate, Search, E-Paper, Dark Mode, Log In */}
            {renderUtilityCluster(mobileLangRef, true)}
          </div>

          {/* Mobile Scrollable Category Strip (Consistent Size, Zero Scrollbar, Zero Arrows) */}
          <nav
            aria-label="Primary Sections Mobile"
            className="px-3 flex items-center gap-3 sm:gap-4 overflow-x-auto overflow-y-hidden no-scrollbar border-t border-stone-100 dark:border-stone-800 text-[clamp(12px,3.2vw,14px)] font-bold"
          >
            {renderMenuButtons()}
          </nav>
        </div>

        {/* TABLET & DESKTOP Menubar (>= md): Reserved Sticky Logo Slot + Zero-Shift Menus + Utilities */}
        <div className="hidden md:flex max-w-[1340px] mx-auto px-3 sm:px-5 items-center justify-between gap-1.5 lg:gap-2 min-h-[44px]">
          {/* Reserved Logo Slot: Holds Exact Width Even Before Sticky So Menus Never Shift on Scroll */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              if (!isStuck) return;
              navigate('home');
            }}
            dir={langMeta.dir}
            aria-hidden={!isStuck}
            tabIndex={isStuck ? 0 : -1}
            className={`inline-flex items-center gap-1.5 shrink-0 group pe-2 me-0.5 lg:pe-2.5 lg:me-1 border-e transition-opacity duration-200 ${
              isStuck
                ? 'opacity-100 border-stone-200 dark:border-stone-800'
                : 'opacity-0 border-transparent pointer-events-none select-none'
            }`}
          >
            <BrandMark size={26} className="w-[22px] h-[22px] lg:w-[26px] lg:h-[26px] shrink-0 transition-transform group-hover:scale-105" />
            <span className="font-brand text-[16px] lg:text-[19px] font-black text-stone-950 dark:text-white whitespace-nowrap group-hover:text-[#D92027] dark:group-hover:text-rose-400">
              {settings.siteName}
            </span>
          </a>

          {/* Equal Spacing Across All Menu Items in Both Normal & Sticky States */}
          <nav
            aria-label="Primary Sections"
            className="flex-1 min-w-0 flex items-center justify-between gap-1 md:gap-1.5 lg:gap-2 xl:gap-2.5 px-1 overflow-x-auto overflow-y-hidden no-scrollbar font-bold text-[clamp(11px,1.05vw,14.5px)]"
          >
            {renderMenuButtons()}
          </nav>

          {/* Right Options Identical in Normal & Sticky */}
          {renderUtilityCluster(desktopLangRef, false, false)}
        </div>

        {/* Expandable Search Bar Attached Under Sticky Menubar */}
        {searchOpen && (
          <div className="border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/95">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-[1280px] mx-auto px-3 sm:px-6 py-2.5 flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-stone-400 shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="flex-1 bg-transparent text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="px-3.5 py-1 text-xs font-semibold bg-[#D92027] text-white rounded-sm hover:bg-[#b81b21] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.search}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

      </div>

      {/* Full-Page Directory Menu Portaled to Body (100% Isolated Above Sticky Header, Ticker, Main Content, and Ads) */}
      {menuDrawerOpen && typeof document !== 'undefined' && createPortal((() => {
          const sn = SOCIAL_NETWORK_NAMES[language] || {};
          const socialLinks = [
            { key: 'Facebook', label: sn.Facebook || 'Facebook', url: settings.facebookUrl },
            { key: 'X', label: sn.X || 'X', url: settings.xUrl },
            { key: 'Instagram', label: sn.Instagram || 'Instagram', url: settings.instagramUrl },
            { key: 'YouTube', label: sn.YouTube || 'YouTube', url: settings.youtubeUrl },
            { key: 'LinkedIn', label: sn.LinkedIn || 'LinkedIn', url: settings.linkedinUrl },
            { key: 'Reddit', label: sn.Reddit || 'Reddit', url: settings.redditUrl },
            { key: 'Threads', label: sn.Threads || 'Threads', url: settings.threadsUrl },
            { key: 'Bluesky', label: sn.Bluesky || 'Bluesky', url: settings.blueskyUrl },
            { key: 'TikTok', label: sn.TikTok || 'TikTok', url: settings.tiktokUrl },
            { key: 'Pinterest', label: sn.Pinterest || 'Pinterest', url: settings.pinterestUrl },
            { key: 'WhatsApp', label: sn.WhatsApp || 'WhatsApp', url: settings.whatsappChannelUrl },
            { key: 'Telegram', label: sn.Telegram || 'Telegram', url: settings.telegramUrl },
          ].filter((s) => Boolean(s.url));

          const institutionalLinks = [
            { key: 'about', label: t.about, action: () => { navigate('about'); setMenuDrawerOpen(false); } },
            { key: 'contact', label: t.contact, action: () => { navigate('contact'); setMenuDrawerOpen(false); } },
            { key: 'editorial-policy', label: t.editorialPolicy, action: () => { navigate('editorial-policy'); setMenuDrawerOpen(false); } },
            { key: 'corrections-policy', label: t.corrections, action: () => { navigate('corrections-policy'); setMenuDrawerOpen(false); } },
            { key: 'privacy-policy', label: t.privacy, action: () => { navigate('privacy-policy'); setMenuDrawerOpen(false); } },
            { key: 'terms', label: t.terms, action: () => { navigate('terms'); setMenuDrawerOpen(false); } },
            { key: 'ad-policy', label: t.adPolicy, action: () => { navigate('ad-policy'); setMenuDrawerOpen(false); } },
          ];

          return (
            <div
              className="fixed inset-0 z-[80] w-screen h-[100dvh] bg-white dark:bg-[#12151a] flex flex-col overflow-hidden print:hidden"
              role="dialog"
              aria-modal="true"
              aria-label={t.sectionsTitle}
            >
              <div className="max-w-[980px] w-full mx-auto flex-1 min-h-0 flex flex-col bg-white dark:bg-[#12151a] md:border-x md:border-stone-200 dark:md:border-stone-800">
                {/* 1. Menu Page Header: Logo on Left + Close Button on Right */}
                <div className="shrink-0 px-4 sm:px-6 py-3 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('home');
                      setMenuDrawerOpen(false);
                    }}
                    dir={langMeta.dir}
                    className="inline-flex items-center gap-2 shrink-0 group"
                  >
                    <BrandMark size={30} className="w-[30px] h-[30px] shrink-0" />
                    <span className="font-brand text-[24px] sm:text-[26px] font-black text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors">
                      {settings.siteName}
                    </span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setMenuDrawerOpen(false)}
                    className="p-2 -mr-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 cursor-pointer shrink-0"
                    aria-label={t.close}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* 2. Action Strip Directly Below Header: Latest | Log In | Search */}
                <div className="shrink-0 border-b border-stone-200 dark:border-stone-800 bg-stone-50/90 dark:bg-[#0d0f13]">
                  <div className="grid grid-cols-3 divide-x divide-stone-200 dark:divide-stone-800">
                    {/* Latest */}
                    <button
                      type="button"
                      onClick={() => {
                        navigate('latest');
                        setMenuDrawerOpen(false);
                      }}
                      className={`py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-[13.5px] font-bold transition-colors cursor-pointer ${
                        route === 'latest'
                          ? 'text-[#D92027] dark:text-rose-400 bg-white dark:bg-[#12151a]'
                          : 'text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400'
                      }`}
                    >
                      <Radio className="w-3.5 h-3.5 text-[#D92027] dark:text-rose-400 shrink-0" />
                      <span className="truncate">{t.latest}</span>
                    </button>

                    {/* Log In / Profile */}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuDrawerOpen(false);
                        onOpenAuth();
                      }}
                      className="py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-[13.5px] font-bold text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer min-w-0"
                    >
                      {user || staffUser ? (
                        <>
                          {renderUserAvatar()}
                          <span className="truncate">
                            {(user?.displayName || staffUser?.name || t.account).split(' ')[0]}
                          </span>
                        </>
                      ) : (
                        <>
                          <User className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{t.signIn}</span>
                        </>
                      )}
                    </button>

                    {/* Search Toggle */}
                    <button
                      type="button"
                      onClick={() => setDrawerSearchOpen((v) => !v)}
                      aria-expanded={drawerSearchOpen}
                      className={`py-2.5 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-[13.5px] font-bold transition-colors cursor-pointer ${
                        drawerSearchOpen
                          ? 'text-[#D92027] dark:text-rose-400 bg-white dark:bg-[#12151a]'
                          : 'text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400'
                      }`}
                    >
                      <Search className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.search}</span>
                    </button>
                  </div>

                  {drawerSearchOpen && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        navigate('search', searchTerm.trim());
                        setDrawerSearchOpen(false);
                        setMenuDrawerOpen(false);
                      }}
                      className="px-4 sm:px-6 py-2.5 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#12151a] flex items-center gap-2.5"
                    >
                      <Search className="w-4 h-4 text-stone-400 shrink-0" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t.searchPlaceholder}
                        className="flex-1 min-w-0 bg-transparent text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="px-3 py-1 text-xs font-bold bg-[#D92027] hover:bg-[#b81b21] text-white rounded-sm cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        {t.search}
                      </button>
                    </form>
                  )}
                </div>

                {/* 3. Scrollable Main Menus (Stacked Vertically) + Sub-Menus Right Beside Each Main Menu */}
                <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-stone-200 dark:divide-stone-800">
                  {drawerCategories.map((cat) => {
                    const subs = (cat.subCategories || []).filter((s) => s.showInMenu !== false);
                    const isCatActive = activeCategorySlug === cat.slug || activeCategorySlug === cat.id;
                    return (
                      <div
                        key={cat.id}
                        className="px-4 sm:px-6 py-3.5 flex items-start gap-3 sm:gap-6"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            navigate('category', cat.slug);
                            setMenuDrawerOpen(false);
                          }}
                          className={`w-[34%] sm:w-[25%] shrink-0 text-left font-bold text-[15px] sm:text-base leading-snug transition-colors cursor-pointer pt-0.5 ${
                            isCatActive
                              ? 'text-[#D92027] dark:text-rose-400'
                              : 'text-stone-950 dark:text-white hover:text-[#D92027] dark:hover:text-rose-400'
                          }`}
                        >
                          {cat.name}
                        </button>

                        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13.5px] leading-snug">
                          {subs.length > 0 ? (
                            subs.map((sub, sIdx) => (
                              <span key={sub.id} className="inline-flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigate('category', `${cat.slug}::${sub.id}`);
                                    setMenuDrawerOpen(false);
                                  }}
                                  className="text-left font-medium text-stone-600 dark:text-stone-300 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer"
                                >
                                  {sub.name}
                                </button>
                                {sIdx < subs.length - 1 && (
                                  <span className="text-stone-300 dark:text-stone-700 select-none" aria-hidden="true">
                                    ·
                                  </span>
                                )}
                              </span>
                            ))
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                navigate('category', cat.slug);
                                setMenuDrawerOpen(false);
                              }}
                              className="text-left font-medium text-stone-600 dark:text-stone-300 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer"
                            >
                              {t.allCategoryPrefix} · {cat.name}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* "More" Row with Extra Categories & Special Feeds on Right */}
                  <div className="px-4 sm:px-6 py-3.5 flex items-start gap-3 sm:gap-6">
                    <span className="w-[34%] sm:w-[25%] shrink-0 text-left font-bold text-[15px] sm:text-base leading-snug text-stone-950 dark:text-white pt-0.5">
                      {t.more}
                    </span>

                    <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13.5px] leading-snug">
                      {[
                        ...moreCategories.map((mc) => ({
                          key: mc.id,
                          label: mc.name,
                          action: () => {
                            navigate('category', mc.slug);
                            setMenuDrawerOpen(false);
                          },
                        })),
                        {
                          key: 'breaking',
                          label: t.breaking,
                          action: () => {
                            navigate('breaking');
                            setMenuDrawerOpen(false);
                          },
                        },
                        {
                          key: 'epaper',
                          label: t.epaper,
                          action: () => {
                            navigate('epaper');
                            setMenuDrawerOpen(false);
                          },
                        },
                        {
                          key: 'photo-gallery',
                          label: t.photos,
                          action: () => {
                            navigate('photo-gallery');
                            setMenuDrawerOpen(false);
                          },
                        },
                        {
                          key: 'video',
                          label: t.videos,
                          action: () => {
                            navigate('video');
                            setMenuDrawerOpen(false);
                          },
                        },
                      ].map((item, idx, arr) => (
                        <span key={item.key} className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={item.action}
                            className="text-left font-medium text-stone-600 dark:text-stone-300 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            {item.label}
                          </button>
                          {idx < arr.length - 1 && (
                            <span className="text-stone-300 dark:text-stone-700 select-none" aria-hidden="true">
                              ·
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4. Bottom Pinned Footer: Social Brand Logos Only + Single-Line Institutional Pages */}
                <div className="shrink-0 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#0d0f13]">
                  {/* Social Media Brand Icons Only */}
                  {socialLinks.length > 0 && (
                    <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-center gap-2 border-b border-stone-200/80 dark:border-stone-800/80">
                      {socialLinks.map((s) => (
                        <a
                          key={s.key}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={s.label}
                          title={s.label}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-full overflow-hidden hover:scale-105 shadow-xs transition-transform shrink-0"
                        >
                          <SocialBrandIcon network={s.key} />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* All Institutional Pages in ONE Single Line */}
                  <div className="px-4 sm:px-6 py-2.5 flex flex-nowrap items-center justify-start md:justify-center gap-x-2.5 overflow-x-auto no-scrollbar whitespace-nowrap text-[11.5px] font-semibold">
                    {institutionalLinks.map((item, idx) => (
                      <div key={item.key} className="inline-flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={item.action}
                          className="whitespace-nowrap cursor-pointer transition-colors text-stone-700 dark:text-stone-300 hover:text-[#D92027] dark:hover:text-rose-400"
                        >
                          {item.label}
                        </button>
                        {idx < institutionalLinks.length - 1 && (
                          <span className="text-stone-300 dark:text-stone-700 select-none" aria-hidden="true">
                            |
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })(), document.body)}

      {/* Unclipped Floating Hover Sub-Menu Panel (Outside overflow-x-auto Nav) */}
      {hoverMenu && (
        <div
          onMouseEnter={cancelCloseHover}
          onMouseLeave={scheduleCloseHover}
          style={{ left: hoverMenu.left, top: hoverMenu.top }}
          className={`fixed z-50 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-md shadow-2xl py-2 print:hidden ${
            hoverMenu.type === 'more'
              ? 'w-[min(360px,calc(100vw-1rem))]'
              : 'w-[min(320px,calc(100vw-1rem))]'
          }`}
        >
          {hoverMenu.type === 'category' && hoverMenu.category ? (
            <>
              <button
                type="button"
                onClick={() => {
                  const slug = hoverMenu.category!.slug;
                  setHoverMenu(null);
                  navigate('category', slug);
                }}
                className="w-full text-start px-3.5 py-2 text-[14px] font-bold text-[#D92027] dark:text-rose-400 border-b border-stone-100 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/70 cursor-pointer"
              >
                {t.allCategoryPrefix} · {hoverMenu.category.name}
              </button>
              <div className="grid grid-cols-2 gap-0.5 px-1.5 py-1.5">
                {(hoverMenu.category.subCategories || [])
                  .filter((s) => s.showInMenu !== false)
                  .map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        const slug = hoverMenu.category!.slug;
                        setHoverMenu(null);
                        navigate('category', `${slug}::${sub.id}`);
                      }}
                      className="w-full text-start px-2.5 py-1.5 rounded text-[13.5px] font-medium text-stone-700 dark:text-stone-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer truncate"
                    >
                      {sub.name}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <div className="px-3.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-stone-400 border-b border-stone-100 dark:border-stone-800">
                {t.more}
              </div>
              {/* Remaining Categories Beyond the 10 Main Menu Items (2-Column Grid, No Scrollbar) */}
              {moreCategories.length > 0 && (
                <div className="grid grid-cols-2 gap-0.5 px-1.5">
                  {moreCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setHoverMenu(null);
                        navigate('category', cat.slug);
                      }}
                      className="w-full text-start px-2.5 py-1.5 rounded text-[13.5px] font-semibold text-stone-800 dark:text-stone-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer truncate"
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
              {moreCategories.length > 0 && (
                <div className="mx-2 border-t border-stone-100 dark:border-stone-800" />
              )}
              <div className="grid grid-cols-2 gap-0.5 px-1.5">
                {(
                  [
                    ['breaking', t.breaking],
                    ['photo-gallery', t.photos],
                    ['video', t.videos],
                    ['epaper', t.epaper],
                    ['about', t.about],
                    ['contact', t.contact],
                  ] as const
                ).map(([r, label]) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setHoverMenu(null);
                      navigate(r);
                    }}
                    className="w-full text-start px-2.5 py-1.5 rounded text-[13px] font-medium text-stone-600 dark:text-stone-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer truncate"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export function BreakingTicker() {
  const { breakingNews, articles, navigate, t } = useNews();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  const activeAlerts = breakingNews.filter((b) => {
    if (!b.isActive) return false;
    const createdMs = Date.parse(b.startTime || b.createdAt);
    if (Number.isNaN(createdMs) || nowMs - createdMs > 12 * 3600_000) return false;
    if (b.expiresAt && Date.parse(b.expiresAt) < nowMs) return false;
    return true;
  });

  const totalChars = activeAlerts.reduce((sum, item) => sum + (item.title?.length || 0) + 12, 0);
  const estimatedDuration = Math.max(24, Math.round(totalChars * 0.16));
  const [durationSec, setDurationSec] = useState<number>(estimatedDuration);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || activeAlerts.length === 0) return;

    const updateSpeed = () => {
      const singlePassWidth = el.scrollWidth / 2;
      if (singlePassWidth > 0) {
        // Constant ~58 px/s normal newsroom ticker pace regardless of alert count
        setDurationSec(Math.max(20, Math.round(singlePassWidth / 58)));
      }
    };

    updateSpeed();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSpeed) : null;
    if (ro) ro.observe(el);
    return () => ro?.disconnect();
  }, [activeAlerts.length, totalChars]);

  if (activeAlerts.length === 0) return null;

  const openAlert = (item: (typeof activeAlerts)[number]) => {
    if (item.articleSlug) {
      navigate('article', item.articleSlug);
      return;
    }
    const found = item.articleId ? articles.find((a) => a.id === item.articleId) : undefined;
    if (found) navigate('article', found.slug);
    else navigate('breaking');
  };

  return (
    <div className="bg-[#f8f8f8] dark:bg-[#101318] border-b border-stone-200 dark:border-stone-800 print:hidden">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 h-11 flex items-center gap-3 overflow-hidden">
        <button
          type="button"
          onClick={() => navigate('breaking')}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#D92027] hover:bg-[#b81b21] text-white rounded-sm text-sm font-bold tracking-wider uppercase whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Radio className="w-4 h-4" />
          <span>{t.breaking}</span>
        </button>

        <div className="flex-1 overflow-hidden relative">
          <div
            ref={trackRef}
            style={{ animationDuration: `${durationSec}s` }}
            className="animate-marquee flex items-center gap-8 whitespace-nowrap"
          >
            {[...activeAlerts, ...activeAlerts].map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => openAlert(item)}
                className="text-[15.5px] sm:text-base font-semibold text-stone-900 dark:text-stone-100 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                {item.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

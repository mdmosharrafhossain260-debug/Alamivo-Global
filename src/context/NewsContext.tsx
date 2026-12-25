import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { ADMIN_EMAIL, OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import {
  DEFAULT_AD_SLOTS,
  DEFAULT_AFFILIATES,
  DEFAULT_ARTICLES,
  DEFAULT_BREAKING_NEWS,
  DEFAULT_CATEGORIES,
  DEFAULT_COMMENTS,
  DEFAULT_HOMEPAGE_SECTIONS,
  DEFAULT_MEDIA_LIBRARY,
  DEFAULT_PORTAL_SETTINGS,
  DEFAULT_REPORTERS,
  STAFF_ROLES,
  getRealArticleImage,
} from '../data/seedData';
import {
  CATEGORY_TRANSLATIONS,
  LANGUAGE_MAP,
  SECTION_TRANSLATIONS,
  TOP_LANGUAGES,
  UI_TRANSLATIONS,
  detectBrowserLocaleLanguage,
  formatLocalizedNumber,
  localizeDigits,
  type UiStrings,
} from '../data/translations';
import {
  SEED_AD_TRANSLATIONS,
  SEED_AFFILIATE_TRANSLATIONS,
  SEED_ARTICLE_TRANSLATIONS,
  SEED_BREAKING_TRANSLATIONS,
  SEED_COMMENT_TRANSLATIONS,
  SEED_IMAGE_CAPTIONS,
  SEED_PERSON_NAMES,
  SEED_PHOTO_CREDITS,
  SEED_SETTINGS_META,
  SEED_TAG_TRANSLATIONS,
} from '../data/seedTranslations';
import { lookupDictionaryExact } from '../data/languageDictionaries';
import { translateBatchInBrowserFallback } from '../utils/clientTranslator';
import {
  ALL_SITE_LANG_CODES,
  buildAutoSeoForArticle,
  buildLocalizedPath,
  doesArticleBelongToEdition,
  getEligibleLangCodesForArticle,
  isArticlePubliclyVisible,
  normalizeCategorySlug,
  resolveArticleCountryCode,
  resolveArticleEditionLang,
  stripLangPrefix,
} from '../utils/seo';
import {
  sanitizeAdSlotForFirestore,
  sanitizeAffiliateForFirestore,
  sanitizeArticleForFirestore,
  sanitizeBreakingForFirestore,
  sanitizeCategoryForFirestore,
  sanitizeSectionForFirestore,
  sanitizeSeoSubmissionForFirestore,
  sanitizeSettingsForFirestore,
  sanitizeTranslationBundleForFirestore,
  stripUndefined,
} from '../utils/firestoreSanitize';
import { getAuthHeaders } from '../utils/authHeaders';
import type {
  AdSlot,
  AdminTabId,
  AffiliateLink,
  AnalyticsSummary,
  Article,
  AuditLogItem,
  BreakingNewsItem,
  Category,
  CommentItem,
  HomepageSection,
  LanguageCode,
  LanguageMeta,
  MediaAsset,
  PortalSettings,
  Reporter,
  RouteName,
  SeoSubmission,
  StaffSessionUser,
  TrafficCampaign,
} from '../types';

interface WorkspaceOverrides {
  articles: Record<string, Article>;
  deletedArticleIds: string[];
  categories: Record<string, Category>;
  deletedCategoryIds: string[];
  breakingNews: Record<string, BreakingNewsItem>;
  deletedBreakingIds: string[];
  adSlots: Record<string, AdSlot>;
  homepageSections: Record<string, HomepageSection>;
  affiliateLinks: Record<string, AffiliateLink>;
  deletedAffiliateIds: string[];
  commentStatuses: Record<string, CommentItem['status']>;
  deletedCommentIds: string[];
  seoSubmissions: Record<string, SeoSubmission>;
  deletedSeoIds: string[];
  portalSettings: Partial<PortalSettings>;
  viewCounts: Record<string, number>;
  mediaLibrary: MediaAsset[];
  campaigns: TrafficCampaign[];
}

const EMPTY_OVERRIDES: WorkspaceOverrides = {
  articles: {},
  deletedArticleIds: [],
  categories: {},
  deletedCategoryIds: [],
  breakingNews: {},
  deletedBreakingIds: [],
  adSlots: {},
  homepageSections: {},
  affiliateLinks: {},
  deletedAffiliateIds: [],
  commentStatuses: {},
  deletedCommentIds: [],
  seoSubmissions: {},
  deletedSeoIds: [],
  portalSettings: {},
  viewCounts: {},
  mediaLibrary: [],
  campaigns: [],
};

interface NewsContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  prefetchLanguageBundle: (lang: LanguageCode) => void;
  langMeta: LanguageMeta;
  languages: LanguageMeta[];
  t: UiStrings;
  fmtNum: (val: number) => string;
  fmtDigits: (val: string | number) => string;
  isTranslating: boolean;
  route: RouteName;
  routeParam: string;
  navigate: (route: RouteName, param?: string) => void;
  articles: Article[];
  allArticles: Article[];
  categories: Category[];
  breakingNews: BreakingNewsItem[];
  adSlots: AdSlot[];
  homepageSections: HomepageSection[];
  reporters: Reporter[];
  affiliateLinks: AffiliateLink[];
  comments: CommentItem[];
  seoSubmissions: SeoSubmission[];
  auditLogs: AuditLogItem[];
  mediaLibrary: MediaAsset[];
  campaigns: TrafficCampaign[];
  analytics: AnalyticsSummary;
  settings: PortalSettings;
  workspaceLoaded: boolean;
  user: FirebaseUser | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  staffUser: StaffSessionUser | null;
  staffToken: string | null;
  staffAccounts: Reporter[];
  staffLoading: boolean;
  bookmarks: string[];
  isSubscribed: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  staffLogin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  staffLogout: () => void;
  hasStaffTabAccess: (tab: AdminTabId) => boolean;
  executeStaffAction: (action: string, payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  toggleBookmark: (articleId: string) => Promise<void>;
  subscribeNewsletter: (email: string) => void;
  trackArticleView: (articleId: string) => void;
  trackAdClick: (slotId: string) => Promise<void>;
  trackAdImpression: (slotId: string) => void;
  trackAffiliateClick: (affiliateId: string) => Promise<void>;
  saveArticle: (
    article: Article,
    precomputedTranslations?: Record<string, Record<string, unknown>>
  ) => Promise<{ ok: boolean; reason?: 'duplicate' | 'error'; error?: string }>;
  persistArticleTranslationBundle: (
    articleId: string,
    langs: Record<string, Record<string, unknown>>
  ) => Promise<void>;
  deleteArticle: (id: string) => Promise<void>;
  saveBreakingNews: (item: BreakingNewsItem) => Promise<void>;
  deleteBreakingNews: (id: string) => Promise<void>;
  saveCategory: (cat: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  saveAdSlot: (slot: AdSlot) => Promise<void>;
  toggleAllAds: (enabled: boolean) => Promise<void>;
  saveHomepageSection: (section: HomepageSection) => Promise<void>;
  saveReporter: (rep: Reporter, password?: string) => Promise<void>;
  deleteReporter: (id: string) => Promise<void>;
  saveAffiliate: (aff: AffiliateLink) => Promise<void>;
  deleteAffiliate: (id: string) => Promise<void>;
  submitComment: (article: Article, content: string, authorName?: string) => Promise<boolean>;
  moderateComment: (id: string, status: CommentItem['status']) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  saveSettings: (next: Partial<PortalSettings>) => Promise<void>;
  addMediaAsset: (asset: MediaAsset) => Promise<void>;
  saveCampaign: (campaign: TrafficCampaign) => Promise<void>;
  deleteCampaign: (id: string) => Promise<void>;
  addSeoSubmission: (sub: SeoSubmission) => Promise<void>;
  deleteSeoSubmission: (id: string) => Promise<void>;
  logAudit: (action: string, target: string, details?: string) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
}

const NewsContext = createContext<NewsContextValue | null>(null);

function parseLocation(): {
  route: RouteName;
  param: string;
  urlLang: LanguageCode | null;
  shortCode: string | null;
} {
  if (typeof window === 'undefined') {
    return { route: 'home', param: '', urlLang: null, shortCode: null };
  }
  const rawPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const search = new URLSearchParams(window.location.search);

  // Cute rotating short link SSR payload (/s/:code)
  if (rawPath.startsWith('/s/')) {
    const code = decodeURIComponent(rawPath.slice(3).split('/')[0] || '');
    try {
      const metaEl = document.getElementById('alamivo-shortlink-meta');
      if (metaEl?.textContent) {
        const parsed = JSON.parse(metaEl.textContent) as { articleId?: string; lang?: string };
        if (parsed.articleId) {
          const l = (parsed.lang || '').toLowerCase() as LanguageCode;
          return {
            route: 'article',
            param: parsed.articleId,
            urlLang: l && LANGUAGE_MAP[l] ? l : null,
            shortCode: code,
          };
        }
      }
    } catch {
      // fall through
    }
    return { route: 'article', param: code, urlLang: null, shortCode: code };
  }

  let effectiveRawPath = rawPath;
  if (
    rawPath === '/en' ||
    rawPath.startsWith('/en/')
  ) {
    effectiveRawPath = rawPath.slice(3) || '/';
  }

  const { urlLang: strippedLang, cleanPath: path } = stripLangPrefix(effectiveRawPath);
  const resolvedUrlLang =
    strippedLang && LANGUAGE_MAP[strippedLang as LanguageCode]
      ? (strippedLang as LanguageCode)
      : null;

  if (path === '/') return { route: 'home', param: '', urlLang: resolvedUrlLang, shortCode: null };
  if (path === '/epaper') return { route: 'epaper', param: '', urlLang: resolvedUrlLang, shortCode: null };
  if (path === '/latest') return { route: 'latest', param: '', urlLang: resolvedUrlLang, shortCode: null };
  if (path === '/breaking') return { route: 'breaking', param: '', urlLang: resolvedUrlLang, shortCode: null };
  if (path === '/photos') return { route: 'photo-gallery', param: '', urlLang: resolvedUrlLang, shortCode: null };
  if (path === '/videos') return { route: 'video', param: '', urlLang: resolvedUrlLang, shortCode: null };
  if (path === '/admin') return { route: 'admin', param: '', urlLang: resolvedUrlLang, shortCode: null };
  if (path === '/search') return { route: 'search', param: search.get('q') || '', urlLang: resolvedUrlLang, shortCode: null };
  if (path.startsWith('/article/')) {
    return {
      route: 'article',
      param: decodeURIComponent(path.slice('/article/'.length)),
      urlLang: resolvedUrlLang,
      shortCode: null,
    };
  }
  if (path.startsWith('/a/')) {
    const segs = path.slice('/a/'.length).split('/').filter(Boolean);
    const artId = decodeURIComponent(segs[0] || '');
    const saltLang = segs[1]?.includes('-') ? (segs[1].split('-')[0].toLowerCase() as LanguageCode) : null;
    return {
      route: 'article',
      param: artId,
      urlLang: saltLang && LANGUAGE_MAP[saltLang] ? saltLang : resolvedUrlLang,
      shortCode: null,
    };
  }
  if (path.startsWith('/category/')) {
    const rawSlug = decodeURIComponent(path.slice('/category/'.length)).split('/')[0] || '';
    const slug = normalizeCategorySlug(rawSlug);
    const sub = search.get('sub');
    return {
      route: 'category',
      param: sub ? `${slug}::${sub}` : slug,
      urlLang: resolvedUrlLang,
      shortCode: null,
    };
  }
  const staticRoutes: RouteName[] = [
    'about',
    'contact',
    'editorial-policy',
    'corrections-policy',
    'privacy-policy',
    'terms',
    'ad-policy',
  ];
  const candidate = path.slice(1) as RouteName;
  if (staticRoutes.includes(candidate)) {
    return { route: candidate, param: '', urlLang: resolvedUrlLang, shortCode: null };
  }
  return { route: 'not-found', param: path, urlLang: resolvedUrlLang, shortCode: null };
}

export function NewsProvider({ children }: { children: React.ReactNode }) {
  const initialLoc = useMemo(() => parseLocation(), []);
  const [route, setRoute] = useState<RouteName>(initialLoc.route);
  const [routeParam, setRouteParam] = useState<string>(initialLoc.param);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('alamivo_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  const [detectedCountry, setDetectedCountry] = useState<string>('');
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      if (initialLoc.urlLang && LANGUAGE_MAP[initialLoc.urlLang]) return initialLoc.urlLang;
      const params = new URLSearchParams(window.location.search);
      const urlLang = (params.get('lang') || '').toLowerCase() as LanguageCode;
      if (urlLang && LANGUAGE_MAP[urlLang]) return urlLang;
      return detectBrowserLocaleLanguage();
    } catch {
      return 'en';
    }
  });
  const CLIENT_SCRIPT_REGEX: Record<string, RegExp> = {
    bn: /[\u0980-\u09FF]/,
    zh: /[\u4E00-\u9FFF]/,
    hi: /[\u0900-\u097F]/,
    ar: /[\u0600-\u06FF]/,
    ru: /[\u0400-\u04FF]/,
    ja: /[\u3040-\u30FF\u4E00-\u9FFF]/,
    ur: /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/,
    ko: /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/,
    fa: /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/,
    th: /[\u0E00-\u0E7F]/,
    uk: /[\u0400-\u04FF]/,
    el: /[\u0370-\u03FF\u1F00-\u1FFF]/,
    he: /[\u0590-\u05FF]/,
  };
  const CLIENT_SCRIPT_GLOBAL: Record<string, RegExp> = {
    bn: /[\u0980-\u09FF]/g,
    zh: /[\u4E00-\u9FFF]/g,
    hi: /[\u0900-\u097F]/g,
    ar: /[\u0600-\u06FF]/g,
    ru: /[\u0400-\u04FF]/g,
    ja: /[\u3040-\u30FF\u4E00-\u9FFF]/g,
    ur: /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g,
    ko: /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/g,
    fa: /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/g,
    th: /[\u0E00-\u0E7F]/g,
    uk: /[\u0400-\u04FF]/g,
    el: /[\u0370-\u03FF\u1F00-\u1FFF]/g,
    he: /[\u0590-\u05FF]/g,
  };

  const ENGLISH_ONLY_STOPWORDS_GLOBAL =
    /\b(?:the|and|with|from|that|this|was|were|are|have|has|been|will|after|amid|against|between|their|they|would|could|should|into|over|under|through|before|about|while|where|when|which|says|said|because|during|without|within|however|according|officials|announced|reported|government|countries|market|million|billion)\b/gi;

  const isCleanDynamicTranslation = (lang: string, val: unknown, sourceText?: string): val is string => {
    if (typeof val !== 'string' || !val.trim()) return false;
    const plain = val.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!plain) return false;
    const plainSrc = sourceText ? sourceText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';

    // Reject untranslated identical copies for genuine English prose/headlines (allowing short proper names/brands)
    if (plainSrc) {
      const looksLikeEnglishProse =
        plainSrc.length >= 24 ||
        (plainSrc.split(/\s+/).length >= 3 &&
          /\b(?:the|and|for|with|from|into|that|this|was|were|are|have|has|been|will|after|amid|over|under|against|between|says|said|faces|approves|warns|launches|opens|cuts|rises|falls|wins|loses|kills|hits|urges|seeks|plans|reports|backs|blocks|signs|calls)\b/i.test(
            plainSrc
          ));
      if (
        looksLikeEnglishProse &&
        /[a-zA-Z]{4,}/.test(plainSrc) &&
        !/^(?:ALAMIVO(?:\s+News)?|Reuters|AP|AFP|BBC|CNN|AI|GDP|USA|COVID-19)$/i.test(plainSrc) &&
        plain.toLowerCase() === plainSrc.toLowerCase()
      ) {
        return false;
      }
    }
    // Reject fused cross-script word corruption like "উদ্বandোধনী"
    if (
      /[\u0600-\u06FF\u0900-\u0DFF][a-z]{2,}[\u0600-\u06FF\u0900-\u0DFF]/.test(
        plain
      )
    ) {
      return false;
    }
    // Reject untranslated lowercase English words fused directly to Indic/Arabic/Urdu words (e.g. "Mentorsরা")
    if (
      ['bn', 'hi', 'ar', 'ur', 'fa'].includes(lang) &&
      /[a-z]{3,}[\u0600-\u06FF\u0900-\u0DFF]/.test(plain)
    ) {
      return false;
    }
    // Reject leaked untranslated English prose clauses in non-Latin targets
    if (['bn', 'zh', 'hi', 'ar', 'ru', 'ja', 'ur', 'ko', 'fa', 'th', 'uk', 'el', 'he'].includes(lang)) {
      if (/(?:\b[a-z]{2,}\b\s+){3,}\b[a-z]{2,}\b/.test(plain)) {
        return false;
      }
      if (
        /\b(?:the|and|for|with|from|that|this|were|was|are|have|has|been|will|after|amid|into|over|under|against|between|says|said)\b\s+[a-zA-Z]{2,}\s+\b(?:the|and|of|to|in|for|with|from|on|at|by|is|are|was|were|that|this|a|an)\b/i.test(
          plain
        )
      ) {
        return false;
      }
      const hasAsciiWords = !plainSrc || /[a-zA-Z]{3,}/.test(plainSrc);
      const isExemptBrand =
        Boolean(plainSrc) &&
        /^(?:ALAMIVO(?:\s+News)?|Reuters|AP|AFP|BBC|CNN|AI|GDP|USA|UK|UN|EU|WHO|NATO|WTO|IMF|COVID-19)$/i.test(plainSrc);
      if (hasAsciiWords && !isExemptBrand) {
        const scriptRe = CLIENT_SCRIPT_REGEX[lang];
        if (scriptRe && !scriptRe.test(plain)) return false;
        if (!/[^\x00-\x7F]/.test(plain)) return false;
      }
      const scriptGlobal = CLIENT_SCRIPT_GLOBAL[lang];
      const isCjk = lang === 'zh' || lang === 'ja' || lang === 'ko';
      const minLen = isCjk ? 20 : 35;
      const minRatio = isCjk ? 0.15 : 0.35;
      if (scriptGlobal && plain.length >= minLen) {
        const targetChars = (plain.match(scriptGlobal) || []).length;
        const latinChars = (plain.match(/[a-zA-Z]/g) || []).length;
        if (targetChars === 0 || (latinChars > 40 && targetChars < latinChars * minRatio)) {
          return false;
        }
      }
    }
    // Reject leaked English sentences inside Latin targets
    if (
      ['es', 'fr', 'pt', 'de', 'it', 'tr', 'id', 'vi', 'pl', 'ms', 'nl', 'ro', 'sv', 'cs', 'hu', 'da', 'fi', 'no'].includes(
        lang
      )
    ) {
      const enStopHits = new Set(
        (plain.match(ENGLISH_ONLY_STOPWORDS_GLOBAL) || []).map((w) => w.toLowerCase())
      );
      if (enStopHits.size >= 4) {
        return false;
      }
    }
    return true;
  };

  const [dynamicTranslations, setDynamicTranslations] = useState<Record<string, Record<string, string>>>(() => {
    try {
      localStorage.removeItem('alamivo_dyn_tr_v2');
      localStorage.removeItem('alamivo_dyn_tr_v3');
      localStorage.removeItem('alamivo_dyn_tr_v4');
      localStorage.removeItem('alamivo_dyn_tr_v5');
      localStorage.removeItem('alamivo_dyn_tr_v6');
      localStorage.removeItem('alamivo_dyn_tr_v7');
      const raw = localStorage.getItem('alamivo_dyn_tr_v8');
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, Record<string, string>>;
        if (parsed && typeof parsed === 'object') {
          const clean: Record<string, Record<string, string>> = {};
          for (const [langKey, map] of Object.entries(parsed)) {
            if (!map || typeof map !== 'object') continue;
            const cleanMap: Record<string, string> = {};
            for (const [k, v] of Object.entries(map)) {
              if (isCleanDynamicTranslation(langKey, v)) cleanMap[k] = v;
            }
            clean[langKey] = cleanMap;
          }
          return clean;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateTick, setTranslateTick] = useState(0);

  useEffect(() => {
    try {
      const serialized = JSON.stringify(dynamicTranslations);
      if (serialized.length < 3_500_000) {
        localStorage.setItem('alamivo_dyn_tr_v8', serialized);
      }
    } catch {
      // ignore quota errors
    }
  }, [dynamicTranslations]);

  const langMeta = LANGUAGE_MAP[language] || LANGUAGE_MAP.en;
  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en;
  const fmtNum = useCallback((val: number) => formatLocalizedNumber(val, language), [language]);
  const fmtDigits = useCallback((val: string | number) => localizeDigits(val, language), [language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('alamivo_dark_mode', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = langMeta.code;
    document.documentElement.dir = langMeta.dir;
    try {
      localStorage.setItem('alamivo_lang', language);
    } catch {
      // ignore
    }
  }, [language, langMeta]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const curPath = window.location.pathname;
    if (
      curPath === '/en' ||
      curPath.startsWith('/en/')
    ) {
      const rest = curPath.slice(3) || '/';
      const finalUrl = `${rest.startsWith('/') ? rest : `/${rest}`}${window.location.search}`;
      window.history.replaceState(null, '', finalUrl);
    }
  }, []);

  // Resolve cute /s/:code shortlink client-side if opened without embedded SSR meta
  useEffect(() => {
    if (!initialLoc.shortCode || initialLoc.param !== initialLoc.shortCode) return;
    let active = true;
    fetch(`/api/share-links/${encodeURIComponent(initialLoc.shortCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d?.articleId) return;
        setRoute('article');
        setRouteParam(String(d.articleId));
        if (d.lang && LANGUAGE_MAP[d.lang as LanguageCode]) {
          setLanguageState(d.lang as LanguageCode);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialLoc.shortCode, initialLoc.param]);

  // Detect visitor location via server geo/timezone/browser locale and route root URL to that country's language subpage
  useEffect(() => {
    let active = true;
    const visitorTz = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      } catch {
        return '';
      }
    })();
    const shouldAutoRedirect = (() => {
      try {
        if (initialLoc.urlLang || initialLoc.shortCode) return false;
        const curPath = window.location.pathname;
        if (curPath.startsWith('/admin') || curPath.startsWith('/s/') || curPath.startsWith('/a/')) {
          return false;
        }
        const params = new URLSearchParams(window.location.search);
        const urlLang = (params.get('lang') || '').toLowerCase() as LanguageCode;
        if (urlLang && LANGUAGE_MAP[urlLang]) return false;
        return true;
      } catch {
        return false;
      }
    })();

    const applyDetectedLang = (langCode: LanguageCode) => {
      if (!LANGUAGE_MAP[langCode] || !shouldAutoRedirect) return;
      setLanguageState(langCode);
      try {
        localStorage.setItem('alamivo_lang', langCode);
        const curPath = window.location.pathname;
        const targetPath = buildLocalizedPath(curPath, langCode);
        if (targetPath !== curPath) {
          const qs = window.location.search || '';
          window.history.replaceState(null, '', `${targetPath}${qs}`);
        }
      } catch {
        // ignore history/storage errors
      }
    };

    // Immediate browser-locale redirect before network completes for non-English visitors on root
    if (shouldAutoRedirect) {
      const immediateLang = detectBrowserLocaleLanguage();
      if (immediateLang && immediateLang !== 'en') {
        applyDetectedLang(immediateLang);
      }
    }

    fetch(`/api/geo-language?tz=${encodeURIComponent(visitorTz)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.country === 'string' && data.country.trim()) {
          setDetectedCountry(data.country.trim().toUpperCase());
        }
        if (!shouldAutoRedirect || !data.language) return;
        const detected = data.language as LanguageCode;
        if (!LANGUAGE_MAP[detected]) return;
        if (data.detectedByCountry || detected !== 'en') {
          applyDetectedLang(detected);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialLoc.urlLang, initialLoc.shortCode]);

  const toggleDarkMode = useCallback(() => setDarkMode((prev) => !prev), []);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  const setLanguage = useCallback(
    (next: LanguageCode) => {
      setLanguageState(next);
      try {
        localStorage.setItem('alamivo_lang_manual', 'true');
        localStorage.setItem('alamivo_lang', next);
        const curPath = window.location.pathname;
        if (!curPath.startsWith('/admin') && !curPath.startsWith('/s/') && !curPath.startsWith('/a/')) {
          const nextClean = buildLocalizedPath(curPath, next);
          const params = new URLSearchParams(window.location.search);
          params.delete('lang');
          const qs = params.toString();
          const finalUrl = qs ? `${nextClean}?${qs}` : nextClean;
          if (window.location.pathname + window.location.search !== finalUrl) {
            window.history.replaceState(null, '', finalUrl);
          }
        }
      } catch {
        // ignore
      }
      const meta = LANGUAGE_MAP[next] || LANGUAGE_MAP.en;
      showToast(`${meta.brandName} — ${meta.nativeName}`);
    },
    [showToast]
  );

  // Auth & Staff Sessions
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const [staffUser, setStaffUser] = useState<StaffSessionUser | null>(() => {
    try {
      const raw = localStorage.getItem('alamivo_staff_user');
      return raw ? (JSON.parse(raw) as StaffSessionUser) : null;
    } catch {
      return null;
    }
  });
  const [staffToken, setStaffToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('alamivo_staff_token');
    } catch {
      return null;
    }
  });
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffAccounts, setStaffAccounts] = useState<Reporter[]>([]);

  useEffect(() => {
    void getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          setAuthError(null);
        }
      })
      .catch((err: unknown) => {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
          setAuthError(
            `Google Sign-In requires adding "${host}" to Firebase Console -> Authentication -> Settings -> Authorized domains.`
          );
        }
      });
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      if (fbUser) setAuthError(null);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Cloud Firestore collections
  const [cloudArticles, setCloudArticles] = useState<Article[]>([]);
  const [cloudBreaking, setCloudBreaking] = useState<BreakingNewsItem[]>([]);
  const [cloudCategories, setCloudCategories] = useState<Category[]>([]);
  const [cloudAdSlots, setCloudAdSlots] = useState<AdSlot[]>([]);
  const [cloudSections, setCloudSections] = useState<HomepageSection[]>([]);
  const [cloudReporters, setCloudReporters] = useState<Reporter[]>([]);
  const [cloudAffiliates, setCloudAffiliates] = useState<AffiliateLink[]>([]);
  const [cloudComments, setCloudComments] = useState<CommentItem[]>([]);
  const [cloudSeo, setCloudSeo] = useState<SeoSubmission[]>([]);
  const [cloudAudit, setCloudAudit] = useState<AuditLogItem[]>([]);
  const [cloudSettings, setCloudSettings] = useState<Partial<PortalSettings> | null>(null);
  const [cloudTranslations, setCloudTranslations] = useState<
    Record<string, Record<string, Record<string, unknown>>>
  >({});

  // Server Workspace JSON overrides (shared across all visitors + staff)
  const [workspace, setWorkspace] = useState<WorkspaceOverrides>(EMPTY_OVERRIDES);
  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;
  const rawAllArticlesRef = useRef<Article[]>([]);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const [serverAuditLogs, setServerAuditLogs] = useState<AuditLogItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary>({
    totalViews: 0,
    totalVisitors: 0,
    adImpressions: 0,
    adClicks: 0,
    devices: { mobile: 0, desktop: 0, tablet: 0 },
    deviceCounts: { mobile: 0, desktop: 0, tablet: 0 },
    countries: [],
    referrers: [],
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('alamivo_bookmarks');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [isSubscribed, setIsSubscribed] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('alamivo_subscribed_email'));
    } catch {
      return false;
    }
  });

  const refreshWorkspace = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();
      const r = await fetch('/api/workspace', { headers, cache: 'no-store' });
      if (r.ok) {
        const data = await r.json();
        if (data?.workspace) {
          setWorkspace({ ...EMPTY_OVERRIDES, ...data.workspace });
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setWorkspaceLoaded(true);
    }
  }, []);

  // Load workspace & analytics from Express server
  useEffect(() => {
    let active = true;
    getAuthHeaders()
      .then((headers) => fetch('/api/workspace', { headers, cache: 'no-store' }))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.workspace) {
          setWorkspace({ ...EMPTY_OVERRIDES, ...data.workspace });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setWorkspaceLoaded(true);
      });

    fetch('/api/analytics')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.analytics) {
          setAnalytics(data.analytics as AnalyticsSummary);
        }
      })
      .catch(() => {});

    try {
      if (!sessionStorage.getItem('alamivo_visit_counted')) {
        sessionStorage.setItem('alamivo_visit_counted', '1');
        const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
        const clientDevice: 'mobile' | 'desktop' | 'tablet' =
          /ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)
            ? 'tablet'
            : /mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua) ||
              (typeof window !== 'undefined' && window.innerWidth < 640)
            ? 'mobile'
            : 'desktop';
        const tz =
          typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || '' : '';
        const tzCountryMap: Record<string, { code: string; name: string }> = {
          'Asia/Dhaka': { code: 'BD', name: 'Bangladesh' },
          'Asia/Kolkata': { code: 'IN', name: 'India' },
          'Asia/Calcutta': { code: 'IN', name: 'India' },
          'Asia/Shanghai': { code: 'CN', name: 'China' },
          'Asia/Riyadh': { code: 'SA', name: 'Saudi Arabia' },
          'Asia/Dubai': { code: 'AE', name: 'United Arab Emirates' },
          'Asia/Karachi': { code: 'PK', name: 'Pakistan' },
          'Asia/Jakarta': { code: 'ID', name: 'Indonesia' },
          'Asia/Tokyo': { code: 'JP', name: 'Japan' },
          'Asia/Seoul': { code: 'KR', name: 'South Korea' },
          'Asia/Singapore': { code: 'SG', name: 'Singapore' },
          'Europe/London': { code: 'GB', name: 'United Kingdom' },
          'Europe/Berlin': { code: 'DE', name: 'Germany' },
          'Europe/Paris': { code: 'FR', name: 'France' },
          'Europe/Rome': { code: 'IT', name: 'Italy' },
          'Europe/Vatican': { code: 'IT', name: 'Italy' },
          'Europe/San_Marino': { code: 'IT', name: 'Italy' },
          'Europe/Madrid': { code: 'ES', name: 'Spain' },
          'Europe/Istanbul': { code: 'TR', name: 'Turkey' },
          'Europe/Moscow': { code: 'RU', name: 'Russia' },
          'America/Sao_Paulo': { code: 'BR', name: 'Brazil' },
          'America/Toronto': { code: 'CA', name: 'Canada' },
          'America/New_York': { code: 'US', name: 'United States' },
          'America/Chicago': { code: 'US', name: 'United States' },
          'America/Los_Angeles': { code: 'US', name: 'United States' },
          'Australia/Sydney': { code: 'AU', name: 'Australia' },
        };
        const langRegion =
          typeof navigator !== 'undefined' && navigator.language.includes('-')
            ? navigator.language.split('-')[1]?.toUpperCase()
            : undefined;
        const tzMatch = tzCountryMap[tz];
        const params =
          typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

        fetch('/api/analytics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'visit',
            device: clientDevice,
            countryCode: tzMatch?.code || langRegion,
            countryName: tzMatch?.name,
            referrer: typeof document !== 'undefined' ? document.referrer : '',
            utmSource: params?.get('utm_source') || '',
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (active && d?.analytics) {
              setAnalytics(d.analytics as AnalyticsSummary);
            }
          })
          .catch(() => {});
      }
    } catch {
      // ignore storage errors
    }

    return () => {
      active = false;
    };
  }, []);

  const [alertClockMs, setAlertClockMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAlertClockMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Load staff accounts & audit logs when staffToken or Firebase admin is active
  useEffect(() => {
    let active = true;
    const loadAdminData = async () => {
      const headers: Record<string, string> = {};
      if (staffToken) {
        headers.Authorization = `Bearer ${staffToken}`;
      } else if (user && isAdmin) {
        const idTok = await user.getIdToken();
        headers.Authorization = `Bearer ${idTok}`;
      } else {
        return;
      }
      try {
        const [accRes, audRes] = await Promise.all([
          fetch('/api/staff/accounts', { headers }),
          fetch('/api/staff/audit', { headers }),
        ]);
        if (active && accRes.ok) {
          const d = await accRes.json();
          if (Array.isArray(d.accounts)) setStaffAccounts(d.accounts);
        }
        if (active && audRes.ok) {
          const d = await audRes.json();
          if (Array.isArray(d.auditLogs)) setServerAuditLogs(d.auditLogs);
        }
      } catch {
        // ignore network issues
      }
    };
    void loadAdminData();
    return () => {
      active = false;
    };
  }, [staffToken, user, isAdmin]);

  // Re-fetch authenticated workspace when admin/staff session is established so drafts/pending articles load
  useEffect(() => {
    if (!authReady) return;
    if (isAdmin || Boolean(staffToken)) {
      void refreshWorkspace();
    }
  }, [authReady, isAdmin, staffToken, refreshWorkspace]);

  // Track Firestore initial snapshot readiness so we can sync workspace-only items safely
  const [cloudArticlesLoaded, setCloudArticlesLoaded] = useState(false);
  const syncedArtStampRef = useRef<Map<string, string>>(new Map());
  const syncedMetaStampRef = useRef<Map<string, string>>(new Map());

  // Firestore Sync:
  // - Admin: live listeners for instant CMS editing (without wasted article_translations bulk reads)
  // - Public visitors: lightweight one-time getDocs/getDoc cached 5 min in sessionStorage,
  //   querying newest published articles first so daily free-tier read quota is never exhausted.
  useEffect(() => {
    const isQuotaErr = (err: unknown): boolean => {
      const msg = err instanceof Error ? err.message : String(err || '');
      return /quota|resource-exhausted|429/i.test(msg);
    };

    if (isAdmin) {
      const unsubs: Array<() => void> = [];
      let quotaStopped = false;
      const onErr = (label: string) => (err: unknown) => {
        if (isQuotaErr(err)) {
          quotaStopped = true;
          console.warn(`${label}: Firestore quota limit reached — serving cached/server posts.`);
          return;
        }
        const msg = err instanceof Error ? err.message : String(err || '');
        console.warn(`${label}:`, msg);
      };

      unsubs.push(
        onSnapshot(
          query(collection(db, 'articles'), orderBy('publishedAt', 'desc'), limit(1000)),
          (snap) => {
            setCloudArticles(snap.docs.map((d) => ({ ...(d.data() as Article), id: d.id })));
            setCloudArticlesLoaded(true);
          },
          (err) => {
            onErr('Articles listener')(err);
            setCloudArticlesLoaded(true);
          }
        )
      );

      if (!quotaStopped) {
        unsubs.push(
          onSnapshot(
            query(collection(db, 'breaking_news'), limit(50)),
            (snap) => setCloudBreaking(snap.docs.map((d) => ({ ...(d.data() as BreakingNewsItem), id: d.id }))),
            onErr('Breaking listener')
          ),
          onSnapshot(
            query(collection(db, 'categories'), limit(50)),
            (snap) => setCloudCategories(snap.docs.map((d) => ({ ...(d.data() as Category), id: d.id }))),
            onErr('Categories listener')
          ),
          onSnapshot(
            query(collection(db, 'ad_slots'), limit(80)),
            (snap) => setCloudAdSlots(snap.docs.map((d) => ({ ...(d.data() as AdSlot), id: d.id }))),
            onErr('Ad slots listener')
          ),
          onSnapshot(
            query(collection(db, 'homepage_sections'), limit(40)),
            (snap) => setCloudSections(snap.docs.map((d) => ({ ...(d.data() as HomepageSection), id: d.id }))),
            onErr('Sections listener')
          ),
          onSnapshot(
            query(collection(db, 'reporters'), limit(50)),
            (snap) => setCloudReporters(snap.docs.map((d) => ({ ...(d.data() as Reporter), id: d.id }))),
            onErr('Reporters listener')
          ),
          onSnapshot(
            query(collection(db, 'affiliate_links'), limit(50)),
            (snap) => setCloudAffiliates(snap.docs.map((d) => ({ ...(d.data() as AffiliateLink), id: d.id }))),
            onErr('Affiliates listener')
          ),
          onSnapshot(
            query(collection(db, 'comments'), limit(100)),
            (snap) => setCloudComments(snap.docs.map((d) => ({ ...(d.data() as CommentItem), id: d.id }))),
            onErr('Comments listener')
          ),
          onSnapshot(
            doc(db, 'portal_settings', 'main'),
            (snap) => {
              if (snap.exists()) setCloudSettings(snap.data() as Partial<PortalSettings>);
            },
            onErr('Settings listener')
          )
        );
      }

      return () => {
        unsubs.forEach((fn) => fn());
      };
    }

    // Public reader path: one-time bounded fetch cached for 5 minutes in sessionStorage
    let cancelled = false;
    const PUB_CACHE_KEY = 'alamivo_fs_pub_cache_v1';
    const PUB_CACHE_TTL_MS = 5 * 60_000;

    type PubCachePayload = {
      ts: number;
      articles?: Article[];
      breaking?: BreakingNewsItem[];
      categories?: Category[];
      adSlots?: AdSlot[];
      sections?: HomepageSection[];
      reporters?: Reporter[];
      affiliates?: AffiliateLink[];
      comments?: CommentItem[];
      settings?: Partial<PortalSettings> | null;
    };

    const applyPayload = (p: PubCachePayload) => {
      if (Array.isArray(p.articles) && p.articles.length > 0) setCloudArticles(p.articles);
      if (Array.isArray(p.breaking) && p.breaking.length > 0) setCloudBreaking(p.breaking);
      if (Array.isArray(p.categories) && p.categories.length > 0) setCloudCategories(p.categories);
      if (Array.isArray(p.adSlots) && p.adSlots.length > 0) setCloudAdSlots(p.adSlots);
      if (Array.isArray(p.sections) && p.sections.length > 0) setCloudSections(p.sections);
      if (Array.isArray(p.reporters) && p.reporters.length > 0) setCloudReporters(p.reporters);
      if (Array.isArray(p.affiliates) && p.affiliates.length > 0) setCloudAffiliates(p.affiliates);
      if (Array.isArray(p.comments) && p.comments.length > 0) setCloudComments(p.comments);
      if (p.settings) setCloudSettings(p.settings);
    };

    try {
      const raw = sessionStorage.getItem(PUB_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as PubCachePayload;
        if (cached && typeof cached.ts === 'number' && Date.now() - cached.ts < PUB_CACHE_TTL_MS) {
          applyPayload(cached);
          setCloudArticlesLoaded(true);
          return;
        }
      }
    } catch {
      // ignore storage read issues
    }

    const fetchPublicOnce = async () => {
      const payload: PubCachePayload = { ts: Date.now() };
      let hitQuota = false;
      try {
        // Fetch newest published articles first so fresh posts always surface at the top
        let artSnap;
        try {
          artSnap = await getDocs(
            query(
              collection(db, 'articles'),
              where('status', '==', 'published'),
              orderBy('publishedAt', 'desc'),
              limit(60)
            )
          );
        } catch (idxErr) {
          if (isQuotaErr(idxErr)) {
            hitQuota = true;
          } else {
            artSnap = await getDocs(
              query(collection(db, 'articles'), where('status', '==', 'published'), limit(60))
            );
          }
        }
        if (artSnap) {
          payload.articles = artSnap.docs.map((d) => ({ ...(d.data() as Article), id: d.id }));
        }
      } catch (err) {
        if (isQuotaErr(err)) hitQuota = true;
      }

      if (!hitQuota && !cancelled) {
        const [brkRes, catRes, adRes, secRes, repRes, affRes, cmtRes, setRes] =
          await Promise.allSettled([
            getDocs(query(collection(db, 'breaking_news'), where('isActive', '==', true), limit(25))),
            getDocs(query(collection(db, 'categories'), where('isActive', '==', true), limit(35))),
            getDocs(query(collection(db, 'ad_slots'), where('isEnabled', '==', true), limit(60))),
            getDocs(query(collection(db, 'homepage_sections'), where('isEnabled', '==', true), limit(30))),
            getDocs(query(collection(db, 'reporters'), where('isActive', '==', true), limit(30))),
            getDocs(query(collection(db, 'affiliate_links'), where('isActive', '==', true), limit(30))),
            getDocs(query(collection(db, 'comments'), where('status', '==', 'approved'), limit(40))),
            getDoc(doc(db, 'portal_settings', 'main')),
          ]);
        if (brkRes.status === 'fulfilled') {
          payload.breaking = brkRes.value.docs.map((d) => ({ ...(d.data() as BreakingNewsItem), id: d.id }));
        }
        if (catRes.status === 'fulfilled') {
          payload.categories = catRes.value.docs.map((d) => ({ ...(d.data() as Category), id: d.id }));
        }
        if (adRes.status === 'fulfilled') {
          payload.adSlots = adRes.value.docs.map((d) => ({ ...(d.data() as AdSlot), id: d.id }));
        }
        if (secRes.status === 'fulfilled') {
          payload.sections = secRes.value.docs.map((d) => ({ ...(d.data() as HomepageSection), id: d.id }));
        }
        if (repRes.status === 'fulfilled') {
          payload.reporters = repRes.value.docs.map((d) => ({ ...(d.data() as Reporter), id: d.id }));
        }
        if (affRes.status === 'fulfilled') {
          payload.affiliates = affRes.value.docs.map((d) => ({ ...(d.data() as AffiliateLink), id: d.id }));
        }
        if (cmtRes.status === 'fulfilled') {
          payload.comments = cmtRes.value.docs.map((d) => ({ ...(d.data() as CommentItem), id: d.id }));
        }
        if (setRes.status === 'fulfilled' && setRes.value.exists()) {
          payload.settings = setRes.value.data() as Partial<PortalSettings>;
        }
      }

      if (!cancelled) {
        applyPayload(payload);
        setCloudArticlesLoaded(true);
        try {
          // Even on quota hit, cache empty timestamp briefly so reloads don't hammer Firestore
          sessionStorage.setItem(PUB_CACHE_KEY, JSON.stringify(payload));
        } catch {
          // ignore storage quota errors
        }
      }
    };

    void fetchPublicOnce();

    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  // Admin-only listeners gated on authReady & isAdmin
  useEffect(() => {
    if (!authReady || !isAdmin) return;
    const unsubSeo = onSnapshot(
      query(collection(db, 'seo_submissions'), limit(100)),
      (snap) => setCloudSeo(snap.docs.map((d) => ({ ...(d.data() as SeoSubmission), id: d.id }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'seo_submissions')
    );
    const unsubAudit = onSnapshot(
      query(collection(db, 'audit_logs'), limit(100)),
      (snap) => setCloudAudit(snap.docs.map((d) => ({ ...(d.data() as AuditLogItem), id: d.id }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'audit_logs')
    );
    return () => {
      unsubSeo();
      unsubAudit();
    };
  }, [authReady, isAdmin]);

  // Sync user bookmarks from Firestore when signed in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    let active = true;
    getDoc(doc(db, 'user_profiles', user.uid))
      .then((snap) => {
        if (active && snap.exists()) {
          const data = snap.data() as { bookmarks?: string[] };
          if (Array.isArray(data.bookmarks)) {
            setBookmarks(data.bookmarks);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Browser popstate sync
  useEffect(() => {
    const onPop = () => {
      const next = parseLocation();
      setRoute(next.route);
      setRouteParam(next.param);
      if (next.urlLang && LANGUAGE_MAP[next.urlLang]) {
        setLanguageState(next.urlLang);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextRoute: RouteName, param = '') => {
    setRoute(nextRoute);
    setRouteParam(param);
    if (nextRoute !== 'admin') {
      void refreshWorkspace();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      let path = '/';
      if (nextRoute === 'epaper') path = '/epaper';
      else if (nextRoute === 'latest') path = '/latest';
      else if (nextRoute === 'photo-gallery') path = '/photos';
      else if (nextRoute === 'video') path = '/videos';
      else if (nextRoute === 'breaking') path = '/breaking';
      else if (nextRoute === 'admin') path = '/admin';
      else if (nextRoute === 'category') {
        const [slug, sub] = param.split('::');
        path = sub
          ? `/category/${encodeURIComponent(slug)}?sub=${encodeURIComponent(sub)}`
          : `/category/${encodeURIComponent(slug)}`;
      } else if (nextRoute === 'article') {
        path = `/article/${encodeURIComponent(param)}`;
      } else if (nextRoute === 'search') {
        path = param ? `/search?q=${encodeURIComponent(param)}` : '/search';
      } else if (nextRoute !== 'home') {
        path = `/${nextRoute}`;
      }
      const [rawBasePath, rawQs] = path.split('?');
      const localizedBase = nextRoute === 'admin' ? rawBasePath : buildLocalizedPath(rawBasePath, language);
      const finalPath = rawQs ? `${localizedBase}?${rawQs}` : localizedBase;
      if (window.location.pathname + window.location.search !== finalPath) {
        window.history.pushState(null, '', finalPath);
      }
    } catch {
      // ignore history errors
    }
  }, [refreshWorkspace, language]);

  // Merged Collections
  const rawReporters = useMemo<Reporter[]>(() => {
    const map = new Map<string, Reporter>();
    for (const r of DEFAULT_REPORTERS) map.set(r.id, r);
    for (const r of cloudReporters) map.set(r.id, r);
    for (const acc of staffAccounts) {
      const prev = map.get(acc.id);
      map.set(acc.id, {
        ...(prev || acc),
        username: acc.username,
        role: acc.role,
        hasPassword: acc.hasPassword,
        isActive: acc.isActive,
      });
    }
    return Array.from(map.values());
  }, [cloudReporters, staffAccounts]);

  const reporters = useMemo<Reporter[]>(() => {
    if (language === 'en' || route === 'admin') return rawReporters;
    const personDict = SEED_PERSON_NAMES[language] || {};
    const dyn = dynamicTranslations[language] || {};
    return rawReporters.map((r) => ({
      ...r,
      name: dyn[`rep:${r.id}:name`] || personDict[r.name] || r.name,
    }));
  }, [rawReporters, language, route, dynamicTranslations]);

  const rawAffiliateLinks = useMemo<AffiliateLink[]>(() => {
    const deleted = new Set(workspace.deletedAffiliateIds);
    const map = new Map<string, AffiliateLink>();
    for (const a of DEFAULT_AFFILIATES) if (!deleted.has(a.id)) map.set(a.id, a);
    for (const a of cloudAffiliates) if (!deleted.has(a.id)) map.set(a.id, a);
    for (const a of Object.values(workspace.affiliateLinks)) {
      if (a && a.id && !deleted.has(a.id)) map.set(a.id, a);
    }
    return Array.from(map.values());
  }, [cloudAffiliates, workspace.affiliateLinks, workspace.deletedAffiliateIds]);

  const affiliateLinks = useMemo<AffiliateLink[]>(() => {
    if (language === 'en' || route === 'admin') return rawAffiliateLinks;
    const affDict = SEED_AFFILIATE_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    return rawAffiliateLinks.map((a) => {
      const tr = affDict[a.id];
      return {
        ...a,
        title: localizeDigits(dyn[`aff:${a.id}:title`] || tr?.title || a.title, language),
        badgeText: dyn[`aff:${a.id}:badgeText`] || tr?.badgeText || a.badgeText,
        ctaText: dyn[`aff:${a.id}:ctaText`] || tr?.ctaText || a.ctaText,
        customShareBody: dyn[`aff:${a.id}:customShareBody`]
          ? localizeDigits(dyn[`aff:${a.id}:customShareBody`], language)
          : tr?.customShareBody
          ? localizeDigits(tr.customShareBody, language)
          : a.customShareBody
          ? localizeDigits(a.customShareBody, language)
          : a.customShareBody,
        priceText: a.priceText ? localizeDigits(a.priceText, language) : a.priceText,
      };
    });
  }, [rawAffiliateLinks, language, route, dynamicTranslations]);

  const rawAllArticles = useMemo<Article[]>(() => {
    const deleted = new Set(workspace.deletedArticleIds);
    const map = new Map<string, Article>();
    const pickNewer = (existing: Article | undefined, candidate: Article): Article => {
      if (!existing) return candidate;
      const tExisting = Date.parse(existing.updatedAt || existing.publishedAt || '0') || 0;
      const tCandidate = Date.parse(candidate.updatedAt || candidate.publishedAt || '0') || 0;
      return tCandidate >= tExisting ? candidate : existing;
    };
    for (const a of DEFAULT_ARTICLES) if (!deleted.has(a.id)) map.set(a.id, a);
    for (const a of cloudArticles) if (!deleted.has(a.id)) map.set(a.id, a);
    for (const a of Object.values(workspace.articles)) {
      if (a && a.id && !deleted.has(a.id)) {
        map.set(a.id, pickNewer(map.get(a.id), a));
      }
    }

    const activeAffs = affiliateLinks.filter((a) => a.isActive !== false);
    const list = Array.from(map.values()).sort((a, b) => {
      const tb = Date.parse(b.publishedAt || b.updatedAt || '0') || 0;
      const ta = Date.parse(a.publishedAt || a.updatedAt || '0') || 0;
      return tb - ta;
    });

    return list.map((art) => {
      const rawImg = art.featuredImage?.trim() || '';
      const isTextCover =
        !rawImg ||
        rawImg.startsWith('/api/news/unique-cover/') ||
        rawImg.includes('sticky_partner_1.svg');
      const image = isTextCover
        ? getRealArticleImage(art.id, art.categoryId || art.categoryName)
        : rawImg;
      let matchedAff = art.affiliateId
        ? activeAffs.find((af) => af.id === art.affiliateId)
        : undefined;
      if (!matchedAff) {
        matchedAff =
          activeAffs.find((af) =>
            af.targetCategories?.some(
              (tc) =>
                tc.toLowerCase() === art.categoryId.toLowerCase() ||
                tc.toLowerCase() === art.categoryName.toLowerCase()
            )
          ) || activeAffs.find((af) => af.targetCategories?.some((tc) => tc.toLowerCase() === 'all'));
      }
      const resolvedCC = resolveArticleCountryCode(art);
      const resolvedEdition = resolveArticleEditionLang({
        ...art,
        sourceCountryCode: art.sourceCountryCode || resolvedCC,
      });
      return {
        ...art,
        ...(resolvedCC && !art.sourceCountryCode ? { sourceCountryCode: resolvedCC } : {}),
        newsScope: 'regional' as const,
        editionLang: resolvedEdition,
        featuredImage: image,
        affiliateProduct: matchedAff,
        viewCount: workspace.viewCounts[art.id] || 0,
      };
    });
  }, [cloudArticles, workspace.articles, workspace.deletedArticleIds, workspace.viewCounts, affiliateLinks]);
  rawAllArticlesRef.current = rawAllArticles;

  const seedTitleById = useMemo(
    () => new Map(DEFAULT_ARTICLES.map((d) => [d.id, d.title])),
    []
  );

  const allArticles = useMemo<Article[]>(() => {
    if (language === 'en' || route === 'admin') return rawAllArticles;
    const artDict = SEED_ARTICLE_TRANSLATIONS[language] || {};
    const catDict = CATEGORY_TRANSLATIONS[language] || {};
    const personDict = SEED_PERSON_NAMES[language] || {};
    const creditDict = SEED_PHOTO_CREDITS[language] || {};
    const captionDict = SEED_IMAGE_CAPTIONS[language] || {};
    const tagDict = SEED_TAG_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    return rawAllArticles.map((art) => {
      const matchesSeed = seedTitleById.get(art.id) === art.title;
      const seedTr = matchesSeed ? artDict[art.id] : undefined;
      const cloudTr = cloudTranslations[art.id]?.[language] as Record<string, unknown> | undefined;
      const pickCloud = (field: string, src?: string): string => {
        const val = cloudTr?.[field];
        return typeof val === 'string' && val.trim() && isCleanDynamicTranslation(language, val, src)
          ? val.trim()
          : '';
      };
      const cloudTags =
        cloudTr?.tagsMap && typeof cloudTr.tagsMap === 'object'
          ? (cloudTr.tagsMap as Record<string, string>)
          : {};

      const localizedCatName =
        dyn[`cat:${art.categoryId}:name`] || catDict[art.categoryId]?.name || art.categoryName;
      const pickDyn = (key: string, src?: string): string => {
        const val = dyn[key];
        return typeof val === 'string' && val.trim() && isCleanDynamicTranslation(language, val, src)
          ? val.trim()
          : '';
      };
      const rawTitle = pickDyn(`art:${art.id}:title`, art.title) || pickCloud('title', art.title) || seedTr?.title || art.title;
      const rawExcerpt = pickDyn(`art:${art.id}:excerpt`, art.excerpt) || pickCloud('excerpt', art.excerpt) || seedTr?.excerpt || art.excerpt;
      const rawContent = pickDyn(`art:${art.id}:content`, art.content) || pickCloud('content', art.content) || seedTr?.content || art.content;
      const rawCaption =
        dyn[`art:${art.id}:imageCaption`] ||
        pickCloud('imageCaption', art.imageCaption) ||
        (matchesSeed ? captionDict[art.id] : undefined) ||
        art.imageCaption;
      const rawCredit =
        dyn[`art:${art.id}:imagePhotographer`] ||
        pickCloud('imagePhotographer', art.imagePhotographer) ||
        (art.imagePhotographer &&
          (lookupDictionaryExact(language, art.imagePhotographer) ||
            creditDict[art.imagePhotographer] ||
            personDict[art.imagePhotographer])) ||
        art.imagePhotographer;
      const rawAuthor =
        dyn[`art:${art.id}:authorName`] ||
        pickCloud('authorName', art.authorName) ||
        lookupDictionaryExact(language, art.authorName) ||
        personDict[art.authorName] ||
        art.authorName;
      const rawDesig =
        dyn[`art:${art.id}:authorDesignation`] ||
        pickCloud('authorDesignation', art.authorDesignation) ||
        seedTr?.authorDesignation ||
        (art.authorDesignation &&
          (lookupDictionaryExact(language, art.authorDesignation) ||
            personDict[art.authorDesignation])) ||
        art.authorDesignation;
      const localizedTags = (art.tags || []).map(
        (tg) => lookupDictionaryExact(language, tg) || tagDict[tg] || cloudTags[tg] || dyn[`tag:${tg}`] || tg
      );
      const locTitle = localizeDigits(rawTitle, language);
      const locExcerpt = localizeDigits(rawExcerpt, language);
      const brandLabel = LANGUAGE_MAP[language]?.brandName || 'ALAMIVO';
      const locSeoTitle =
        dyn[`art:${art.id}:seoTitle`] ||
        pickCloud('seoTitle', art.seoTitle) ||
        `${locTitle.slice(0, 52)}${locTitle.length > 52 ? '…' : ''} | ${brandLabel}`;
      const locSeoDesc =
        dyn[`art:${art.id}:seoDescription`] || pickCloud('seoDescription', art.seoDescription) || locExcerpt.slice(0, 158);
      const locImageAlt =
        dyn[`art:${art.id}:imageAlt`] ||
        pickCloud('imageAlt', art.imageAlt) ||
        rawCaption ||
        `${locTitle} — ${brandLabel}`;
      const locFocusKw =
        dyn[`art:${art.id}:focusKeyword`] || pickCloud('focusKeyword', art.focusKeyword) || localizedTags[0] || art.focusKeyword;

      return {
        ...art,
        title: locTitle,
        excerpt: locExcerpt,
        content: localizeDigits(rawContent, language),
        categoryName: localizedCatName,
        authorName: rawAuthor,
        authorDesignation: rawDesig,
        imageCaption: rawCaption ? localizeDigits(rawCaption, language) : rawCaption,
        imageTitle: locTitle,
        imageAlt: locImageAlt,
        seoTitle: locSeoTitle,
        seoDescription: locSeoDesc,
        focusKeyword: locFocusKw,
        imagePhotographer: rawCredit,
        tags: localizedTags,
      };
    });
  }, [rawAllArticles, language, route, dynamicTranslations, cloudTranslations, seedTitleById]);

  // Strict per-language visibility gate: non-English sites ONLY display articles
  // that have a clean, complete translation (title + excerpt + content) in that exact language.
  const translatedArticleIds = useMemo<Set<string>>(() => {
    const ids = new Set<string>();
    if (language === 'en' || route === 'admin') {
      for (const art of rawAllArticles) ids.add(art.id);
      return ids;
    }
    const artDict = SEED_ARTICLE_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    for (const art of rawAllArticles) {
      if (!doesArticleBelongToEdition(art, language)) {
        continue;
      }
      // If the article was written directly in this country's language, show it immediately without translation.
      if (art.nativeEditionLang && art.nativeEditionLang === language) {
        ids.add(art.id);
        continue;
      }
      const scriptRe = CLIENT_SCRIPT_REGEX[language];
      if (scriptRe && art.editionLang === language && scriptRe.test(art.title || '') && scriptRe.test(art.content || '')) {
        ids.add(art.id);
        continue;
      }
      const matchesSeed = seedTitleById.get(art.id) === art.title;
      const seedTr = matchesSeed ? artDict[art.id] : undefined;
      const cloudTr = cloudTranslations[art.id]?.[language] as Record<string, unknown> | undefined;
      const hasValidField = (field: 'title' | 'excerpt' | 'content', src?: string): boolean => {
        const cleanSrc = String(src || '').trim();
        if (!cleanSrc) return true;
        const dynVal = dyn[`art:${art.id}:${field}`];
        if (typeof dynVal === 'string' && isCleanDynamicTranslation(language, dynVal, cleanSrc)) {
          return true;
        }
        const cloudVal = cloudTr?.[field];
        if (typeof cloudVal === 'string' && isCleanDynamicTranslation(language, cloudVal, cleanSrc)) {
          return true;
        }
        const seedVal = seedTr?.[field];
        if (typeof seedVal === 'string' && isCleanDynamicTranslation(language, seedVal, cleanSrc)) {
          return true;
        }
        return false;
      };
      if (
        hasValidField('title', art.title) &&
        hasValidField('excerpt', art.excerpt) &&
        hasValidField('content', art.content)
      ) {
        ids.add(art.id);
      }
    }
    return ids;
  }, [rawAllArticles, language, route, dynamicTranslations, cloudTranslations, seedTitleById]);

  const articles = useMemo(
    () =>
      allArticles.filter(
        (a) =>
          isArticlePubliclyVisible(a) &&
          doesArticleBelongToEdition(a, language) &&
          (language === 'en' || route === 'admin' || translatedArticleIds.has(a.id))
      ),
    [allArticles, language, route, translatedArticleIds]
  );

  const rawCategories = useMemo<Category[]>(() => {
    const deleted = new Set(workspace.deletedCategoryIds);
    const baseMap = new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c]));
    const map = new Map<string, Category>();
    for (const c of DEFAULT_CATEGORIES) if (!deleted.has(c.id)) map.set(c.id, c);
    for (const c of cloudCategories) {
      if (deleted.has(c.id)) continue;
      const base = baseMap.get(c.id);
      map.set(c.id, { ...(base || {}), ...c, subCategories: c.subCategories || base?.subCategories });
    }
    for (const c of Object.values(workspace.categories)) {
      if (!c || !c.id || deleted.has(c.id)) continue;
      const prev = map.get(c.id) || baseMap.get(c.id);
      map.set(c.id, { ...(prev || {}), ...c, subCategories: c.subCategories || prev?.subCategories });
    }
    return Array.from(map.values())
      .map((c) => ({
        ...c,
        postCount: rawAllArticles.filter(
          (a) =>
            isArticlePubliclyVisible(a) &&
            doesArticleBelongToEdition(a, language) &&
            (a.categoryId === c.id || a.categoryName === c.name)
        ).length,
      }))
      .sort((a, b) => (a.order || 99) - (b.order || 99));
  }, [cloudCategories, workspace.categories, workspace.deletedCategoryIds, rawAllArticles, language]);

  const categories = useMemo<Category[]>(() => {
    if (language === 'en' || route === 'admin') return rawCategories;
    const catDict = CATEGORY_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    return rawCategories.map((c) => {
      const tr = catDict[c.id];
      return {
        ...c,
        name: dyn[`cat:${c.id}:name`] || tr?.name || c.name,
        description: dyn[`cat:${c.id}:description`] || tr?.description || c.description,
        subCategories: c.subCategories?.map((sub) => ({
          ...sub,
          name: dyn[`sub:${sub.id}:name`] || tr?.subs?.[sub.id] || sub.name,
        })),
      };
    });
  }, [rawCategories, language, route, dynamicTranslations]);

  const rawBreakingNews = useMemo<BreakingNewsItem[]>(() => {
    const TWELVE_HOURS_MS = 12 * 3600_000;
    const isFreshWithin12h = (item: BreakingNewsItem) => {
      const startMs = Date.parse(item.startTime || item.createdAt);
      if (Number.isNaN(startMs)) return false;
      const expMs = item.expiresAt ? Date.parse(item.expiresAt) : startMs + TWELVE_HOURS_MS;
      const hardCapMs = startMs + TWELVE_HOURS_MS;
      return alertClockMs >= startMs - 60_000 && alertClockMs <= Math.min(expMs, hardCapMs);
    };

    const deleted = new Set(workspace.deletedBreakingIds);
    const map = new Map<string, BreakingNewsItem>();
    for (const b of DEFAULT_BREAKING_NEWS) {
      if (!deleted.has(b.id) && isFreshWithin12h(b)) map.set(b.id, b);
    }
    for (const b of cloudBreaking) {
      if (!deleted.has(b.id) && isFreshWithin12h(b)) map.set(b.id, b);
    }
    for (const b of Object.values(workspace.breakingNews)) {
      if (b && b.id && !deleted.has(b.id) && isFreshWithin12h(b)) map.set(b.id, b);
    }

    const existingArticleIds = new Set(
      Array.from(map.values()).map((b) => b.articleId).filter(Boolean)
    );
    // Include EVERY published post from the last 12 hours in News Alert; hide older ones (> 12h)
    for (const art of articles) {
      const pubMs = Date.parse(art.publishedAt);
      if (Number.isNaN(pubMs)) continue;
      if (alertClockMs - pubMs > TWELVE_HOURS_MS || pubMs > alertClockMs + 5 * 60_000) continue;
      if (existingArticleIds.has(art.id)) continue;
      const autoId = `auto-brk-${art.id}`;
      if (deleted.has(autoId)) continue;
      map.set(autoId, {
        id: autoId,
        title: art.title,
        articleId: art.id,
        articleSlug: art.slug,
        priority: art.isBreaking ? 1 : 2,
        isActive: true,
        createdAt: art.publishedAt,
        startTime: art.publishedAt,
        expiresAt: new Date(pubMs + TWELVE_HOURS_MS).toISOString(),
      });
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [cloudBreaking, workspace.breakingNews, workspace.deletedBreakingIds, articles, alertClockMs]);

  const breakingNews = useMemo<BreakingNewsItem[]>(() => {
    if (language === 'en' || route === 'admin') return rawBreakingNews;
    const brkDict = SEED_BREAKING_TRANSLATIONS[language] || {};
    const artDict = SEED_ARTICLE_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    const out: BreakingNewsItem[] = [];
    for (const b of rawBreakingNews) {
      const linkedCloud =
        b.articleId ? (cloudTranslations[b.articleId]?.[language] as Record<string, unknown> | undefined) : undefined;
      const linkedCloudTitle =
        typeof linkedCloud?.title === 'string' && isCleanDynamicTranslation(language, linkedCloud.title, b.title)
          ? linkedCloud.title.trim()
          : undefined;
      const linkedDynTitle =
        b.articleId && typeof dyn[`art:${b.articleId}:title`] === 'string' &&
        isCleanDynamicTranslation(language, dyn[`art:${b.articleId}:title`], b.title)
          ? dyn[`art:${b.articleId}:title`]
          : undefined;
      const linkedSeedTitle =
        b.articleId && typeof artDict[b.articleId]?.title === 'string' &&
        isCleanDynamicTranslation(language, artDict[b.articleId]?.title, b.title)
          ? artDict[b.articleId]?.title
          : undefined;
      const dynBrk =
        typeof dyn[`brk:${b.id}`] === 'string' && isCleanDynamicTranslation(language, dyn[`brk:${b.id}`], b.title)
          ? dyn[`brk:${b.id}`]
          : undefined;
      const seedBrk =
        typeof brkDict[b.id] === 'string' && isCleanDynamicTranslation(language, brkDict[b.id], b.title)
          ? brkDict[b.id]
          : undefined;
      const translatedTitle = dynBrk || seedBrk || linkedDynTitle || linkedCloudTitle || linkedSeedTitle;
      // Strict gate: omit untranslated breaking alerts on non-English editions
      if (!translatedTitle) continue;
      out.push({
        ...b,
        title: localizeDigits(translatedTitle, language),
      });
    }
    return out;
  }, [rawBreakingNews, language, route, dynamicTranslations, cloudTranslations]);

  const rawAdSlots = useMemo<AdSlot[]>(() => {
    const map = new Map<string, AdSlot>();
    for (const s of DEFAULT_AD_SLOTS) map.set(s.id, s);
    for (const s of cloudAdSlots) map.set(s.id, { ...(map.get(s.id) || {}), ...s });
    for (const s of Object.values(workspace.adSlots)) {
      if (s && s.id) map.set(s.id, { ...(map.get(s.id) || {}), ...s });
    }
    return Array.from(map.values())
      .map((s) => {
        const img = s.imageUrl?.trim() || '';
        if (!img || img.includes('sticky_partner_1.svg') || img.startsWith('/api/news/unique-cover/')) {
          return { ...s, imageUrl: getRealArticleImage(s.id, s.position || 'economy') };
        }
        return s;
      })
      .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
  }, [cloudAdSlots, workspace.adSlots]);

  const adSlots = useMemo<AdSlot[]>(() => {
    if (route === 'admin') return rawAdSlots;
    const matched = rawAdSlots.filter((s) => {
      const langs = s.targetLanguages && s.targetLanguages.length > 0 ? s.targetLanguages : null;
      const countries = s.targetCountries && s.targetCountries.length > 0 ? s.targetCountries : null;
      if (!langs && !countries) return true;
      const langOk = Boolean(langs && langs.includes(language));
      const countryOk = Boolean(countries && detectedCountry && countries.includes(detectedCountry));
      return langOk || countryOk;
    });
    if (language === 'en') return matched;
    const adDict = SEED_AD_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    return matched.map((s) => {
      const tr = adDict[s.id];
      return {
        ...s,
        name: localizeDigits(dyn[`ad:${s.id}:name`] || tr?.name || s.name, language),
        adText: s.adText
          ? localizeDigits(dyn[`ad:${s.id}:adText`] || tr?.adText || s.adText, language)
          : s.adText,
      };
    });
  }, [rawAdSlots, language, detectedCountry, route, dynamicTranslations]);

  const rawHomepageSections = useMemo<HomepageSection[]>(() => {
    const map = new Map<string, HomepageSection>();
    for (const s of DEFAULT_HOMEPAGE_SECTIONS) map.set(s.id, s);
    for (const s of cloudSections) map.set(s.id, { ...(map.get(s.id) || {}), ...s });
    for (const s of Object.values(workspace.homepageSections)) {
      if (s && s.id) map.set(s.id, { ...(map.get(s.id) || {}), ...s });
    }
    return Array.from(map.values()).sort((a, b) => (a.order || 99) - (b.order || 99));
  }, [cloudSections, workspace.homepageSections]);

  const homepageSections = useMemo<HomepageSection[]>(() => {
    if (language === 'en' || route === 'admin') return rawHomepageSections;
    const secDict = SECTION_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    return rawHomepageSections.map((s) => ({
      ...s,
      title: dyn[`sec:${s.id}:title`] || secDict[s.id] || s.title,
    }));
  }, [rawHomepageSections, language, route, dynamicTranslations]);

  const settings = useMemo<PortalSettings>(() => {
    const base: PortalSettings = {
      ...DEFAULT_PORTAL_SETTINGS,
      ...(cloudSettings || {}),
      ...(workspace.portalSettings || {}),
    };
    if (language === 'en' || route === 'admin') return base;
    const personDict = SEED_PERSON_NAMES[language] || {};
    const metaSpec = SEED_SETTINGS_META[language];
    return {
      ...base,
      siteName: langMeta.brandName,
      siteTagline: langMeta.tagline,
      publisherName: langMeta.publisherName,
      siteDescription: localizeDigits(langMeta.siteDescription, language),
      headerNoticeText: langMeta.headerNoticeText,
      editorName: personDict[base.editorName] || base.editorName,
      contactPhone: localizeDigits(base.contactPhone, language),
      officeAddress:
        base.officeAddress === DEFAULT_PORTAL_SETTINGS.officeAddress && metaSpec
          ? metaSpec.officeAddress
          : localizeDigits(base.officeAddress, language),
      epaperVolume:
        base.epaperVolume === DEFAULT_PORTAL_SETTINGS.epaperVolume && metaSpec
          ? metaSpec.volume
          : localizeDigits(base.epaperVolume, language),
      epaperIssue:
        base.epaperIssue === DEFAULT_PORTAL_SETTINGS.epaperIssue && metaSpec
          ? metaSpec.issue
          : localizeDigits(base.epaperIssue, language),
      epaperPrice:
        base.epaperPrice === DEFAULT_PORTAL_SETTINGS.epaperPrice && metaSpec
          ? metaSpec.price
          : localizeDigits(base.epaperPrice, language),
    };
  }, [cloudSettings, workspace.portalSettings, language, route, langMeta]);

  const inFlightTranslationKeysRef = useRef<Record<string, Set<string>>>({});
  const translationAttemptsRef = useRef<Record<string, Record<string, number>>>({});
  const translationRetryAfterRef = useRef<Record<string, Record<string, number>>>({});
  const lastTranslatedSourceRef = useRef<Record<string, Record<string, string>>>({});
  const activeLanguageRef = useRef(language);
  activeLanguageRef.current = language;
  const hydratedBundleLangsRef = useRef<Set<string>>(new Set());
  const inFlightBundlePrefetchRef = useRef<Set<string>>(new Set());
  const [bundleHydrationReadyLang, setBundleHydrationReadyLang] = useState<string>('en');

  const fetchAndHydrateBundle = useCallback((reqLang: LanguageCode): Promise<void> => {
    if (reqLang === 'en' || hydratedBundleLangsRef.current.has(reqLang)) {
      return Promise.resolve();
    }
    if (inFlightBundlePrefetchRef.current.has(reqLang)) {
      return Promise.resolve();
    }
    inFlightBundlePrefetchRef.current.add(reqLang);
    return fetch(`/api/translations/bundles?lang=${encodeURIComponent(reqLang)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { bundles?: Record<string, Record<string, Record<string, unknown>>> } | null) => {
        if (!data?.bundles || typeof data.bundles !== 'object') return;
        const incoming = data.bundles;
        if (Object.keys(incoming).length > 0) {
          setCloudTranslations((prev) => {
            const next = { ...prev };
            for (const [artId, langsMap] of Object.entries(incoming)) {
              if (!langsMap || typeof langsMap !== 'object') continue;
              next[artId] = { ...(next[artId] || {}), ...langsMap };
            }
            return next;
          });
        }
        hydratedBundleLangsRef.current.add(reqLang);
      })
      .catch(() => {})
      .finally(() => {
        inFlightBundlePrefetchRef.current.delete(reqLang);
      });
  }, []);

  const prefetchLanguageBundle = useCallback(
    (target: LanguageCode) => {
      if (target === 'en') return;
      void fetchAndHydrateBundle(target);
    },
    [fetchAndHydrateBundle]
  );

  // Hydrate ALL pre-generated translations for active language from server in 1 fast request
  useEffect(() => {
    if (language === 'en' || route === 'admin') {
      setBundleHydrationReadyLang(language);
      return;
    }
    if (hydratedBundleLangsRef.current.has(language)) {
      setBundleHydrationReadyLang(language);
      return;
    }
    let active = true;
    const reqLang = language;
    void fetchAndHydrateBundle(reqLang).finally(() => {
      if (active) setBundleHydrationReadyLang(reqLang);
    });
    return () => {
      active = false;
    };
  }, [language, route, fetchAndHydrateBundle]);

  // Live client translation is disabled: each country/language edition publishes its own dedicated articles.

  const rawComments = useMemo<CommentItem[]>(() => {
    const deleted = new Set(workspace.deletedCommentIds);
    const map = new Map<string, CommentItem>();
    for (const c of [...cloudComments, ...DEFAULT_COMMENTS]) {
      if (!deleted.has(c.id) && !map.has(c.id)) {
        const overrideStatus = workspace.commentStatuses[c.id];
        map.set(c.id, overrideStatus ? { ...c, status: overrideStatus } : c);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [cloudComments, workspace.commentStatuses, workspace.deletedCommentIds]);

  const comments = useMemo<CommentItem[]>(() => {
    if (language === 'en' || route === 'admin') return rawComments;
    const personDict = SEED_PERSON_NAMES[language] || {};
    const cmtDict = SEED_COMMENT_TRANSLATIONS[language] || {};
    const dyn = dynamicTranslations[language] || {};
    return rawComments.map((c) => ({
      ...c,
      authorName: dyn[`cmt:${c.id}:authorName`] || personDict[c.authorName] || c.authorName,
      content: localizeDigits(dyn[`cmt:${c.id}:content`] || cmtDict[c.id] || c.content, language),
    }));
  }, [rawComments, language, route, dynamicTranslations]);

  const seoSubmissions = useMemo<SeoSubmission[]>(() => {
    const deleted = new Set(workspace.deletedSeoIds);
    const map = new Map<string, SeoSubmission>();
    for (const s of cloudSeo) if (!deleted.has(s.id)) map.set(s.id, s);
    for (const s of Object.values(workspace.seoSubmissions)) {
      if (s && s.id && !deleted.has(s.id)) map.set(s.id, s);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  }, [cloudSeo, workspace.seoSubmissions, workspace.deletedSeoIds]);

  const auditLogs = useMemo<AuditLogItem[]>(() => {
    const map = new Map<string, AuditLogItem>();
    for (const item of [...cloudAudit, ...serverAuditLogs]) {
      map.set(item.id, item);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [cloudAudit, serverAuditLogs]);

  const mediaLibrary = useMemo<MediaAsset[]>(() => {
    const map = new Map<string, MediaAsset>();
    for (const m of DEFAULT_MEDIA_LIBRARY) map.set(m.id, m);
    for (const m of workspace.mediaLibrary || []) map.set(m.id, m);
    return Array.from(map.values());
  }, [workspace.mediaLibrary]);

  const campaigns = useMemo<TrafficCampaign[]>(() => workspace.campaigns || [], [workspace.campaigns]);

  const persistArticleTranslationBundle = useCallback(
    async (articleId: string, langs: Record<string, Record<string, unknown>>) => {
      if (!articleId || !langs || typeof langs !== 'object' || Object.keys(langs).length === 0) return;
      const sanitized = sanitizeTranslationBundleForFirestore(articleId, langs);
      if (Object.keys(sanitized.langs).length === 0) return;

      setCloudTranslations((prev) => ({
        ...prev,
        [sanitized.articleId]: {
          ...(prev[sanitized.articleId] || {}),
          ...sanitized.langs,
        },
      }));

      if (isAdmin) {
        await setDoc(doc(db, 'article_translations', sanitized.articleId), sanitized).catch((err) => {
          console.warn(`Firestore translation bundle save failed (${sanitized.articleId}):`, err);
        });
      }
    },
    [isAdmin]
  );

  // Persist workspace override to Express
  const syncWorkspacePatch = useCallback(
    async (patch: Partial<WorkspaceOverrides>) => {
      setWorkspace((prev) => {
        const nextArticles = patch.articles ? { ...prev.articles, ...patch.articles } : { ...prev.articles };
        const delIds = patch.deletedArticleIds ?? prev.deletedArticleIds;
        for (const delId of delIds) {
          delete nextArticles[delId];
        }
        return {
          ...prev,
          ...patch,
          articles: nextArticles,
          seoSubmissions: patch.seoSubmissions
            ? { ...prev.seoSubmissions, ...patch.seoSubmissions }
            : prev.seoSubmissions,
          portalSettings: patch.portalSettings
            ? { ...prev.portalSettings, ...patch.portalSettings }
            : prev.portalSettings,
        };
      });
      try {
        const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
        const res = await fetch('/api/workspace', {
          method: 'POST',
          headers,
          body: JSON.stringify({ patch }),
        });
        if (res.ok) {
          const d = (await res.json()) as {
            workspace?: WorkspaceOverrides;
            translationsBundles?: Record<string, Record<string, Record<string, unknown>>>;
          };
          if (d.workspace) {
            setWorkspace((prev) => ({
              ...EMPTY_OVERRIDES,
              ...d.workspace,
              articles: {
                ...(d.workspace?.articles || {}),
                ...Object.fromEntries(
                  Object.entries(prev.articles).filter(
                    ([k]) => !(d.workspace?.deletedArticleIds || []).includes(k) && !d.workspace?.articles?.[k]
                  )
                ),
              },
            }));
          }
          if (d.translationsBundles && typeof d.translationsBundles === 'object') {
            for (const [artId, langs] of Object.entries(d.translationsBundles)) {
              void persistArticleTranslationBundle(artId, langs);
            }
          }
        }
      } catch {
        // ignore transient network errors
      }
    },
    [persistArticleTranslationBundle]
  );

  // Auth actions
  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(t.signedInGoogleToast);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const msg = redirectErr instanceof Error ? redirectErr.message : 'Google Sign-In failed';
          setAuthError(msg);
          showToast(msg);
          return;
        }
      }
      if (code === 'auth/popup-closed-by-user') {
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        const msg = `Google Sign-In is blocked for "${host}". Add "${host}" in Firebase Console -> Authentication -> Settings -> Authorized domains.`;
        setAuthError(msg);
        showToast(msg);
        return;
      }
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed';
      setAuthError(msg);
      showToast(msg);
    }
  }, [showToast, t.signedInGoogleToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast(t.signedOutToast);
  }, [showToast, t.signedOutToast]);

  const staffLogin = useCallback(
    async (username: string, password: string) => {
      setStaffLoading(true);
      try {
        const res = await fetch('/api/staff/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.token || !data.staff) {
          return { ok: false, error: data.error || 'Invalid username or password' };
        }
        setStaffToken(String(data.token));
        setStaffUser(data.staff as StaffSessionUser);
        try {
          localStorage.setItem('alamivo_staff_token', String(data.token));
          localStorage.setItem('alamivo_staff_user', JSON.stringify(data.staff));
        } catch {
          // ignore storage errors
        }
        const roleLabel = STAFF_ROLES[(data.staff as StaffSessionUser).role]?.label || 'Staff';
        void refreshWorkspace();
        showToast(`Signed in as ${data.staff.name} (${roleLabel})`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach newsroom authentication server' };
      } finally {
        setStaffLoading(false);
      }
    },
    [showToast, refreshWorkspace]
  );

  const staffLogout = useCallback(() => {
    setStaffToken(null);
    setStaffUser(null);
    try {
      localStorage.removeItem('alamivo_staff_token');
      localStorage.removeItem('alamivo_staff_user');
    } catch {
      // ignore
    }
    if (route === 'admin' && !isAdmin) navigate('home');
    showToast('Signed out from staff workspace');
  }, [route, isAdmin, navigate, showToast]);

  const hasStaffTabAccess = useCallback(
    (tab: AdminTabId) => {
      if (isAdmin) return true;
      if (!staffUser || !staffToken) return false;
      return Boolean(STAFF_ROLES[staffUser.role]?.allowedTabs.includes(tab));
    },
    [isAdmin, staffUser, staffToken]
  );

  const executeStaffAction = useCallback(
    async (action: string, payload: Record<string, unknown>) => {
      if (!staffToken || !staffUser) return { ok: false, error: 'Staff session required' };
      try {
        const res = await fetch('/api/staff/action', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${staffToken}`,
          },
          body: JSON.stringify({ action, payload }),
        });
        const data = await res.json();
        if (res.status === 401) {
          staffLogout();
          return { ok: false, error: data.error || 'Session expired' };
        }
        if (!res.ok) {
          showToast(data.error || 'Permission denied');
          return { ok: false, error: data.error || 'Permission denied' };
        }
        if (data.workspace) setWorkspace({ ...EMPTY_OVERRIDES, ...data.workspace });
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error communicating with newsroom server' };
      }
    },
    [staffToken, staffUser, staffLogout, showToast]
  );

  // Automatically persist workspace articles & config into permanent Firestore storage when Admin is active
  useEffect(() => {
    if (!authReady || !isAdmin || !workspaceLoaded || !cloudArticlesLoaded) return;
    let cancelled = false;
    const deletedSet = new Set(workspace.deletedArticleIds || []);
    const cloudById = new Map(cloudArticles.map((c) => [c.id, c]));

    const pendingArticles: Article[] = [];
    for (const wsArt of Object.values(workspace.articles || {})) {
      if (!wsArt || !wsArt.id || deletedSet.has(wsArt.id)) continue;
      const wsStamp = `${wsArt.updatedAt || wsArt.publishedAt || ''}|${wsArt.status}|${wsArt.approvalStatus || ''}`;
      if (syncedArtStampRef.current.get(wsArt.id) === wsStamp) continue;

      const cloudArt = cloudById.get(wsArt.id);
      if (!cloudArt) {
        pendingArticles.push(wsArt);
      } else {
        const wsMs = Date.parse(wsArt.updatedAt || wsArt.publishedAt || '0') || 0;
        const cloudMs = Date.parse(cloudArt.updatedAt || cloudArt.publishedAt || '0') || 0;
        if (wsMs > cloudMs + 1000 || cloudArt.status !== wsArt.status || cloudArt.approvalStatus !== wsArt.approvalStatus) {
          pendingArticles.push(wsArt);
        } else {
          syncedArtStampRef.current.set(wsArt.id, wsStamp);
        }
      }
    }

    const syncToFirestore = async () => {
      let quotaHit = false;
      for (let i = 0; i < pendingArticles.length; i += 8) {
        if (cancelled || quotaHit) return;
        const chunk = pendingArticles.slice(i, i + 8);
        await Promise.all(
          chunk.map(async (rawArt) => {
            if (quotaHit) return;
            const stamp = `${rawArt.updatedAt || rawArt.publishedAt || ''}|${rawArt.status}|${rawArt.approvalStatus || ''}`;
            const cleanDoc = sanitizeArticleForFirestore(
              buildAutoSeoForArticle(rawArt, settings.siteName || 'ALAMIVO')
            );
            try {
              await setDoc(doc(db, 'articles', cleanDoc.id), cleanDoc);
              syncedArtStampRef.current.set(rawArt.id, stamp);
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err || '');
              if (/quota|resource-exhausted|429/i.test(msg)) {
                quotaHit = true;
              }
              console.warn(`Cloud backup skipped for ${rawArt.id}:`, err);
            }
          })
        );
      }

      // Sync breaking news, categories, adSlots, sections, affiliates & portal settings if missing in Firestore
      const cloudBreakingIds = new Set(cloudBreaking.map((b) => b.id));
      for (const brk of Object.values(workspace.breakingNews || {})) {
        if (cancelled) return;
        if (!brk?.id || (workspace.deletedBreakingIds || []).includes(brk.id)) continue;
        const key = `brk:${brk.id}`;
        const stamp = JSON.stringify(brk);
        if (!cloudBreakingIds.has(brk.id) && syncedMetaStampRef.current.get(key) !== stamp) {
          syncedMetaStampRef.current.set(key, stamp);
          await setDoc(doc(db, 'breaking_news', brk.id), sanitizeBreakingForFirestore(brk)).catch(() => {});
        }
      }

      const cloudCatIds = new Set(cloudCategories.map((c) => c.id));
      for (const cat of Object.values(workspace.categories || {})) {
        if (cancelled) return;
        if (!cat?.id || (workspace.deletedCategoryIds || []).includes(cat.id)) continue;
        const key = `cat:${cat.id}`;
        const stamp = JSON.stringify(cat);
        if (!cloudCatIds.has(cat.id) && syncedMetaStampRef.current.get(key) !== stamp) {
          syncedMetaStampRef.current.set(key, stamp);
          await setDoc(doc(db, 'categories', cat.id), sanitizeCategoryForFirestore(cat)).catch(() => {});
        }
      }

      const cloudAffIds = new Set(cloudAffiliates.map((a) => a.id));
      for (const aff of Object.values(workspace.affiliateLinks || {})) {
        if (cancelled) return;
        if (!aff?.id || (workspace.deletedAffiliateIds || []).includes(aff.id)) continue;
        const key = `aff:${aff.id}`;
        const stamp = JSON.stringify(aff);
        if (!cloudAffIds.has(aff.id) && syncedMetaStampRef.current.get(key) !== stamp) {
          syncedMetaStampRef.current.set(key, stamp);
          await setDoc(doc(db, 'affiliate_links', aff.id), sanitizeAffiliateForFirestore(aff)).catch(() => {});
        }
      }

      if (!cancelled && !cloudSettings && Object.keys(workspace.portalSettings || {}).length > 0) {
        const key = 'settings:main';
        const stamp = JSON.stringify(workspace.portalSettings);
        if (syncedMetaStampRef.current.get(key) !== stamp) {
          syncedMetaStampRef.current.set(key, stamp);
          await setDoc(
            doc(db, 'portal_settings', 'main'),
            sanitizeSettingsForFirestore({ ...DEFAULT_PORTAL_SETTINGS, ...workspace.portalSettings })
          ).catch(() => {});
        }
      }
    };

    void syncToFirestore();
    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    isAdmin,
    workspaceLoaded,
    cloudArticlesLoaded,
    cloudArticles,
    cloudBreaking,
    cloudCategories,
    cloudAffiliates,
    cloudSettings,
    workspace.articles,
    workspace.deletedArticleIds,
    workspace.breakingNews,
    workspace.deletedBreakingIds,
    workspace.categories,
    workspace.deletedCategoryIds,
    workspace.affiliateLinks,
    workspace.deletedAffiliateIds,
    workspace.portalSettings,
    settings.siteName,
  ]);

  const logAudit = useCallback(
    async (action: string, target: string, details = '') => {
      if (!isAdmin || !user) return;
      const id = `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const entry: AuditLogItem = stripUndefined({
        id,
        action: String(action || 'ACTION').slice(0, 120),
        target: String(target || 'workspace').slice(0, 200),
        details: details ? String(details).slice(0, 500) : undefined,
        actor: String(user.email || 'Admin').slice(0, 160),
        createdAt: new Date().toISOString(),
      } as Record<string, unknown>) as unknown as AuditLogItem;
      try {
        await setDoc(doc(db, 'audit_logs', id), entry);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `audit_logs/${id}`);
      }
    },
    [isAdmin, user]
  );

  // Mutations (Admin writes directly to Firestore; Staff writes via /api/staff/action)
  const saveArticle = useCallback(
    async (
      article: Article,
      precomputedTranslations?: Record<string, Record<string, unknown>>
    ): Promise<{ ok: boolean; reason?: 'duplicate' | 'error'; error?: string }> => {
      const currentArticlesList = rawAllArticlesRef.current;
      const currentWs = workspaceRef.current;
      const normTitle = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const candTitleNorm = normTitle(article.title || '');
      const candUrl = (article.sourceUrl || '').trim().toLowerCase().replace(/\/+$/, '');
      const existingDup = currentArticlesList.find((a) => {
        if (a.id === article.id) return false;
        if (candTitleNorm && normTitle(a.title) === candTitleNorm) return true;
        if (candUrl && a.sourceUrl && a.sourceUrl.trim().toLowerCase().replace(/\/+$/, '') === candUrl) return true;
        return false;
      });
      if (existingDup) {
        showToast('Duplicate story blocked — this headline or source URL is already published.');
        return { ok: false, reason: 'duplicate' };
      }

      let resolvedImage = (article.featuredImage || '').trim();
      let resolvedSourceImg = (article.sourceImageUrl || '').trim();
      const isBrandNew = !currentArticlesList.some((a) => a.id === article.id);
      const imageInUse =
        Boolean(resolvedImage) &&
        currentArticlesList.some((a) => a.id !== article.id && a.featuredImage.trim() === resolvedImage);
      if (!resolvedImage || (isBrandNew && imageInUse)) {
        try {
          const authHdrs = await getAuthHeaders({ 'Content-Type': 'application/json' });
          const genRes = await fetch('/api/news/generate-image', {
            method: 'POST',
            headers: authHdrs,
            body: JSON.stringify({
              category: article.categoryName || article.categoryId || 'International',
              sourceUrl: article.sourceUrl || '',
              imageUrl: article.sourceImageUrl || '',
              title: article.title,
              articleId: article.id,
            }),
          });
          if (genRes.ok) {
            const genData = (await genRes.json()) as { url?: string; sourceImageUrl?: string };
            if (genData.url) resolvedImage = genData.url;
            if (genData.sourceImageUrl && !resolvedSourceImg) resolvedSourceImg = genData.sourceImageUrl;
          }
        } catch {
          // keep fallback if offline
        }
      }

      const resolvedSaveCC = resolveArticleCountryCode(article);
      const resolvedSaveEdLang = resolveArticleEditionLang({
        ...article,
        sourceCountryCode: article.sourceCountryCode || resolvedSaveCC,
      });
      const prepared: Article = {
        ...article,
        ...(resolvedSaveCC && !article.sourceCountryCode ? { sourceCountryCode: resolvedSaveCC } : {}),
        newsScope: 'regional',
        editionLang: resolvedSaveEdLang,
        featuredImage: resolvedImage || article.featuredImage,
        ...(resolvedSourceImg ? { sourceImageUrl: resolvedSourceImg } : {}),
        updatedAt: new Date().toISOString(),
      };
      delete prepared.affiliateProduct;
      const clean = sanitizeArticleForFirestore(
        buildAutoSeoForArticle(prepared, settings.siteName || 'ALAMIVO')
      );
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'articles', clean.id), clean);
          syncedArtStampRef.current.set(
            clean.id,
            `${clean.updatedAt || clean.publishedAt || ''}|${clean.status}|${clean.approvalStatus || ''}`
          );
          void logAudit('SAVE_ARTICLE', clean.title, `Status: ${clean.status}`);
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error(`Firestore save failed for articles/${clean.id}:`, msg);
          showToast(`Cloud database save error: ${msg}`);
          return { ok: false, reason: 'error', error: msg };
        }
      } else if (staffToken) {
        const staffRes = await executeStaffAction('save_article', { article: clean });
        if (!staffRes.ok) {
          return { ok: false, reason: 'error', error: staffRes.error || 'Staff save failed' };
        }
      } else {
        const msg = 'Admin authentication required to save articles';
        showToast(msg);
        return { ok: false, reason: 'error', error: msg };
      }

      const publiclyLive = isArticlePubliclyVisible(clean);
      const eligibleLangs = getEligibleLangCodesForArticle(clean);
      const authJsonHdrs = await getAuthHeaders({ 'Content-Type': 'application/json' });
      let nextSeoEntry: Record<string, SeoSubmission> | undefined;
      if (publiclyLive && settings.autoSeoSubmit !== false) {
        const subId = `seo-auto-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const autoSub = sanitizeSeoSubmissionForFirestore({
          id: subId,
          channel: 'Google News + Search Console + IndexNow',
          url: buildLocalizedPath(`/article/${clean.slug}`, eligibleLangs[0] || 'en'),
          articleTitle: clean.title,
          mode: 'auto',
          status: 'Auto-Indexed & Pinged',
          submittedAt: new Date().toISOString(),
        });
        nextSeoEntry = { [subId]: autoSub };
        if (isAdmin) {
          void setDoc(doc(db, 'seo_submissions', subId), autoSub).catch(() => undefined);
        }
        void fetch('/api/seo/submit', {
          method: 'POST',
          headers: authJsonHdrs,
          body: JSON.stringify({
            channel: 'Google News + Search Console Auto-Ping',
            url: buildLocalizedPath(`/article/${clean.slug}`, eligibleLangs[0] || 'en'),
          }),
        }).catch(() => undefined);
        void fetch('/api/seo/indexnow', {
          method: 'POST',
          headers: authJsonHdrs,
          body: JSON.stringify({
            urls: [
              ...eligibleLangs.map((l) => buildLocalizedPath(`/article/${clean.slug}`, l)),
              '/sitemap_index.xml',
              '/news-sitemap.xml',
              '/image-sitemap.xml',
            ],
          }),
        }).catch(() => undefined);
      }

      const precomputedLangCount =
        precomputedTranslations && typeof precomputedTranslations === 'object'
          ? Object.keys(precomputedTranslations).length
          : 0;
      if (precomputedTranslations && precomputedLangCount > 0) {
        await persistArticleTranslationBundle(clean.id, precomputedTranslations);
      }
      const nonEnglishTargetLangs = eligibleLangs.filter((l) => l !== 'en');
      const isAlreadyNativeForEdition =
        Boolean(clean.nativeEditionLang && clean.nativeEditionLang === clean.editionLang);
      if (
        publiclyLive &&
        !isAlreadyNativeForEdition &&
        nonEnglishTargetLangs.length > 0 &&
        precomputedLangCount < nonEnglishTargetLangs.length
      ) {
        fetch('/api/news/translate-bundle', {
          method: 'POST',
          headers: authJsonHdrs,
          body: JSON.stringify({ article: clean }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d: { translationsByLang?: Record<string, Record<string, unknown>> } | null) => {
            if (d?.translationsByLang && Object.keys(d.translationsByLang).length > 0) {
              void persistArticleTranslationBundle(clean.id, d.translationsByLang);
            }
          })
          .catch(() => undefined);
      }

      await syncWorkspacePatch({
        articles: { [clean.id]: clean },
        deletedArticleIds: currentWs.deletedArticleIds.filter((id) => id !== clean.id),
        ...(nextSeoEntry ? { seoSubmissions: nextSeoEntry } : {}),
      });
      if (publiclyLive && !isAlreadyNativeForEdition && nonEnglishTargetLangs.length > 0) {
        void fetch('/api/translate/warm', {
          method: 'POST',
          headers: authJsonHdrs,
          body: JSON.stringify({ article: clean }),
        }).catch(() => undefined);
      }
      const isFutureScheduled =
        Boolean(clean.scheduledAt) && Date.parse(clean.scheduledAt || '') > Date.now();
      showToast(
        clean.approvalStatus === 'pending_review'
          ? 'Saved to Editorial Approval Queue'
          : isFutureScheduled
          ? `Scheduled for ${new Date(clean.scheduledAt || '').toLocaleString()}`
          : clean.status === 'draft'
          ? 'Draft saved with On-Page & Image SEO'
          : `Article published permanently (${clean.newsScope === 'regional' ? `${clean.editionLang || 'en'} edition only` : `${eligibleLangs.length}-language sync`})`
      );
      return { ok: true };
    },
    [
      isAdmin,
      staffToken,
      settings.siteName,
      settings.autoSeoSubmit,
      executeStaffAction,
      logAudit,
      syncWorkspacePatch,
      persistArticleTranslationBundle,
      showToast,
    ]
  );

  const deleteArticle = useCallback(
    async (id: string) => {
      if (isAdmin) {
        try {
          await deleteDoc(doc(db, 'articles', id));
          void logAudit('DELETE_ARTICLE', id);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `articles/${id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('delete_article', { id });
      }
      const nextArticles = { ...workspace.articles };
      delete nextArticles[id];
      await syncWorkspacePatch({
        articles: nextArticles,
        deletedArticleIds: Array.from(new Set([...workspace.deletedArticleIds, id])),
      });
      showToast('Article removed');
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const saveBreakingNews = useCallback(
    async (item: BreakingNewsItem) => {
      const clean = sanitizeBreakingForFirestore(item);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'breaking_news', clean.id), clean);
          void logAudit('SAVE_BREAKING', clean.title);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `breaking_news/${clean.id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('save_breaking', { item: clean });
      }
      await syncWorkspacePatch({
        breakingNews: { ...workspace.breakingNews, [clean.id]: clean },
        deletedBreakingIds: workspace.deletedBreakingIds.filter((d) => d !== clean.id),
      });
      showToast('News alert updated');
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const deleteBreakingNews = useCallback(
    async (id: string) => {
      if (isAdmin) {
        try {
          await deleteDoc(doc(db, 'breaking_news', id));
          void logAudit('DELETE_BREAKING', id);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `breaking_news/${id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('delete_breaking', { id });
      }
      const next = { ...workspace.breakingNews };
      delete next[id];
      await syncWorkspacePatch({
        breakingNews: next,
        deletedBreakingIds: Array.from(new Set([...workspace.deletedBreakingIds, id])),
      });
      showToast('News alert deleted');
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const saveCategory = useCallback(
    async (cat: Category) => {
      const clean = sanitizeCategoryForFirestore(cat);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'categories', clean.id), clean);
          void logAudit('SAVE_CATEGORY', clean.name);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `categories/${clean.id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('save_category', { category: clean });
      }
      await syncWorkspacePatch({
        categories: { ...workspace.categories, [clean.id]: clean },
        deletedCategoryIds: workspace.deletedCategoryIds.filter((d) => d !== clean.id),
      });
      showToast(`Category "${clean.name}" saved`);
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      if (isAdmin) {
        try {
          await deleteDoc(doc(db, 'categories', id));
          void logAudit('DELETE_CATEGORY', id);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('delete_category', { id });
      }
      const next = { ...workspace.categories };
      delete next[id];
      await syncWorkspacePatch({
        categories: next,
        deletedCategoryIds: Array.from(new Set([...workspace.deletedCategoryIds, id])),
      });
      showToast('Category deleted');
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const saveAdSlot = useCallback(
    async (slot: AdSlot) => {
      const clean = sanitizeAdSlotForFirestore(slot);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'ad_slots', clean.id), clean);
          void logAudit('SAVE_AD_SLOT', clean.id, clean.isEnabled ? 'Enabled' : 'Paused');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `ad_slots/${clean.id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('save_ad', { slot: clean });
      }
      await syncWorkspacePatch({ adSlots: { ...workspace.adSlots, [clean.id]: clean } });
      showToast(`Ad slot ${clean.id} saved`);
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const toggleAllAds = useCallback(
    async (enabled: boolean) => {
      const nextSettings = sanitizeSettingsForFirestore({ ...settings, allAdsEnabled: enabled });
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'portal_settings', 'main'), nextSettings);
          void logAudit('TOGGLE_MASTER_ADS', enabled ? 'ON' : 'OFF');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'portal_settings/main');
        }
      } else if (staffToken) {
        await executeStaffAction('toggle_master_ads', { enabled });
      }
      await syncWorkspacePatch({
        portalSettings: { ...workspace.portalSettings, allAdsEnabled: enabled },
      });
      showToast(`All website ads ${enabled ? 'enabled' : 'paused'}`);
    },
    [settings, isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const saveHomepageSection = useCallback(
    async (section: HomepageSection) => {
      const clean = sanitizeSectionForFirestore(section);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'homepage_sections', clean.id), clean);
          void logAudit('SAVE_SECTION', clean.title);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `homepage_sections/${clean.id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('save_section', { section: clean });
      }
      await syncWorkspacePatch({
        homepageSections: { ...workspace.homepageSections, [clean.id]: clean },
      });
      showToast(`Section "${clean.title}" updated`);
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const saveReporter = useCallback(
    async (rep: Reporter, password?: string) => {
      // Isolate PII/credentials: store public roster in Firestore without email/password,
      // and persist credentials safely on Express /api/staff/accounts
      const publicRep: Reporter = {
        id: rep.id,
        name: rep.name,
        designation: rep.designation,
        beat: rep.beat || '',
        photoUrl: rep.photoUrl || '',
        bio: rep.bio || '',
        username: rep.username || '',
        role: rep.role || 'news_editor',
        hasPassword: Boolean(password || rep.hasPassword),
        isActive: rep.isActive,
        updatedAt: new Date().toISOString(),
      };
      if (isAdmin && user) {
        try {
          await setDoc(doc(db, 'reporters', rep.id), publicRep);
          const idTok = await user.getIdToken();
          const res = await fetch('/api/staff/accounts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idTok}`,
            },
            body: JSON.stringify({ reporter: rep, password }),
          });
          if (res.ok) {
            const d = await res.json();
            if (Array.isArray(d.accounts)) setStaffAccounts(d.accounts);
          }
          void logAudit('SAVE_REPORTER', rep.name, rep.role || 'Staff');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `reporters/${rep.id}`);
        }
      }
      showToast(`Reporter "${rep.name}" saved`);
    },
    [isAdmin, user, logAudit, showToast]
  );

  const deleteReporter = useCallback(
    async (id: string) => {
      if (isAdmin && user) {
        try {
          await deleteDoc(doc(db, 'reporters', id));
          const idTok = await user.getIdToken();
          await fetch(`/api/staff/accounts/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${idTok}` },
          });
          setStaffAccounts((prev) => prev.filter((r) => r.id !== id));
          void logAudit('DELETE_REPORTER', id);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `reporters/${id}`);
        }
      }
      showToast('Reporter removed');
    },
    [isAdmin, user, logAudit, showToast]
  );

  const saveAffiliate = useCallback(
    async (aff: AffiliateLink) => {
      const clean = sanitizeAffiliateForFirestore(aff);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'affiliate_links', clean.id), clean);
          void logAudit('SAVE_AFFILIATE', clean.title);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `affiliate_links/${clean.id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('save_affiliate', { affiliate: clean });
      }
      await syncWorkspacePatch({
        affiliateLinks: { ...workspace.affiliateLinks, [clean.id]: clean },
        deletedAffiliateIds: workspace.deletedAffiliateIds.filter((d) => d !== clean.id),
      });
      showToast(`Affiliate link "${clean.title}" saved`);
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const deleteAffiliate = useCallback(
    async (id: string) => {
      if (isAdmin) {
        try {
          await deleteDoc(doc(db, 'affiliate_links', id));
          void logAudit('DELETE_AFFILIATE', id);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `affiliate_links/${id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('delete_affiliate', { id });
      }
      const next = { ...workspace.affiliateLinks };
      delete next[id];
      await syncWorkspacePatch({
        affiliateLinks: next,
        deletedAffiliateIds: Array.from(new Set([...workspace.deletedAffiliateIds, id])),
      });
      showToast('Affiliate link deleted');
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const submitComment = useCallback(
    async (article: Article, content: string, authorName?: string): Promise<boolean> => {
      if (!user || !user.emailVerified) {
        showToast('Please sign in with Google to comment');
        return false;
      }
      const clean = content.trim();
      if (clean.length < 2) return false;
      const id = `cmt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const item: CommentItem = stripUndefined({
        id,
        articleId: article.id,
        articleTitle: article.title.slice(0, 240),
        authorUid: user.uid,
        authorName: (authorName || user.displayName || 'ALAMIVO Reader').slice(0, 80),
        content: clean.slice(0, 2000),
        status: isAdmin ? 'approved' : 'pending',
        createdAt: new Date().toISOString(),
      } as Record<string, unknown>) as unknown as CommentItem;
      try {
        await setDoc(doc(db, 'comments', id), item);
        showToast(
          isAdmin
            ? 'Comment published'
            : 'Comment submitted and awaiting newsroom moderation'
        );
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `comments/${id}`);
      }
    },
    [user, isAdmin, showToast]
  );

  const moderateComment = useCallback(
    async (id: string, status: CommentItem['status']) => {
      const target = comments.find((c) => c.id === id);
      if (isAdmin && target) {
        try {
          await setDoc(doc(db, 'comments', id), stripUndefined({ ...target, status } as Record<string, unknown>));
          void logAudit('MODERATE_COMMENT', id, status);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `comments/${id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('moderate_comment', { id, status });
      }
      await syncWorkspacePatch({
        commentStatuses: { ...workspace.commentStatuses, [id]: status },
      });
      showToast(`Comment marked ${status}`);
    },
    [comments, isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const deleteComment = useCallback(
    async (id: string) => {
      if (isAdmin) {
        try {
          await deleteDoc(doc(db, 'comments', id));
          void logAudit('DELETE_COMMENT', id);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `comments/${id}`);
        }
      } else if (staffToken) {
        await executeStaffAction('delete_comment', { id });
      }
      await syncWorkspacePatch({
        deletedCommentIds: Array.from(new Set([...workspace.deletedCommentIds, id])),
      });
      showToast('Comment removed');
    },
    [isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const saveSettings = useCallback(
    async (next: Partial<PortalSettings>) => {
      const merged = sanitizeSettingsForFirestore({ ...settings, ...next });
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'portal_settings', 'main'), merged);
          void logAudit('SAVE_SETTINGS', 'Portal Settings');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'portal_settings/main');
        }
      } else if (staffToken) {
        await executeStaffAction('save_settings', { settings: next });
      }
      await syncWorkspacePatch({
        portalSettings: { ...workspace.portalSettings, ...next },
      });
      showToast('Portal & SEO settings saved');
    },
    [settings, isAdmin, staffToken, executeStaffAction, logAudit, syncWorkspacePatch, workspace, showToast]
  );

  const addMediaAsset = useCallback(
    async (asset: MediaAsset) => {
      await syncWorkspacePatch({
        mediaLibrary: [asset, ...(workspace.mediaLibrary || []).filter((m) => m.id !== asset.id)],
      });
      showToast('Media asset added to library');
    },
    [syncWorkspacePatch, workspace.mediaLibrary, showToast]
  );

  const saveCampaign = useCallback(
    async (campaign: TrafficCampaign) => {
      const next = [
        campaign,
        ...(workspace.campaigns || []).filter((c) => c.id !== campaign.id),
      ];
      await syncWorkspacePatch({ campaigns: next });
      showToast('Marketing campaign tracked');
    },
    [syncWorkspacePatch, workspace.campaigns, showToast]
  );

  const deleteCampaign = useCallback(
    async (id: string) => {
      await syncWorkspacePatch({
        campaigns: (workspace.campaigns || []).filter((c) => c.id !== id),
      });
      showToast('Campaign deleted');
    },
    [syncWorkspacePatch, workspace.campaigns, showToast]
  );

  const addSeoSubmission = useCallback(
    async (sub: SeoSubmission) => {
      const clean = sanitizeSeoSubmissionForFirestore(sub);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'seo_submissions', clean.id), clean);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `seo_submissions/${clean.id}`);
        }
      }
      await syncWorkspacePatch({
        seoSubmissions: { ...workspace.seoSubmissions, [clean.id]: clean },
      });
    },
    [isAdmin, syncWorkspacePatch, workspace.seoSubmissions]
  );

  const deleteSeoSubmission = useCallback(
    async (id: string) => {
      if (isAdmin) {
        try {
          await deleteDoc(doc(db, 'seo_submissions', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `seo_submissions/${id}`);
        }
      }
      const next = { ...workspace.seoSubmissions };
      delete next[id];
      await syncWorkspacePatch({
        seoSubmissions: next,
        deletedSeoIds: Array.from(new Set([...workspace.deletedSeoIds, id])),
      });
    },
    [isAdmin, syncWorkspacePatch, workspace]
  );

  const toggleBookmark = useCallback(
    async (articleId: string) => {
      const next = bookmarks.includes(articleId)
        ? bookmarks.filter((b) => b !== articleId)
        : [...bookmarks, articleId];
      setBookmarks(next);
      try {
        localStorage.setItem('alamivo_bookmarks', JSON.stringify(next));
      } catch {
        // ignore
      }
      if (user && user.emailVerified) {
        try {
          await setDoc(
            doc(db, 'user_profiles', user.uid),
            {
              uid: user.uid,
              displayName: user.displayName || t.readerFallbackName,
              bookmarks: next,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );
        } catch {
          // ignore if offline
        }
      }
      showToast(next.includes(articleId) ? t.savedBookmarkToast : t.removedBookmarkToast);
    },
    [bookmarks, user, showToast, t.readerFallbackName, t.savedBookmarkToast, t.removedBookmarkToast]
  );

  const subscribeNewsletter = useCallback(
    (email: string) => {
      try {
        localStorage.setItem('alamivo_subscribed_email', email);
      } catch {
        // ignore
      }
      setIsSubscribed(true);
      showToast(t.subscribedToast);
    },
    [showToast, t.subscribedToast]
  );

  const trackArticleView = useCallback((articleId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      viewCounts: {
        ...prev.viewCounts,
        [articleId]: (prev.viewCounts[articleId] || 0) + 1,
      },
    }));
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'view', articleId }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.analytics) {
          setAnalytics(d.analytics as AnalyticsSummary);
        }
      })
      .catch(() => {});
  }, []);

  const pendingImpressionsRef = useRef(0);
  const impressionTimerRef = useRef<number | null>(null);

  const trackAdImpression = useCallback((_slotId: string) => {
    pendingImpressionsRef.current += 1;
    if (impressionTimerRef.current !== null) return;
    impressionTimerRef.current = window.setTimeout(() => {
      const count = pendingImpressionsRef.current;
      pendingImpressionsRef.current = 0;
      impressionTimerRef.current = null;
      if (count <= 0) return;
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'ad_impression', count }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.analytics) {
            setAnalytics(d.analytics as AnalyticsSummary);
          }
        })
        .catch(() => {});
    }, 1200);
  }, []);

  const trackAdClick = useCallback(async (slotId: string) => {
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'ad_click', slotId }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.analytics) {
          setAnalytics(d.analytics as AnalyticsSummary);
        }
      })
      .catch(() => {});
  }, []);

  const trackAffiliateClick = useCallback(async (affiliateId: string) => {
    fetch('/api/workspace/affiliate-click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ affiliateId }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.affiliate) {
          setWorkspace((prev) => ({
            ...prev,
            affiliateLinks: {
              ...prev.affiliateLinks,
              [affiliateId]: d.affiliate as AffiliateLink,
            },
          }));
        }
      })
      .catch(() => {});
  }, []);

  const value: NewsContextValue = {
    darkMode,
    toggleDarkMode,
    language,
    setLanguage,
    prefetchLanguageBundle,
    langMeta,
    languages: TOP_LANGUAGES,
    t,
    fmtNum,
    fmtDigits,
    isTranslating,
    route,
    routeParam,
    navigate,
    articles,
    allArticles,
    categories,
    breakingNews,
    adSlots,
    homepageSections,
    reporters,
    affiliateLinks,
    comments,
    seoSubmissions,
    auditLogs,
    mediaLibrary,
    campaigns,
    analytics,
    settings,
    workspaceLoaded,
    user,
    authReady,
    isAdmin,
    authError,
    staffUser,
    staffToken,
    staffAccounts,
    staffLoading,
    bookmarks,
    isSubscribed,
    toastMessage,
    showToast,
    signInWithGoogle,
    signOutUser,
    staffLogin,
    staffLogout,
    hasStaffTabAccess,
    executeStaffAction,
    toggleBookmark,
    subscribeNewsletter,
    trackArticleView,
    trackAdClick,
    trackAdImpression,
    trackAffiliateClick,
    saveArticle,
    persistArticleTranslationBundle,
    deleteArticle,
    saveBreakingNews,
    deleteBreakingNews,
    saveCategory,
    deleteCategory,
    saveAdSlot,
    toggleAllAds,
    saveHomepageSection,
    saveReporter,
    deleteReporter,
    saveAffiliate,
    deleteAffiliate,
    submitComment,
    moderateComment,
    deleteComment,
    saveSettings,
    addMediaAsset,
    saveCampaign,
    deleteCampaign,
    addSeoSubmission,
    deleteSeoSubmission,
    logAudit,
    refreshWorkspace,
  };

  return <NewsContext.Provider value={value}>{children}</NewsContext.Provider>;
}

export function useNews(): NewsContextValue {
  const ctx = useContext(NewsContext);
  if (!ctx) throw new Error('useNews must be used inside NewsProvider');
  return ctx;
}

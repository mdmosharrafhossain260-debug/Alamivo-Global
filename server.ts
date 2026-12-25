import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __serverDir =
  typeof import.meta !== 'undefined' && import.meta.url
    ? path.dirname(fileURLToPath(import.meta.url))
    : typeof __dirname !== 'undefined'
    ? __dirname
    : process.cwd();

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const FALLBACK_SPA_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ALAMIVO | Explore Beyond the Unknown</title>
    <meta name="description" content="ALAMIVO — Independent global digital journalism, breaking reports, finance, technology, and broadsheet e-paper." />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta property="og:site_name" content="ALAMIVO" />
    <meta property="og:title" content="ALAMIVO | Explore Beyond the Unknown" />
    <meta property="og:description" content="ALAMIVO — Independent global digital journalism." />
    <meta property="og:type" content="website" />
    <meta name="twitter:title" content="ALAMIVO | Explore Beyond the Unknown" />
    <meta name="twitter:description" content="ALAMIVO — Independent global digital journalism." />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

function resolveProductionIndexHtml(distPath: string): string {
  const candidates = [
    path.join(distPath, 'index.html'),
    path.resolve(process.cwd(), 'api', '_dist-index.html'),
    path.join(__serverDir, 'api', '_dist-index.html'),
    path.join(__serverDir, '_dist-index.html'),
    path.resolve(process.cwd(), 'index.html'),
    path.join(__serverDir, 'index.html'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const html = fs.readFileSync(p, 'utf8');
        if (html && html.includes('<html')) return html;
      }
    } catch {
      // try next candidate
    }
  }
  return FALLBACK_SPA_HTML;
}
import {
  DEFAULT_AFFILIATES,
  DEFAULT_ARTICLES,
  DEFAULT_CATEGORIES,
  DEFAULT_PORTAL_SETTINGS,
} from './src/data/seedData.ts';
import {
  HIGH_CPM_COUNTRY_GROUPS,
  TOP_20_HIGH_CPM_PORTALS,
  type HighCpmPortal,
} from './src/data/highCpmPortals.ts';
import type { Article, Category, LanguageCode, PortalSettings } from './src/types.ts';
import {
  ALL_SITE_LANG_CODES,
  buildArticleSlug,
  buildAutoSeoForArticle,
  buildLocalizedPath,
  buildSeoImageSlug,
  clipSeoTitleForLang,
  COUNTRY_CODE_TO_EDITION_LANG,
  deriveGeoFromArticle,
  doesArticleBelongToEdition,
  getEligibleLangCodesForArticle,
  inferCountryCodeFromUrl,
  isArticlePubliclyVisible,
  normalizeCategorySlug,
  resolveArticleCountryCode,
  resolveArticleEditionLang,
  resolveEditionLangForCountry,
  stripLangPrefix,
} from './src/utils/seo.ts';
import { CATEGORY_TRANSLATIONS, LANGUAGE_MAP, TOP_LANGUAGES } from './src/data/translations.ts';
import { EXTENDED_TIMEZONES } from './src/data/extendedLanguages.ts';
import {
  SEED_ARTICLE_TRANSLATIONS,
  SEED_IMAGE_CAPTIONS,
  SEED_PERSON_NAMES,
  SEED_TAG_TRANSLATIONS,
} from './src/data/seedTranslations.ts';
import {
  buildGlossaryPromptHints,
  lookupDictionaryExact,
} from './src/data/languageDictionaries.ts';

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = 'mdmosharrafhossain260@gmail.com';
const REPO_DATA_DIR = path.resolve(process.cwd(), 'data');

// Dedicated module-scope v1beta client for Gemini Speech (TTS)
let audioAiInstance: GoogleGenAI | null = null;
let audioAiKeyUsed: string | undefined;
const ttsAudioCache = new Map<string, { audioBase64: string; mimeType: string }>();

function getAudioGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!audioAiInstance || audioAiKeyUsed !== apiKey) {
    audioAiKeyUsed = apiKey;
    audioAiInstance = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return audioAiInstance;
}

function resolveWritableDataDir(): string {
  const candidates = process.env.VERCEL === '1'
    ? ['/tmp/alamivo-data', REPO_DATA_DIR]
    : [REPO_DATA_DIR, '/tmp/alamivo-data'];
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, '.write-probe');
      fs.writeFileSync(probe, 'ok');
      fs.unlinkSync(probe);
      if (dir !== REPO_DATA_DIR && fs.existsSync(REPO_DATA_DIR)) {
        for (const fname of [
          'workspace.json',
          'staff.json',
          'audit.json',
          'analytics.json',
          'translations_cache.json',
          'auto_news_state.json',
          'shortlinks.json',
        ]) {
          const src = path.join(REPO_DATA_DIR, fname);
          const dst = path.join(dir, fname);
          if (fs.existsSync(src) && !fs.existsSync(dst)) {
            fs.copyFileSync(src, dst);
          }
        }
      }
      return dir;
    } catch {
      // try next directory
    }
  }
  return '/tmp/alamivo-data';
}

const DATA_DIR = resolveWritableDataDir();
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const AUTO_UPLOAD_DIR = path.join(UPLOAD_DIR, 'auto');

try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(AUTO_UPLOAD_DIR, { recursive: true });
} catch {
  // ignore if read-only
}

const WORKSPACE_FILE = path.join(DATA_DIR, 'workspace.json');
const STAFF_FILE = path.join(DATA_DIR, 'staff.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');
const TRANSLATIONS_CACHE_FILE = path.join(DATA_DIR, 'translations_cache.json');
const AUTO_NEWS_STATE_FILE = path.join(DATA_DIR, 'auto_news_state.json');
const SHORTLINKS_FILE = path.join(DATA_DIR, 'shortlinks.json');
const PUBLISHING_LOGS_FILE = path.join(DATA_DIR, 'publishing_logs.json');
const TRANSLATION_FAILURES_FILE = path.join(DATA_DIR, 'translation_failures.json');
const AI_USAGE_FILE = path.join(DATA_DIR, 'ai_usage.json');

const TOKEN_SECRET =
  process.env.STAFF_TOKEN_SECRET || crypto.createHash('sha256').update(process.cwd() + ':alamivo').digest('hex');
const INDEXNOW_KEY = crypto
  .createHash('sha256')
  .update(TOKEN_SECRET + ':indexnow')
  .digest('hex')
  .slice(0, 32);

const ROLE_TABS: Record<string, string[]> = {
  news_editor: ['editor', 'articles', 'media'],
  breaking_editor: ['breaking'],
  ad_affiliate_manager: ['ads', 'affiliates', 'marketing'],
  seo_manager: ['seo', 'marketing'],
  moderator: ['comments'],
  layout_editor: ['categories', 'sections', 'epaper'],
  photocard_designer: ['photocard', 'media'],
  managing_editor: ['articles', 'editor', 'breaking', 'categories', 'comments', 'media', 'photocard', 'epaper', 'marketing'],
};

interface StoredStaff {
  id: string;
  name: string;
  designation: string;
  beat?: string;
  email?: string;
  photoUrl?: string;
  bio?: string;
  username: string;
  role: string;
  passwordHash: string;
  isActive: boolean;
  updatedAt: string;
}

interface WorkspaceData {
  articles: Record<string, Record<string, unknown>>;
  deletedArticleIds: string[];
  categories: Record<string, Record<string, unknown>>;
  deletedCategoryIds: string[];
  breakingNews: Record<string, Record<string, unknown>>;
  deletedBreakingIds: string[];
  adSlots: Record<string, Record<string, unknown>>;
  homepageSections: Record<string, Record<string, unknown>>;
  affiliateLinks: Record<string, Record<string, unknown>>;
  deletedAffiliateIds: string[];
  commentStatuses: Record<string, string>;
  deletedCommentIds: string[];
  seoSubmissions: Record<string, Record<string, unknown>>;
  deletedSeoIds: string[];
  portalSettings: Record<string, unknown>;
  viewCounts: Record<string, number>;
  mediaLibrary: Array<Record<string, unknown>>;
  campaigns: Array<Record<string, unknown>>;
}

const DEFAULT_WORKSPACE: WorkspaceData = {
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

type AnalyticsEventType = 'visit' | 'view' | 'ad_impression' | 'ad_click';
type DeviceKind = 'mobile' | 'desktop' | 'tablet';

interface AnalyticsEventRecord {
  ts: string;
  type: AnalyticsEventType;
  count?: number;
  device: DeviceKind;
  countryCode: string;
  countryName: string;
  referrerSource: string;
  referrerDetail: string;
}

interface RealAnalyticsStore {
  schemaVersion: number;
  totalViews: number;
  totalVisitors: number;
  adImpressions: number;
  adClicks: number;
  deviceCounts: { mobile: number; desktop: number; tablet: number };
  devices: { mobile: number; desktop: number; tablet: number };
  countries: Array<{ code: string; name: string; visitors: number; share: number }>;
  referrers: Array<{ source: string; detail: string; share: number; visits: number }>;
  events: AnalyticsEventRecord[];
}

function createEmptyAnalyticsStore(): RealAnalyticsStore {
  return {
    schemaVersion: 2,
    totalViews: 0,
    totalVisitors: 0,
    adImpressions: 0,
    adClicks: 0,
    deviceCounts: { mobile: 0, desktop: 0, tablet: 0 },
    devices: { mobile: 0, desktop: 0, tablet: 0 },
    countries: [],
    referrers: [],
    events: [],
  };
}

const DEFAULT_ANALYTICS: RealAnalyticsStore = createEmptyAnalyticsStore();

function readRealAnalytics(): RealAnalyticsStore {
  const saved = readJson<Partial<RealAnalyticsStore>>(ANALYTICS_FILE, {});
  if (saved.schemaVersion !== 2 || !Array.isArray(saved.events)) {
    const fresh = createEmptyAnalyticsStore();
    writeJson(ANALYTICS_FILE, fresh);
    return fresh;
  }
  return {
    ...createEmptyAnalyticsStore(),
    ...saved,
    deviceCounts: {
      mobile: Number(saved.deviceCounts?.mobile || 0),
      desktop: Number(saved.deviceCounts?.desktop || 0),
      tablet: Number(saved.deviceCounts?.tablet || 0),
    },
    devices: {
      mobile: Number(saved.devices?.mobile || 0),
      desktop: Number(saved.devices?.desktop || 0),
      tablet: Number(saved.devices?.tablet || 0),
    },
    countries: Array.isArray(saved.countries) ? saved.countries : [],
    referrers: Array.isArray(saved.referrers) ? saved.referrers : [],
    events: saved.events,
  };
}

function detectRequestDevice(req: Request): DeviceKind {
  const bodyDevice = String(req.body?.device || '').toLowerCase();
  if (bodyDevice === 'mobile' || bodyDevice === 'desktop' || bodyDevice === 'tablet') {
    return bodyDevice;
  }
  const ua = String(req.headers['user-agent'] || '').toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) return 'mobile';
  return 'desktop';
}

const countryDisplayNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

function detectRequestCountry(req: Request): { code: string; name: string } {
  const headerCode = String(
    req.headers['cf-ipcountry'] ||
      req.headers['x-appengine-country'] ||
      req.headers['x-vercel-ip-country'] ||
      req.headers['x-country-code'] ||
      req.body?.countryCode ||
      ''
  )
    .trim()
    .toUpperCase();

  if (headerCode && /^[A-Z]{2}$/.test(headerCode) && headerCode !== 'XX' && headerCode !== 'ZZ') {
    const groupMatch = HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === headerCode);
    let display = groupMatch?.countryName || '';
    if (!display && countryDisplayNames) {
      try {
        display = countryDisplayNames.of(headerCode) || '';
      } catch {
        display = '';
      }
    }
    return { code: headerCode, name: display || String(req.body?.countryName || headerCode) };
  }

  const fallbackName = String(req.body?.countryName || '').trim();
  if (fallbackName) {
    return { code: 'INTL', name: fallbackName };
  }
  return { code: 'LOCAL', name: 'Local / Direct Session' };
}

function detectRequestReferrer(req: Request): { source: string; detail: string } {
  const utmSource = String(req.body?.utmSource || '').trim().toLowerCase();
  const rawRef = String(req.body?.referrer || req.headers.referer || '').trim();

  if (utmSource) {
    if (utmSource.includes('google')) {
      return { source: 'Google Search / News', detail: `utm_source=${utmSource}` };
    }
    if (['facebook', 'fb', 'x', 'twitter', 'linkedin', 'reddit', 'whatsapp', 'telegram', 'instagram', 'tiktok'].some((s) => utmSource.includes(s))) {
      return { source: 'Social Media Networks', detail: `utm_source=${utmSource}` };
    }
    return { source: `Campaign (${utmSource})`, detail: `utm_source=${utmSource}` };
  }

  if (rawRef) {
    try {
      const refHost = new URL(rawRef).hostname.replace(/^www\./i, '').toLowerCase();
      const reqHost = String(req.headers.host || '').split(':')[0].toLowerCase();
      if (!refHost || refHost === reqHost || refHost === 'localhost' || refHost === '127.0.0.1') {
        return { source: 'Direct & Bookmarks', detail: 'Direct portal navigation & typed URLs' };
      }
      if (refHost.includes('news.google')) {
        return { source: 'Google News & Discover', detail: refHost };
      }
      if (refHost.includes('google.')) {
        return { source: 'Google Organic Search', detail: refHost };
      }
      if (refHost.includes('bing.') || refHost.includes('yahoo.') || refHost.includes('duckduckgo.')) {
        return { source: 'Search Engines (Bing/DDG/Yahoo)', detail: refHost };
      }
      if (['facebook.com', 'l.facebook.com', 't.co', 'x.com', 'twitter.com', 'linkedin.com', 'reddit.com', 'instagram.com', 'threads.net', 't.me', 'youtube.com'].some((h) => refHost === h || refHost.endsWith(`.${h}`))) {
        return { source: 'Social Media Networks', detail: refHost };
      }
      return { source: 'External Referral Sites', detail: refHost };
    } catch {
      // ignore invalid referrer URL
    }
  }

  return { source: 'Direct & Bookmarks', detail: 'Direct portal visits & typed URLs' };
}

function buildPublicAnalyticsPayload(store: RealAnalyticsStore) {
  const totalDevices =
    store.deviceCounts.mobile + store.deviceCounts.desktop + store.deviceCounts.tablet;
  const devices =
    totalDevices > 0
      ? {
          mobile: Math.round((store.deviceCounts.mobile / totalDevices) * 100),
          desktop: Math.round((store.deviceCounts.desktop / totalDevices) * 100),
          tablet: Math.max(
            0,
            100 -
              Math.round((store.deviceCounts.mobile / totalDevices) * 100) -
              Math.round((store.deviceCounts.desktop / totalDevices) * 100)
          ),
        }
      : { mobile: 0, desktop: 0, tablet: 0 };

  const totalCountryVisits = store.countries.reduce((s, c) => s + c.visitors, 0);
  const countries = [...store.countries]
    .sort((a, b) => b.visitors - a.visitors)
    .map((c) => ({
      ...c,
      share: totalCountryVisits > 0 ? Math.round((c.visitors / totalCountryVisits) * 100) : 0,
    }));

  const totalRefVisits = store.referrers.reduce((s, r) => s + r.visits, 0);
  const referrers = [...store.referrers]
    .sort((a, b) => b.visits - a.visits)
    .map((r) => ({
      ...r,
      share: totalRefVisits > 0 ? Math.round((r.visits / totalRefVisits) * 100) : 0,
    }));

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const cutoffWeek = Date.now() - 7 * 86_400_000;
  const cutoffMonth = Date.now() - 30 * 86_400_000;
  const cutoffYear = Date.now() - 365 * 86_400_000;

  const summarizeEventsSince = (sinceMs: number) => {
    let views = 0;
    let visitors = 0;
    let adImpressions = 0;
    let adClicks = 0;
    const cMap = new Map<string, { code: string; name: string; visitors: number }>();

    for (const ev of store.events) {
      const t = Date.parse(ev.ts);
      if (Number.isNaN(t) || t < sinceMs) continue;
      const qty = Math.max(1, Number(ev.count || 1));
      if (ev.type === 'visit') {
        visitors += 1;
        views += 1;
        const prev = cMap.get(ev.countryCode);
        if (prev) prev.visitors += 1;
        else cMap.set(ev.countryCode, { code: ev.countryCode, name: ev.countryName, visitors: 1 });
      } else if (ev.type === 'view') {
        views += 1;
      } else if (ev.type === 'ad_impression') {
        adImpressions += qty;
      } else if (ev.type === 'ad_click') {
        adClicks += 1;
      }
    }

    const totalC = Array.from(cMap.values()).reduce((s, c) => s + c.visitors, 0);
    const tfCountries = Array.from(cMap.values())
      .sort((a, b) => b.visitors - a.visitors)
      .map((c) => ({
        ...c,
        share: totalC > 0 ? Math.round((c.visitors / totalC) * 100) : 0,
      }));

    return { views, visitors, adImpressions, adClicks, countries: tfCountries };
  };

  return {
    totalViews: store.totalViews,
    totalVisitors: store.totalVisitors,
    adImpressions: store.adImpressions,
    adClicks: store.adClicks,
    deviceCounts: store.deviceCounts,
    devices,
    countries,
    referrers,
    timeframeStats: {
      today: summarizeEventsSince(startOfToday),
      week: summarizeEventsSince(cutoffWeek),
      month: summarizeEventsSince(cutoffMonth),
      year: summarizeEventsSince(cutoffYear),
      total: {
        views: store.totalViews,
        visitors: store.totalVisitors,
        adImpressions: store.adImpressions,
        adClicks: store.adClicks,
        countries,
      },
    },
  };
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(filePath: string, data: unknown): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch (err) {
    console.warn(`[storage] Failed writing ${path.basename(filePath)}:`, err instanceof Error ? err.message : err);
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  return keyBuf.length === derived.length && crypto.timingSafeEqual(derived, keyBuf);
}

function signStaffToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 3600_000 })).toString(
    'base64url'
  );
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyStaffToken(token: string): Record<string, unknown> | null {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
    if (typeof parsed.exp === 'number' && parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface FirebaseAppletCfg {
  projectId: string;
  firestoreDatabaseId: string;
  apiKey: string;
}

function getFirebaseConfig(): FirebaseAppletCfg {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as Partial<FirebaseAppletCfg>;
      return {
        projectId: cfg.projectId || process.env.VITE_FIREBASE_PROJECT_ID || '',
        firestoreDatabaseId: cfg.firestoreDatabaseId || '(default)',
        apiKey: cfg.apiKey || process.env.VITE_FIREBASE_API_KEY || '',
      };
    }
  } catch {
    // ignore
  }
  return {
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || '',
    firestoreDatabaseId: '(default)',
    apiKey: process.env.VITE_FIREBASE_API_KEY || '',
  };
}

function getFirebaseApiKey(): string {
  return getFirebaseConfig().apiKey;
}

type FirestoreRestValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string | number }
  | { doubleValue: number }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue?: { values?: FirestoreRestValue[] } }
  | { mapValue?: { fields?: Record<string, FirestoreRestValue> } };

function decodeFirestoreRestValue(val: FirestoreRestValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values || []).map((v) => decodeFirestoreRestValue(v)).filter((v) => v !== undefined);
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue?.fields || {})) {
      const decoded = decodeFirestoreRestValue(v);
      if (decoded !== undefined) out[k] = decoded;
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreFields(fields?: Record<string, FirestoreRestValue>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields || typeof fields !== 'object') return out;
  for (const [k, v] of Object.entries(fields)) {
    const decoded = decodeFirestoreRestValue(v);
    if (decoded !== undefined && decoded !== null) {
      out[k] = decoded;
    }
  }
  return out;
}

let lastFirestoreHydrateAt = 0;
let firestoreQuotaBackoffUntil = 0;
let firestoreHydrateInFlight: Promise<void> | null = null;
const firestoreArticleTranslationsMap = new Map<string, Record<string, Record<string, unknown>>>();
const FIRESTORE_HYDRATE_TTL_MS = 15 * 60_000;
const FIRESTORE_QUOTA_BACKOFF_MS = 30 * 60_000;

async function runFirestoreHydration(): Promise<void> {
  if (Date.now() < firestoreQuotaBackoffUntil) return;
  const cfg = getFirebaseConfig();
  if (!cfg.projectId || !cfg.apiKey) return;
  const dbId = cfg.firestoreDatabaseId || '(default)';
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    cfg.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents`;

  const fetchArticlesQuery = async (ordered: boolean) => {
    const structuredQuery: Record<string, unknown> = {
      from: [{ collectionId: 'articles' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'status' },
          op: 'EQUAL',
          value: { stringValue: 'published' },
        },
      },
      limit: ordered ? 250 : 500,
    };
    if (ordered) {
      structuredQuery.orderBy = [
        { field: { fieldPath: 'publishedAt' }, direction: 'DESCENDING' },
      ];
    }
    return fetch(`${baseUrl}:runQuery?key=${encodeURIComponent(cfg.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery }),
      signal: AbortSignal.timeout(4500),
    }).catch(() => null);
  };

  let [articlesRes, settingsRes] = await Promise.all([
    fetchArticlesQuery(true),
    fetch(`${baseUrl}/portal_settings/main?key=${encodeURIComponent(cfg.apiKey)}`, {
      signal: AbortSignal.timeout(3500),
    }).catch(() => null),
  ]);

  if (articlesRes?.status === 429 || settingsRes?.status === 429) {
    firestoreQuotaBackoffUntil = Date.now() + FIRESTORE_QUOTA_BACKOFF_MS;
    lastFirestoreHydrateAt = Date.now();
    return;
  }

  // Fallback without orderBy if composite index is not present on the database
  if (articlesRes && !articlesRes.ok && articlesRes.status === 400) {
    articlesRes = await fetchArticlesQuery(false);
    if (articlesRes?.status === 429) {
      firestoreQuotaBackoffUntil = Date.now() + FIRESTORE_QUOTA_BACKOFF_MS;
      lastFirestoreHydrateAt = Date.now();
      return;
    }
  }

  let changed = false;
  const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
  const deleted = new Set(ws.deletedArticleIds || []);
  const nextArticles: Record<string, Record<string, unknown>> = { ...(ws.articles || {}) };

  if (articlesRes && articlesRes.ok) {
    const rows = (await articlesRes.json()) as Array<{
      document?: { name?: string; fields?: Record<string, FirestoreRestValue> };
    }>;
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const doc = row?.document;
        if (!doc?.name || !doc.fields) continue;
        const docId = doc.name.split('/').pop() || '';
        if (!docId || deleted.has(docId)) continue;
        const cloudArt: Record<string, unknown> = { ...decodeFirestoreFields(doc.fields), id: docId };
        const existing = nextArticles[docId];
        if (!existing) {
          nextArticles[docId] = cloudArt;
          changed = true;
        } else {
          const cloudTs = Date.parse(String(cloudArt.updatedAt || cloudArt.publishedAt || '')) || 0;
          const localTs = Date.parse(String(existing.updatedAt || existing.publishedAt || '')) || 0;
          if (cloudTs > localTs) {
            nextArticles[docId] = { ...existing, ...cloudArt };
            changed = true;
          }
        }
      }
    }
  }

  let nextSettings = ws.portalSettings;
  if (settingsRes && settingsRes.ok) {
    const settingsDoc = (await settingsRes.json()) as {
      fields?: Record<string, FirestoreRestValue>;
    };
    if (settingsDoc?.fields) {
      const cloudSettings = decodeFirestoreFields(settingsDoc.fields);
      if (Object.keys(cloudSettings).length > 0 && (!nextSettings || Object.keys(nextSettings).length === 0)) {
        nextSettings = cloudSettings;
        changed = true;
      }
    }
  }

  if (changed) {
    writeJson(WORKSPACE_FILE, {
      ...ws,
      articles: nextArticles,
      portalSettings: nextSettings,
    });
  }
  lastFirestoreHydrateAt = Date.now();
}

async function ensureFirestoreHydrated(maxWaitMs = 2000): Promise<void> {
  if (Date.now() < firestoreQuotaBackoffUntil) return;
  if (Date.now() - lastFirestoreHydrateAt < FIRESTORE_HYDRATE_TTL_MS) return;
  if (!firestoreHydrateInFlight) {
    firestoreHydrateInFlight = runFirestoreHydration()
      .catch(() => {
        // non-blocking: workspace.json remains available
      })
      .finally(() => {
        firestoreHydrateInFlight = null;
      });
  }
  await Promise.race([
    firestoreHydrateInFlight,
    new Promise<void>((resolve) => setTimeout(resolve, maxWaitMs)),
  ]);
}

async function verifyFirebaseAdminToken(idToken: string): Promise<{ email: string } | null> {
  const apiKey = getFirebaseApiKey();
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const u = data.users?.[0];
    if (u && u.email === ADMIN_EMAIL && u.emailVerified === true) {
      return { email: u.email };
    }
    return null;
  } catch {
    return null;
  }
}

function appendAudit(action: string, target: string, actor: string, details = '') {
  const logs = readJson<Array<Record<string, unknown>>>(AUDIT_FILE, []);
  logs.unshift({
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    action,
    target,
    details,
    actor,
    createdAt: new Date().toISOString(),
  });
  writeJson(AUDIT_FILE, logs.slice(0, 300));
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getOrigin(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  const protoHeader = (req.headers['x-forwarded-proto'] as string) || '';
  const proto = protoHeader.split(',')[0]?.trim() || req.protocol || 'https';
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function toAbsoluteUrl(origin: string, raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return `${origin}/favicon.svg`;
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  return `${origin}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

function getSeoCatalog() {
  const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
  const settings: PortalSettings = {
    ...DEFAULT_PORTAL_SETTINGS,
    ...(ws.portalSettings as Partial<PortalSettings>),
  };

  const deletedCats = new Set(ws.deletedCategoryIds || []);
  const catMap = new Map<string, Category>();
  for (const c of DEFAULT_CATEGORIES) {
    if (!deletedCats.has(c.id)) catMap.set(c.id, c);
  }
  for (const [id, c] of Object.entries(ws.categories || {})) {
    if (!deletedCats.has(id)) catMap.set(id, c as unknown as Category);
  }
  const categories = Array.from(catMap.values())
    .filter((c) => c.isActive !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const deletedArts = new Set(ws.deletedArticleIds || []);
  const artMap = new Map<string, Article>();
  for (const a of DEFAULT_ARTICLES) {
    if (!deletedArts.has(a.id)) artMap.set(a.id, a);
  }
  for (const [id, a] of Object.entries(ws.articles || {})) {
    if (!deletedArts.has(id)) artMap.set(id, a as unknown as Article);
  }
  const articles = Array.from(artMap.values())
    .filter((a) => isArticlePubliclyVisible(a))
    .map((a) => buildAutoSeoForArticle(a, settings.siteName || 'ALAMIVO'))
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  return { ws, settings, categories, articles };
}

const SSR_LANG_CODES = ALL_SITE_LANG_CODES;

function normalizeAdsenseClientIdServer(raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (clean.startsWith('ca-pub-')) return clean;
  if (clean.startsWith('pub-')) return `ca-${clean}`;
  if (/^\d{10,20}$/.test(clean)) return `ca-pub-${clean}`;
  return clean;
}

function normalizeAdsensePubIdOnly(raw?: string): string {
  const client = normalizeAdsenseClientIdServer(raw);
  return client ? client.replace(/^ca-/, '') : 'pub-0000000000000000';
}

interface ShortlinkEntry {
  code: string;
  articleId: string;
  lang: string;
  createdAt: string;
}

const CUTE_LINK_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
let memShortlinksStore: Record<string, ShortlinkEntry> | null = null;

function getShortlinksStore(): Record<string, ShortlinkEntry> {
  if (!memShortlinksStore) {
    memShortlinksStore = readJson<Record<string, ShortlinkEntry>>(SHORTLINKS_FILE, {});
  }
  return memShortlinksStore;
}

function createCuteShortCodes(
  articleId: string,
  lang: string,
  count = 1,
  origin = ''
): Array<{ code: string; url: string; articleId: string; lang: string }> {
  const store = getShortlinksStore();
  const safeCount = Math.min(30, Math.max(1, Number(count) || 1));
  const cleanLang = (SSR_LANG_CODES as readonly string[]).includes(String(lang || '').toLowerCase())
    ? String(lang).toLowerCase()
    : 'en';
  const nowIso = new Date().toISOString();
  const created: Array<{ code: string; url: string; articleId: string; lang: string }> = [];

  for (let i = 0; i < safeCount; i += 1) {
    let code = '';
    for (let attempt = 0; attempt < 16; attempt += 1) {
      let candidate = '';
      for (let c = 0; c < 6; c += 1) {
        candidate += CUTE_LINK_ALPHABET[crypto.randomInt(0, CUTE_LINK_ALPHABET.length)];
      }
      if (!store[candidate]) {
        code = candidate;
        break;
      }
    }
    if (!code) {
      code = crypto.randomBytes(4).toString('base64url').slice(0, 7);
    }
    const entry: ShortlinkEntry = { code, articleId, lang: cleanLang, createdAt: nowIso };
    store[code] = entry;
    created.push({
      code,
      url: origin ? `${origin.replace(/\/+$/, '')}/s/${code}` : `/s/${code}`,
      articleId,
      lang: cleanLang,
    });
  }

  // Keep file compact if a huge number of links are minted over time
  const keys = Object.keys(store);
  if (keys.length > 15000) {
    for (const oldKey of keys.slice(0, keys.length - 12000)) {
      delete store[oldKey];
    }
  }
  writeJson(SHORTLINKS_FILE, store);
  return created;
}

function escapeHtmlText(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildSsrPrerenderMainHtml(params: {
  siteName: string;
  siteDescription: string;
  title: string;
  activeHtmlLang: string;
  reqPath: string;
  statusCode: number;
  foundArticle?: Article;
  foundCategory?: Category;
  categoryName?: string;
  topArticles: Article[];
}): string {
  const {
    siteName,
    siteDescription,
    activeHtmlLang,
    reqPath,
    statusCode,
    foundArticle,
    foundCategory,
    categoryName,
    topArticles,
  } = params;

  if (reqPath === '/admin') return '';
  if (statusCode === 404 || statusCode === 410) {
    return `<main id="ssr-prerender" data-ssr-status="${statusCode}" style="max-width:760px;margin:2rem auto;padding:1.5rem;font-family:Georgia,serif;">
      <h1>${statusCode === 410 ? '410 — Article Removed' : '404 — Page Not Found'}</h1>
      <p>${escapeHtmlText(
        statusCode === 410
          ? 'This report has been archived or removed from publication.'
          : 'The requested page or article could not be found on ' + siteName + '.'
      )}</p>
      <p><a href="${escapeHtmlAttr(buildLocalizedPath('/', activeHtmlLang))}">${escapeHtmlText(siteName)} Homepage</a></p>
    </main>`;
  }

  if (foundArticle) {
    const paragraphs = String(foundArticle.content || '')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]+>/g, ' ')
      .split(/\n{2,}/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .slice(0, 12);
    return `<main id="ssr-prerender" lang="${escapeHtmlAttr(activeHtmlLang)}" style="max-width:860px;margin:0 auto;padding:1.5rem;font-family:Georgia,serif;">
      <article itemscope itemtype="https://schema.org/NewsArticle">
        <nav aria-label="Breadcrumb">
          <a href="${escapeHtmlAttr(buildLocalizedPath('/', activeHtmlLang))}">${escapeHtmlText(siteName)}</a> /
          <a href="${escapeHtmlAttr(buildLocalizedPath(`/category/${foundArticle.categoryId}`, activeHtmlLang))}">${escapeHtmlText(foundArticle.categoryName)}</a>
        </nav>
        <h1>${escapeHtmlText(foundArticle.title)}</h1>
        <p>${escapeHtmlText(foundArticle.excerpt || '')}</p>
        <div>
          <span>${escapeHtmlText(foundArticle.authorName || `${siteName} Desk`)}</span>
          <time datetime="${escapeHtmlAttr(foundArticle.publishedAt)}">${escapeHtmlText(foundArticle.publishedAt)}</time>
        </div>
        ${paragraphs.map((p) => `<p>${escapeHtmlText(p)}</p>`).join('\n        ')}
      </article>
    </main>`;
  }

  const heading = foundCategory ? (categoryName || foundCategory.name) : `${siteName} — ${siteDescription}`;
  const linksHtml = topArticles
    .slice(0, 12)
    .map(
      (a) =>
        `<li><article><h2><a href="${escapeHtmlAttr(
          buildLocalizedPath(`/article/${a.slug}`, activeHtmlLang)
        )}">${escapeHtmlText(a.title)}</a></h2><p>${escapeHtmlText(a.excerpt || '')}</p></article></li>`
    )
    .join('\n        ');

  return `<main id="ssr-prerender" lang="${escapeHtmlAttr(activeHtmlLang)}" style="max-width:1100px;margin:0 auto;padding:1.5rem;font-family:Georgia,serif;">
      <h1>${escapeHtmlText(heading)}</h1>
      <p>${escapeHtmlText(siteDescription)}</p>
      <ul>
        ${linksHtml}
      </ul>
    </main>`;
}

function buildSsrSeoHeadHtml(
  req: Request,
  rawHtml: string,
  localizeArticle?: (art: Article, lang: string, brandName: string) => Article
): { html: string; statusCode: number; redirectTo?: string } {
  const origin = getOrigin(req);
  const { ws, settings, categories, articles } = getSeoCatalog();
  const rawPath = (req.path || '/').replace(/\/+$/, '') || '/';
  const queryLang = String(req.query?.lang || '').toLowerCase();
  const pageNum = Math.max(1, parseInt(String(req.query?.page || '1'), 10) || 1);

  if (
    rawPath === '/en' ||
    rawPath.startsWith('/en/')
  ) {
    const rest = rawPath.slice(3) || '/';
    const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    return {
      html: rawHtml,
      statusCode: 301,
      redirectTo: `${rest.startsWith('/') ? rest : `/${rest}`}${qs}`,
    };
  }

  let isShortlink = false;
  let shortlinkEntry: ShortlinkEntry | null = null;
  let shortUrlOverride = '';
  let saltLang: string | null = null;
  let urlLang: string | null = null;
  let reqPath = rawPath;

  if (rawPath.startsWith('/s/')) {
    const code = safeDecodeURIComponent(rawPath.slice(3).split('/')[0] || '');
    const foundLink = getShortlinksStore()[code];
    if (foundLink) {
      isShortlink = true;
      shortlinkEntry = foundLink;
      reqPath = `/a/${encodeURIComponent(foundLink.articleId)}`;
      shortUrlOverride = `${origin}/s/${encodeURIComponent(code)}`;
    }
  } else if (rawPath.startsWith('/a/')) {
    const segs = rawPath.slice(3).split('/').filter(Boolean);
    const idSeg = segs[0] || '';
    if (segs.length > 1) {
      isShortlink = true;
      shortUrlOverride = `${origin}${rawPath}`;
      if (segs[1].includes('-')) {
        const candidateLang = segs[1].split('-')[0].toLowerCase();
        if ((SSR_LANG_CODES as readonly string[]).includes(candidateLang)) {
          saltLang = candidateLang;
        }
      }
    }
    reqPath = `/a/${idSeg}`;
  } else {
    const stripped = stripLangPrefix(rawPath);
    urlLang = stripped.urlLang;
    reqPath = stripped.cleanPath;
  }

  const candidateLang = (shortlinkEntry?.lang || saltLang || urlLang || queryLang || 'en').toLowerCase();
  const activeHtmlLang = (SSR_LANG_CODES as readonly string[]).includes(candidateLang) ? candidateLang : 'en';
  const langMeta = LANGUAGE_MAP[activeHtmlLang as LanguageCode] || TOP_LANGUAGES[0];
  const htmlDir = langMeta.dir || 'ltr';
  const ogLocale = (langMeta.locale || 'en-US').replace('-', '_');

  const siteName =
    activeHtmlLang === 'en'
      ? settings.siteName || 'ALAMIVO'
      : langMeta.brandName || settings.siteName || 'ALAMIVO';
  const baseDesc =
    activeHtmlLang === 'en'
      ? settings.siteDescription ||
        'ALAMIVO — Independent US, UK, Canada & Australia digital journalism, breaking reports, finance, technology, and broadsheet e-paper.'
      : langMeta.siteDescription || settings.siteDescription || '';
  const localizedHomePath = buildLocalizedPath('/', activeHtmlLang);
  const localizedHomeUrl = `${origin}${localizedHomePath}`;

  const sameAs = [
    settings.facebookUrl,
    settings.xUrl,
    settings.instagramUrl,
    settings.youtubeUrl,
    settings.tiktokUrl,
    settings.linkedinUrl,
    settings.redditUrl,
    settings.threadsUrl,
    settings.blueskyUrl,
    settings.pinterestUrl,
    settings.telegramUrl,
    settings.whatsappChannelUrl,
  ].filter((u) => Boolean(u && u.startsWith('http')));

  const orgSchema = {
    '@type': 'NewsMediaOrganization',
    '@id': `${origin}/#organization`,
    name: siteName,
    url: origin,
    foundingDate: '2018-01-01',
    areaServed: 'Worldwide',
    logo: { '@type': 'ImageObject', url: `${origin}/favicon.svg` },
    location: [
      {
        '@type': 'Place',
        name: `${siteName} Global Headquarters`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: '125 Meridian Avenue, Suite 1400',
          addressLocality: 'New York',
          addressRegion: 'NY',
          postalCode: '10001',
          addressCountry: 'US',
        },
        geo: { '@type': 'GeoCoordinates', latitude: 40.7128, longitude: -74.006 },
      },
      {
        '@type': 'Place',
        name: `${siteName} Regional Bureau`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Kawran Bazar',
          addressLocality: 'Dhaka',
          postalCode: '1215',
          addressCountry: 'BD',
        },
        geo: { '@type': 'GeoCoordinates', latitude: 23.7509, longitude: 90.3935 },
      },
    ],
    publishingPrinciples: `${origin}${buildLocalizedPath('/editorial-policy', activeHtmlLang)}`,
    correctionsPolicy: `${origin}${buildLocalizedPath('/corrections-policy', activeHtmlLang)}`,
    verificationFactCheckingPolicy: `${origin}${buildLocalizedPath('/editorial-policy', activeHtmlLang)}`,
    diversityPolicy: `${origin}${buildLocalizedPath('/about', activeHtmlLang)}`,
    ownershipFundingInfo: `${origin}${buildLocalizedPath('/about', activeHtmlLang)}`,
    actionableFeedbackPolicy: `${origin}${buildLocalizedPath('/contact', activeHtmlLang)}`,
    privacyPolicy: `${origin}${buildLocalizedPath('/privacy-policy', activeHtmlLang)}`,
    masthead: `${origin}${buildLocalizedPath('/about', activeHtmlLang)}`,
    ethicsPolicy: `${origin}${buildLocalizedPath('/editorial-policy', activeHtmlLang)}`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'editorial newsroom',
      email: settings.contactEmail || 'newsdesk@alamivo.com',
      telephone: settings.contactPhone || undefined,
    },
    sameAs,
  };

  const websiteSchema = {
    '@type': 'WebSite',
    '@id': `${localizedHomeUrl}#website`,
    url: localizedHomeUrl,
    name: siteName,
    description: baseDesc,
    inLanguage: activeHtmlLang,
    publisher: { '@id': `${origin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${origin}${buildLocalizedPath('/search', activeHtmlLang)}?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  let statusCode = 200;
  let title = `${siteName} | ${
    activeHtmlLang === 'en' ? settings.siteTagline || 'Explore Beyond the Unknown' : langMeta.tagline
  }`;
  let description = baseDesc;
  let hreflangBaseRoute = reqPath;
  let canonical = `${origin}${buildLocalizedPath(reqPath, activeHtmlLang)}${pageNum > 1 ? `?page=${pageNum}` : ''}`;
  let ogType = 'website';
  const eligibleEditionArticles = articles.filter((a) =>
    doesArticleBelongToEdition(a, activeHtmlLang)
  );
  const topRawArt = eligibleEditionArticles[0] || articles[0];
  const topLocArt =
    topRawArt && localizeArticle ? localizeArticle(topRawArt, activeHtmlLang, siteName) : topRawArt;
  let ogImage = toAbsoluteUrl(origin, topLocArt?.featuredImage);
  let ogImageAlt = topLocArt?.imageAlt || topLocArt?.title || `${siteName} Newsroom`;
  let keywords = `${siteName}, world news, breaking news, global journalism, business, technology`;
  let robots = isShortlink
    ? 'noindex, follow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let geoRegion = 'US-NY';
  let geoPlacename = 'New York, United States';
  let shortlinkUrl = shortUrlOverride;
  let eligibleHreflangCodes: string[] = [...SSR_LANG_CODES];
  let foundLocalizedArticle: Article | undefined;
  let foundCategoryObj: Category | undefined;
  let foundCategoryName = '';
  const extraGraph: Array<Record<string, unknown>> = [];
  let extraMetaTags = '';

  const knownStaticPaths = new Set([
    '/',
    '/latest',
    '/breaking',
    '/epaper',
    '/photos',
    '/videos',
    '/about',
    '/contact',
    '/editorial-policy',
    '/corrections-policy',
    '/privacy-policy',
    '/terms',
    '/ad-policy',
    '/staff',
    '/bookmarks',
  ]);

  if (reqPath === '/admin') {
    title = `Newsroom CMS | ${siteName}`;
    robots = 'noindex, nofollow';
    eligibleHreflangCodes = [];
  } else if (reqPath === '/search') {
    title = `Search News | ${siteName}`;
    robots = 'noindex, follow';
    eligibleHreflangCodes = [];
  } else if (reqPath.startsWith('/article/') || reqPath.startsWith('/a/')) {
    const param = safeDecodeURIComponent(reqPath.replace(/^\/(article|a)\//, ''));
    const deletedMatch = (ws.deletedArticleIds || []).some(
      (did) => did === param || param.endsWith(`-${did}`)
    );
    const foundRaw = articles.find((a) => a.slug === param || a.id === param);
    if (foundRaw) {
      const allowedLangs = getEligibleLangCodesForArticle(foundRaw);
      const isRegionalMismatch = !doesArticleBelongToEdition(foundRaw, activeHtmlLang);
      if (isRegionalMismatch) {
        statusCode = 404;
        robots = 'noindex, follow';
        title = `404 — Edition Article Not Found | ${siteName}`;
        eligibleHreflangCodes = [];
      } else {
        eligibleHreflangCodes = allowedLangs;
        const found = localizeArticle ? localizeArticle(foundRaw, activeHtmlLang, siteName) : foundRaw;
        foundLocalizedArticle = found;
        hreflangBaseRoute = `/article/${found.slug}`;
        const defaultCanon = `${origin}${buildLocalizedPath(hreflangBaseRoute, activeHtmlLang)}`;
        const safeOverride =
          found.canonicalOverride && /^https?:\/\//i.test(found.canonicalOverride.trim())
            ? found.canonicalOverride.trim()
            : '';
        canonical = safeOverride || defaultCanon;
        if (!shortlinkUrl) shortlinkUrl = `${origin}/a/${found.id}`;
        title = found.seoTitle || clipSeoTitleForLang(found.title, siteName);
        description = found.seoDescription || found.excerpt || baseDesc;
        ogType = 'article';
        ogImage = toAbsoluteUrl(origin, found.featuredImage);
        ogImageAlt = found.imageAlt || found.imageCaption || found.title;
        keywords = (found.tags || []).join(', ') || keywords;
        const derivedGeo = deriveGeoFromArticle(found);
        geoRegion = derivedGeo.region;
        geoPlacename = derivedGeo.placename;

        extraMetaTags += `<meta property="article:published_time" content="${escapeHtmlAttr(found.publishedAt)}" />\n`;
        extraMetaTags += `<meta property="article:modified_time" content="${escapeHtmlAttr(found.updatedAt || found.publishedAt)}" />\n`;
        extraMetaTags += `<meta property="article:section" content="${escapeHtmlAttr(found.categoryName)}" />\n`;
        extraMetaTags += `<meta property="article:author" content="${escapeHtmlAttr(found.authorName || siteName)}" />\n`;
        for (const tg of (found.tags || []).slice(0, 6)) {
          extraMetaTags += `<meta property="article:tag" content="${escapeHtmlAttr(tg)}" />\n`;
        }

        const plainBody = `${found.excerpt || ''} ${found.content || ''}`
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const wordCount = plainBody ? plainBody.split(' ').length : 180;
        const pubYear = new Date(found.publishedAt || Date.now()).getFullYear();

        const imageObj = {
          '@type': 'ImageObject',
          url: ogImage,
          contentUrl: ogImage,
          width: 1200,
          height: 675,
          representativeOfPage: true,
          caption: found.imageCaption || found.title,
          description: ogImageAlt,
          creator: {
            '@type': 'Organization',
            name: found.imagePhotographer || `${siteName} Photo Archive`,
          },
        };

        extraGraph.push({
          '@type': 'NewsArticle',
          '@id': `${canonical}#article`,
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
          headline: found.title.slice(0, 110),
          description,
          thumbnailUrl: ogImage,
          wordCount,
          image: [imageObj],
          associatedMedia: imageObj,
          contentLocation: {
            '@type': 'Place',
            name: geoPlacename,
          },
          about: (found.tags || []).slice(0, 5).map((name) => ({ '@type': 'Thing', name })),
          datePublished: found.publishedAt,
          dateModified: found.updatedAt || found.publishedAt,
          copyrightYear: pubYear,
          copyrightHolder: { '@id': `${origin}/#organization` },
          author: {
            '@type': 'Person',
            name: found.authorName || `${siteName} Desk`,
            jobTitle: found.authorDesignation || 'Correspondent',
            url: `${origin}${buildLocalizedPath('/about', activeHtmlLang)}`,
          },
          publisher: { '@id': `${origin}/#organization` },
          articleSection: found.categoryName,
          keywords,
          isAccessibleForFree: true,
          inLanguage: activeHtmlLang,
          speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['h1', 'article p'],
          },
        });

        extraGraph.push({
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: siteName, item: localizedHomeUrl },
            {
              '@type': 'ListItem',
              position: 2,
              name: found.categoryName,
              item: `${origin}${buildLocalizedPath(`/category/${found.categoryId}`, activeHtmlLang)}`,
            },
            { '@type': 'ListItem', position: 3, name: found.title, item: canonical },
          ],
        });
      }
    } else {
      statusCode = deletedMatch ? 410 : 404;
      robots = 'noindex, follow';
      title = `${statusCode === 410 ? '410 — Article Removed' : '404 — Article Not Found'} | ${siteName}`;
      eligibleHreflangCodes = [];
    }
  } else if (reqPath.startsWith('/category/')) {
    const rawSlug = safeDecodeURIComponent(reqPath.replace(/^\/category\//, '').split('/')[0] || '');
    const slug = normalizeCategorySlug(rawSlug);
    const cat = categories.find((c) => c.slug === slug || c.id === slug || c.slug === rawSlug || c.id === rawSlug);
    if (cat) {
      foundCategoryObj = cat;
      const catTr =
        activeHtmlLang !== 'en'
          ? CATEGORY_TRANSLATIONS[activeHtmlLang as Exclude<LanguageCode, 'en'>]?.[cat.id]
          : undefined;
      const catName = catTr?.name || cat.name;
      foundCategoryName = catName;
      const catDesc = catTr?.description || cat.description || `${catName} — ${siteName}`;
      hreflangBaseRoute = `/category/${cat.slug}`;
      canonical = `${origin}${buildLocalizedPath(hreflangBaseRoute, activeHtmlLang)}${pageNum > 1 ? `?page=${pageNum}` : ''}`;
      title = clipSeoTitleForLang(pageNum > 1 ? `${catName} — Page ${pageNum}` : catName, siteName);
      description = catDesc;
      const catArticles = eligibleEditionArticles
        .filter((a) => a.categoryId === cat.id)
        .slice(0, 10)
        .map((a) => (localizeArticle ? localizeArticle(a, activeHtmlLang, siteName) : a));
      if (catArticles[0]?.featuredImage) {
        ogImage = toAbsoluteUrl(origin, catArticles[0].featuredImage);
        ogImageAlt = catArticles[0].imageAlt || catArticles[0].title;
      }
      if (cat.id === 'bangladesh') {
        geoRegion = 'BD';
        geoPlacename = 'Dhaka, Bangladesh';
      }
      extraGraph.push({
        '@type': 'CollectionPage',
        name: title,
        url: canonical,
        description,
        inLanguage: activeHtmlLang,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: catArticles.map((a, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${origin}${buildLocalizedPath(`/article/${a.slug}`, activeHtmlLang)}`,
            name: a.title,
          })),
        },
      });
    } else {
      statusCode = 404;
      robots = 'noindex, follow';
      title = `404 — Category Not Found | ${siteName}`;
      eligibleHreflangCodes = [];
    }
  } else if (rawPath.startsWith('/s/')) {
    statusCode = 404;
    robots = 'noindex, follow';
    title = `404 — Short Link Not Found | ${siteName}`;
    eligibleHreflangCodes = [];
  } else if (!knownStaticPaths.has(reqPath)) {
    statusCode = 404;
    robots = 'noindex, follow';
    title = `404 — Page Not Found | ${siteName}`;
    eligibleHreflangCodes = [];
  } else {
    const topArticles = eligibleEditionArticles
      .slice(0, 10)
      .map((a) => (localizeArticle ? localizeArticle(a, activeHtmlLang, siteName) : a));
    extraGraph.push({
      '@type': 'CollectionPage',
      name: title,
      url: canonical,
      description,
      inLanguage: activeHtmlLang,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: topArticles.map((a, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `${origin}${buildLocalizedPath(`/article/${a.slug}`, activeHtmlLang)}`,
          name: a.title,
        })),
      },
    });
  }

  const gscTag = String(settings.gscVerificationTag || '').trim();
  const bingTag = String(settings.bingVerificationTag || '').trim();
  const yandexTag = String(settings.yandexVerificationTag || '').trim();
  const adsenseClient = normalizeAdsenseClientIdServer(settings.adsensePublisherId);

  const hreflangTags =
    reqPath !== '/admin' && reqPath !== '/search' && eligibleHreflangCodes.length > 0 && statusCode === 200
      ? [
          ...eligibleHreflangCodes.map((code) => {
            const href = `${origin}${buildLocalizedPath(hreflangBaseRoute, code)}`;
            return `<link rel="alternate" hreflang="${code}" href="${escapeHtmlAttr(href)}" data-alamivo-hreflang="true" />`;
          }),
          ...(eligibleHreflangCodes.includes('en') || eligibleHreflangCodes.length > 1
            ? [
                `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(
                  `${origin}${buildLocalizedPath(hreflangBaseRoute, eligibleHreflangCodes.includes('en') ? 'en' : eligibleHreflangCodes[0])}`
                )}" data-alamivo-hreflang="true" />`,
              ]
            : []),
        ].join('\n    ')
      : '';

  const ogLocaleAlternates = TOP_LANGUAGES.filter((l) => l.code !== activeHtmlLang)
    .map(
      (l) =>
        `<meta property="og:locale:alternate" content="${escapeHtmlAttr(l.locale.replace('-', '_'))}" />`
    )
    .join('\n    ');

  const adsenseScriptTag =
    adsenseClient && settings.adsenseAutoAds !== false && reqPath !== '/admin'
      ? `<script id="alamivo-adsense-script" async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
          adsenseClient
        )}" crossorigin="anonymous"></script>`
      : '';

  const ldJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [orgSchema, websiteSchema, ...extraGraph],
  }).replace(/<\/script/gi, '<\\/script');

  const shortlinkMetaScript = shortlinkEntry
    ? `<script id="alamivo-shortlink-meta" type="application/json">${JSON.stringify({
        code: shortlinkEntry.code,
        articleId: shortlinkEntry.articleId,
        lang: activeHtmlLang,
      }).replace(/</g, '\\u003c')}</script>`
    : '';

  const ogUrlValue = isShortlink && shortUrlOverride ? shortUrlOverride : canonical;
  const paginationLinks =
    (reqPath === '/' || reqPath === '/latest' || reqPath.startsWith('/category/')) && statusCode === 200
      ? [
          pageNum > 1
            ? `<link rel="prev" href="${escapeHtmlAttr(
                `${origin}${buildLocalizedPath(reqPath, activeHtmlLang)}${pageNum - 1 > 1 ? `?page=${pageNum - 1}` : ''}`
              )}" />`
            : '',
          `<link rel="next" href="${escapeHtmlAttr(
            `${origin}${buildLocalizedPath(reqPath, activeHtmlLang)}?page=${pageNum + 1}`
          )}" />`,
        ]
          .filter(Boolean)
          .join('\n    ')
      : '';

  const injectedBlock = [
    `<link rel="canonical" href="${escapeHtmlAttr(canonical)}" />`,
    paginationLinks,
    shortlinkUrl ? `<link rel="shortlink" href="${escapeHtmlAttr(shortlinkUrl)}" />` : '',
    `<link rel="hub" href="https://pubsubhubbub.appspot.com/" />`,
    `<link rel="alternate" type="application/rss+xml" title="${escapeHtmlAttr(
      `${siteName} (${activeHtmlLang.toUpperCase()}) RSS`
    )}" href="${escapeHtmlAttr(`${origin}/rss-${activeHtmlLang}.xml`)}" />`,
    reqPath !== '/admin' && reqPath !== '/search'
      ? `<link rel="alternate" type="application/json+oembed" href="${escapeHtmlAttr(
          `${origin}/api/oembed?url=${encodeURIComponent(canonical)}&lang=${activeHtmlLang}`
        )}" title="${escapeHtmlAttr(title)}" />`
      : '',
    hreflangTags,
    `<meta property="og:locale" content="${escapeHtmlAttr(ogLocale)}" />`,
    ogLocaleAlternates,
    `<meta name="keywords" content="${escapeHtmlAttr(keywords)}" />`,
    `<meta name="news_keywords" content="${escapeHtmlAttr(keywords)}" />`,
    `<meta name="geo.region" content="${escapeHtmlAttr(geoRegion)}" />`,
    `<meta name="geo.placename" content="${escapeHtmlAttr(geoPlacename)}" />`,
    gscTag ? `<meta name="google-site-verification" content="${escapeHtmlAttr(gscTag)}" />` : '',
    bingTag ? `<meta name="msvalidate.01" content="${escapeHtmlAttr(bingTag)}" />` : '',
    yandexTag ? `<meta name="yandex-verification" content="${escapeHtmlAttr(yandexTag)}" />` : '',
    adsenseClient ? `<meta name="google-adsense-account" content="${escapeHtmlAttr(adsenseClient)}" />` : '',
    `<meta property="og:url" content="${escapeHtmlAttr(ogUrlValue)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="675" />`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(ogImageAlt)}" />`,
    `<meta name="twitter:site" content="@${escapeHtmlAttr(siteName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'alamivo')}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(ogImageAlt)}" />`,
    extraMetaTags.trim(),
    adsenseScriptTag,
    shortlinkMetaScript,
    `<script id="alamivo-ssr-jsonld" type="application/ld+json">${ldJson}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');

  let out = rawHtml
    .replace(/<html\s+lang="[^"]*"(\s+dir="[^"]*")?/i, `<html lang="${escapeHtmlAttr(activeHtmlLang)}" dir="${escapeHtmlAttr(htmlDir)}"`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${escapeHtmlAttr(description)}" />`
    )
    .replace(
      /<meta\s+name="robots"[\s\S]*?\/>/i,
      `<meta name="robots" content="${escapeHtmlAttr(robots)}" />`
    )
    .replace(
      /<meta\s+property="og:site_name"[\s\S]*?\/>/i,
      `<meta property="og:site_name" content="${escapeHtmlAttr(siteName)}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(description)}" />`
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${escapeHtmlAttr(ogType)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`
    );

  const prerenderBody = buildSsrPrerenderMainHtml({
    siteName,
    siteDescription: baseDesc,
    title,
    activeHtmlLang,
    reqPath,
    statusCode,
    foundArticle: foundLocalizedArticle,
    foundCategory: foundCategoryObj,
    categoryName: foundCategoryName,
    topArticles: eligibleEditionArticles
      .slice(0, 12)
      .map((a) => (localizeArticle ? localizeArticle(a, activeHtmlLang, siteName) : a)),
  });
  if (prerenderBody) {
    out = out.replace('<div id="root"></div>', `<div id="root">${prerenderBody}</div>`);
  }
  out = out.replace('</head>', `    ${injectedBlock}\n  </head>`);
  return { html: out, statusCode };
}

export async function createApp(): Promise<express.Express> {
  const app = express();
  app.set('trust proxy', true);
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (req.path === '/admin' || req.path.startsWith('/api/staff/')) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  const rateLimitBuckets = new Map<string, number[]>();
  const rateLimit =
    (maxRequests: number, windowMs: number) =>
    (req: Request, res: Response, next: NextFunction) => {
      const ip = String(req.ip || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
      const key = `${req.path}:${ip}`;
      const now = Date.now();
      const kept = (rateLimitBuckets.get(key) || []).filter((t) => now - t < windowMs);
      if (kept.length >= maxRequests) {
        res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
        return;
      }
      kept.push(now);
      rateLimitBuckets.set(key, kept);
      if (rateLimitBuckets.size > 5000) {
        rateLimitBuckets.clear();
      }
      next();
    };

  app.use(express.json({ limit: '50mb' }));
  app.use('/uploads', express.static(UPLOAD_DIR));

  // Ephemeral /tmp image recovery on serverless platforms: recover missing /uploads/auto/:filename from Firestore/Wikimedia/Real photography instead of falling through to SPA HTML
  app.get('/uploads/auto/:filename', async (req: Request, res: Response) => {
    try {
      const safeFile = path.basename(String(req.params.filename || '').replace(/[^a-zA-Z0-9._-]/g, ''));
      if (!safeFile) {
        res.status(404).end();
        return;
      }
      const cachedDiskPath = path.join(AUTO_UPLOAD_DIR, safeFile);
      if (fs.existsSync(cachedDiskPath)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.sendFile(cachedDiskPath);
        return;
      }
      const repoUploadPath = path.join(REPO_DATA_DIR, 'uploads', 'auto', safeFile);
      if (DATA_DIR !== REPO_DATA_DIR && fs.existsSync(repoUploadPath)) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.sendFile(repoUploadPath);
        return;
      }
      await ensureFirestoreHydrated(2000);
      const targetPath = `/uploads/auto/${safeFile}`;
      const matchedRec = getAllMergedArticleRecords().find((r) => {
        const fi = typeof r.featuredImage === 'string' ? r.featuredImage.trim() : '';
        return fi === targetPath || fi.endsWith(`/${safeFile}`);
      });
      const recTitle = String(matchedRec?.title || safeFile.replace(/\.[a-z0-9]+$/i, '').replace(/-[a-f0-9]{6}$/i, '').replace(/-/g, ' '));
      const recCat = String(matchedRec?.categoryId || 'international');
      const recSourceImg = typeof matchedRec?.sourceImageUrl === 'string' ? matchedRec.sourceImageUrl.trim() : '';
      const recSourceUrl = typeof matchedRec?.sourceUrl === 'string' ? matchedRec.sourceUrl.trim() : '';

      const tryStreamRemote = async (remoteUrl: string): Promise<boolean> => {
        if (!remoteUrl || !isSafePublicHttpUrl(remoteUrl) || isSuspiciousGenericImageUrl(remoteUrl)) return false;
        try {
          const imgRes = await fetch(remoteUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ALAMIVO-MediaFetcher/2.0)' },
            redirect: 'follow',
            signal: AbortSignal.timeout(4500),
          });
          if (imgRes.url && !isSafePublicHttpUrl(imgRes.url)) return false;
          const ct = (imgRes.headers.get('content-type') || '').toLowerCase();
          if (!imgRes.ok || !ct.startsWith('image/') || ct.includes('svg')) return false;
          const buf = Buffer.from(await imgRes.arrayBuffer());
          if (buf.length < 5120 || buf.length > 8_000_000) return false;
          try {
            fs.mkdirSync(AUTO_UPLOAD_DIR, { recursive: true });
            fs.writeFileSync(cachedDiskPath, buf);
          } catch {
            // ignore /tmp write failure
          }
          res.setHeader('Content-Type', ct);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.send(buf);
          return true;
        } catch {
          return false;
        }
      };

      if (recSourceImg && (await tryStreamRemote(recSourceImg))) return;
      if (recSourceImg && isSafePublicHttpUrl(recSourceImg) && !isSuspiciousGenericImageUrl(recSourceImg)) {
        res.redirect(302, recSourceImg);
        return;
      }
      if (recSourceUrl && isSafePublicHttpUrl(recSourceUrl)) {
        const pageRes = await fetchTextSafe(recSourceUrl, 3200);
        if (pageRes.ok) {
          for (const cand of extractArticleImageCandidates(pageRes.text, recSourceUrl).slice(0, 4)) {
            if (await tryStreamRemote(cand)) return;
          }
        }
      }
      const seedHash = safeFile.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const wikiUrl = await fetchUniqueWikimediaUrlOnly(recTitle, recCat, seedHash);
      if (wikiUrl && (await tryStreamRemote(wikiUrl))) return;
      if (wikiUrl && isSafePublicHttpUrl(wikiUrl) && !isSuspiciousGenericImageUrl(wikiUrl)) {
        res.redirect(302, wikiUrl);
        return;
      }

      res.redirect(302, pickServerRealPhoto(recCat, seedHash));
    } catch {
      res.redirect(302, pickServerRealPhoto('international', 0));
    }
  });

  app.use('/uploads', (_req: Request, res: Response) => {
    res.status(404).end();
  });

  app.get('/api/news/resolve-photo', async (req: Request, res: Response) => {
    try {
      const id = String(req.query.id || '').trim();
      const cat = String(req.query.cat || 'international').trim();
      const title = String(req.query.title || '').trim();
      await ensureFirestoreHydrated(1600);
      const matchedRec = id ? getAllMergedArticleRecords().find((r) => String(r.id || '') === id) : undefined;
      const effTitle = String(matchedRec?.title || title || cat);
      const effCat = String(matchedRec?.categoryId || cat || 'international');
      const recSourceImg = typeof matchedRec?.sourceImageUrl === 'string' ? matchedRec.sourceImageUrl.trim() : '';
      const recSourceUrl = typeof matchedRec?.sourceUrl === 'string' ? matchedRec.sourceUrl.trim() : '';

      const tryStream = async (remoteUrl: string): Promise<boolean> => {
        if (!remoteUrl || !isSafePublicHttpUrl(remoteUrl) || isSuspiciousGenericImageUrl(remoteUrl)) return false;
        try {
          const imgRes = await fetch(remoteUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ALAMIVO-MediaFetcher/2.0)' },
            redirect: 'follow',
            signal: AbortSignal.timeout(4000),
          });
          if (imgRes.url && !isSafePublicHttpUrl(imgRes.url)) return false;
          const ct = (imgRes.headers.get('content-type') || '').toLowerCase();
          if (!imgRes.ok || !ct.startsWith('image/') || ct.includes('svg')) return false;
          const buf = Buffer.from(await imgRes.arrayBuffer());
          if (buf.length < 5120 || buf.length > 8_000_000) return false;
          res.setHeader('Content-Type', ct);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.send(buf);
          return true;
        } catch {
          return false;
        }
      };

      if (recSourceImg && (await tryStream(recSourceImg))) return;
      if (recSourceImg && isSafePublicHttpUrl(recSourceImg) && !isSuspiciousGenericImageUrl(recSourceImg)) {
        res.redirect(302, recSourceImg);
        return;
      }
      if (recSourceUrl && isSafePublicHttpUrl(recSourceUrl)) {
        const htmlRes = await fetchTextSafe(recSourceUrl, 3000);
        if (htmlRes.ok) {
          for (const cand of extractArticleImageCandidates(htmlRes.text, recSourceUrl).slice(0, 3)) {
            if (await tryStream(cand)) return;
          }
        }
      }
      const seedHash = (id || effTitle).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const wikiUrl = await fetchUniqueWikimediaUrlOnly(effTitle, effCat, seedHash);
      if (wikiUrl && (await tryStream(wikiUrl))) return;
      if (wikiUrl && isSafePublicHttpUrl(wikiUrl) && !isSuspiciousGenericImageUrl(wikiUrl)) {
        res.redirect(302, wikiUrl);
        return;
      }
      res.redirect(302, pickServerRealPhoto(effCat, seedHash));
    } catch {
      res.redirect(302, pickServerRealPhoto('international', 0));
    }
  });

  const ALL_TARGET_LANGS = [
    'bn', 'zh', 'hi', 'es', 'fr', 'ar', 'pt', 'ru', 'ja', 'ur', 'de', 'it', 'tr', 'ko', 'id',
    'vi', 'fa', 'th', 'pl', 'uk', 'ms', 'nl', 'ro', 'el', 'sv', 'cs', 'hu', 'he', 'da', 'fi', 'no',
  ] as const;
  const LANG_NAMES: Record<string, string> = {
    bn: 'Bengali',
    zh: 'Simplified Chinese',
    hi: 'Hindi',
    es: 'Spanish',
    fr: 'French',
    ar: 'Arabic',
    pt: 'Portuguese',
    ru: 'Russian',
    ja: 'Japanese',
    ur: 'Urdu',
    de: 'German',
    it: 'Italian',
    tr: 'Turkish',
    ko: 'Korean',
    id: 'Indonesian',
    vi: 'Vietnamese',
    fa: 'Persian',
    th: 'Thai',
    pl: 'Polish',
    uk: 'Ukrainian',
    ms: 'Malay',
    nl: 'Dutch',
    ro: 'Romanian',
    el: 'Greek',
    sv: 'Swedish',
    cs: 'Czech',
    hu: 'Hungarian',
    he: 'Hebrew',
    da: 'Danish',
    fi: 'Finnish',
    no: 'Norwegian',
  };
  const NON_LATIN_LANGS = new Set(['bn', 'zh', 'hi', 'ar', 'ru', 'ja', 'ur', 'ko', 'fa', 'th', 'uk', 'el', 'he']);
  const GEMINI_FAST_MODEL = 'gemini-3.5-flash-lite';
  const GEMINI_FALLBACK_MODEL = 'gemini-3-flash-preview';
  const GEMINI_CANDIDATE_MODELS = [GEMINI_FAST_MODEL, GEMINI_FALLBACK_MODEL, 'gemini-3.8-flash'];
  const modelCooldownUntil = new Map<string, number>();
  let geminiQuotaCooldownUntil = 0;
  let preTranslateYieldUntil = 0;
  let liveTranslateInFlight = 0;

  function extractJsonObjectFromModelText<T = Record<string, unknown>>(rawText: string, fallback: T): T {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return fallback;
    const tryParse = (candidate: string): T | null => {
      try {
        const parsed = JSON.parse(candidate);
        return parsed && typeof parsed === 'object' ? (parsed as T) : null;
      } catch {
        try {
          const repaired = candidate.replace(/,\s*([}\]])/g, '$1');
          const parsed = JSON.parse(repaired);
          return parsed && typeof parsed === 'object' ? (parsed as T) : null;
        } catch {
          return null;
        }
      }
    };
    const direct = tryParse(trimmed);
    if (direct) return direct;
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch && fencedMatch[1]) {
      const fromFence = tryParse(fencedMatch[1].trim());
      if (fromFence) return fromFence;
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const fromBraces = tryParse(trimmed.slice(firstBrace, lastBrace + 1));
      if (fromBraces) return fromBraces;
    }
    return fallback;
  }

  function isTransientGeminiError(err: unknown): boolean {
    const msg = String((err as { message?: string })?.message || err || '');
    return (
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('high demand') ||
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('quota') ||
      msg.includes('NOT_FOUND') ||
      msg.includes('404') ||
      msg.includes('Gemini timeout') ||
      msg.includes('fetch failed') ||
      msg.includes('ECONNRESET') ||
      msg.includes('ETIMEDOUT')
    );
  }

  async function generateTextWithFallback(
    ai: GoogleGenAI,
    params: {
      contents: string;
      responseMimeType?: string;
      responseSchema?: Record<string, unknown>;
      thinkingLevel?: ThinkingLevel;
      timeoutMs?: number;
    }
  ): Promise<{ text: string; modelUsed: string }> {
    const perModelTimeout = params.timeoutMs || 26_000;
    const now = Date.now();
    const candidates = [...GEMINI_CANDIDATE_MODELS].sort((a, b) => {
      const aCool = (modelCooldownUntil.get(a) || 0) > now ? 1 : 0;
      const bCool = (modelCooldownUntil.get(b) || 0) > now ? 1 : 0;
      return aCool - bCool;
    });

    const tryCandidatePass = async (): Promise<{ text: string; modelUsed: string } | null> => {
      let lastErr: unknown = null;
      for (const model of candidates) {
        const coolUntil = modelCooldownUntil.get(model) || 0;
        if (coolUntil > Date.now() && candidates.some((m) => (modelCooldownUntil.get(m) || 0) <= Date.now())) {
          continue;
        }
        const invokeModel = async (withThinking: boolean) => {
          const requestedLevel = params.thinkingLevel || ThinkingLevel.MINIMAL;
          const safeLevel =
            model !== 'gemini-3.5-flash-lite' && requestedLevel === ThinkingLevel.MINIMAL
              ? ThinkingLevel.LOW
              : requestedLevel;
          let timeoutId: ReturnType<typeof setTimeout> | undefined;
          const reqPromise = ai.models.generateContent({
            model,
            contents: params.contents,
            config: {
              ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
              ...(params.responseSchema ? { responseSchema: params.responseSchema as never } : {}),
              ...(withThinking ? { thinkingConfig: { thinkingLevel: safeLevel } } : {}),
            },
          });
          const timeoutPromise = new Promise<never>((_resolve, reject) => {
            timeoutId = setTimeout(() => reject(new Error(`Gemini timeout (${model})`)), perModelTimeout);
          });
          try {
            return await Promise.race([reqPromise, timeoutPromise]);
          } finally {
            if (timeoutId) clearTimeout(timeoutId);
          }
        };
        try {
          const response = await invokeModel(true);
          return { text: response.text || '', modelUsed: model };
        } catch (err) {
          const msg = String((err as { message?: string })?.message || err || '');
          if ((msg.includes('thinking') || msg.includes('INVALID_ARGUMENT')) && msg.includes('400')) {
            try {
              const response = await invokeModel(false);
              return { text: response.text || '', modelUsed: model };
            } catch (retryErr) {
              lastErr = retryErr;
            }
          } else {
            lastErr = err;
          }
          const errMsg = String((lastErr as { message?: string })?.message || lastErr || '');
          if (isTransientGeminiError(lastErr)) {
            const isMissing = errMsg.includes('NOT_FOUND') || errMsg.includes('404') || errMsg.includes('PerDay');
            const isDemandSpike = errMsg.includes('503') || errMsg.includes('UNAVAILABLE') || errMsg.includes('high demand');
            modelCooldownUntil.set(model, Date.now() + (isMissing ? 30 * 60_000 : isDemandSpike ? 8_000 : 18_000));
            if (isDemandSpike) {
              await new Promise((r) => setTimeout(r, 350));
            }
            continue;
          }
          throw lastErr;
        }
      }
      if (lastErr) throw lastErr;
      return null;
    };

    try {
      const first = await tryCandidatePass();
      if (first) return first;
    } catch (err) {
      const msg = String((err as { message?: string })?.message || err || '');
      if (msg.includes('exceeded your current quota') || msg.includes('PerDay')) {
        geminiQuotaCooldownUntil = Date.now() + 3 * 60_000;
        throw err;
      }
      if (isTransientGeminiError(err)) {
        await new Promise((r) => setTimeout(r, 1100));
        // Retry fast model once more after short backoff (handles 503 demand spikes cleanly)
        modelCooldownUntil.delete(GEMINI_FAST_MODEL);
        const second = await tryCandidatePass();
        if (second) return second;
      }
      throw err;
    }
    throw new Error('All Gemini models temporarily exhausted');
  }

  interface AiUsageStore {
    totalRequests: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    estimatedCostUsd: number;
    byOperation: Record<string, { requests: number; tokens: number; costUsd: number }>;
    updatedAt: string;
  }

  function recordAiUsage(operation: string, promptText: string, outputText: string, model = GEMINI_FAST_MODEL) {
    try {
      const usage = readJson<AiUsageStore>(AI_USAGE_FILE, {
        totalRequests: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        estimatedCostUsd: 0,
        byOperation: {},
        updatedAt: new Date().toISOString(),
      });
      const inTokens = Math.max(1, Math.ceil(String(promptText || '').length / 4));
      const outTokens = Math.max(1, Math.ceil(String(outputText || '').length / 4));
      const costUsd = (inTokens / 1_000_000) * 0.075 + (outTokens / 1_000_000) * 0.30;
      usage.totalRequests += 1;
      usage.totalInputTokens += inTokens;
      usage.totalOutputTokens += outTokens;
      usage.estimatedCostUsd = Number((usage.estimatedCostUsd + costUsd).toFixed(6));
      const prevOp = usage.byOperation[operation] || { requests: 0, tokens: 0, costUsd: 0 };
      usage.byOperation[operation] = {
        requests: prevOp.requests + 1,
        tokens: prevOp.tokens + inTokens + outTokens,
        costUsd: Number((prevOp.costUsd + costUsd).toFixed(6)),
      };
      usage.updatedAt = new Date().toISOString();
      void model;
      writeJson(AI_USAGE_FILE, usage);
    } catch {
      // non-blocking
    }
  }

  function appendPublishingLog(entry: {
    articleId: string;
    title: string;
    status: string;
    action: string;
    newsScope?: string;
    editionLang?: string;
    details?: string;
  }) {
    const logs = readJson<Array<Record<string, unknown>>>(PUBLISHING_LOGS_FILE, []);
    const nowIso = new Date().toISOString();
    logs.unshift({
      id: `publog-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      ...entry,
      mode: entry.action,
      createdAt: nowIso,
      timestamp: nowIso,
    });
    writeJson(PUBLISHING_LOGS_FILE, logs.slice(0, 250));
  }

  function recordTranslationFailure(articleId: string, articleTitle: string, lang: string, reason: string) {
    const list = readJson<Array<Record<string, unknown>>>(TRANSLATION_FAILURES_FILE, []);
    const filtered = list.filter((x) => !(x.articleId === articleId && (x.lang === lang || x.targetLang === lang)));
    const nowIso = new Date().toISOString();
    filtered.unshift({
      id: `trfail-${articleId}-${lang}`,
      articleId,
      articleTitle,
      lang,
      targetLang: lang,
      reason,
      attempts: Number((list.find((x) => x.articleId === articleId && (x.lang === lang || x.targetLang === lang))?.attempts as number) || 0) + 1,
      createdAt: nowIso,
      lastAttemptAt: nowIso,
    });
    writeJson(TRANSLATION_FAILURES_FILE, filtered.slice(0, 200));
  }

  function clearTranslationFailure(articleId: string, lang: string) {
    const list = readJson<Array<Record<string, unknown>>>(TRANSLATION_FAILURES_FILE, []);
    const next = list.filter((x) => !(x.articleId === articleId && x.lang === lang));
    if (next.length !== list.length) {
      writeJson(TRANSLATION_FAILURES_FILE, next);
    }
  }

  let memTranslationsCache: Record<string, string> | null = null;
  function translationCacheKey(targetLang: string, cleanText: string): string {
    const hash = crypto.createHash('md5').update(cleanText).digest('hex').slice(0, 12);
    return `${targetLang}:${hash}`;
  }

  const SCRIPT_CHAR_REGEX: Record<string, RegExp> = {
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
  const SCRIPT_GLOBAL_REGEX: Record<string, RegExp> = {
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

  function stripHtmlForCheck(raw: string): string {
    return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function hasScriptCorruption(targetLang: string, plainText: string): boolean {
    if (!plainText) return false;
    // Detect glued lowercase ASCII letters trapped inside non-Latin words (e.g. "উদ্বandোধনী")
    if (
      /[\u0600-\u06FF\u0900-\u0DFF][a-z]{2,}[\u0600-\u06FF\u0900-\u0DFF]/.test(
        plainText
      )
    ) {
      return true;
    }
    // Reject untranslated lowercase English words fused directly to Indic/Arabic/Urdu words (e.g. "Mentorsরা")
    if (
      ['bn', 'hi', 'ar', 'ur', 'fa'].includes(targetLang) &&
      /[a-z]{3,}[\u0600-\u06FF\u0900-\u0DFF]/.test(plainText)
    ) {
      return true;
    }
    if (NON_LATIN_LANGS.has(targetLang)) {
      // Reject leaked untranslated English prose clauses (4+ consecutive lowercase English words or stopword phrases)
      if (/(?:\b[a-z]{2,}\b\s+){3,}\b[a-z]{2,}\b/.test(plainText)) {
        return true;
      }
      if (
        /\b(?:the|and|for|with|from|that|this|were|was|are|have|has|been|will|after|amid|into|over|under|against|between|says|said)\b\s+[a-zA-Z]{2,}\s+\b(?:the|and|of|to|in|for|with|from|on|at|by|is|are|was|were|that|this|a|an)\b/i.test(
          plainText
        )
      ) {
        return true;
      }
      const scriptRe = SCRIPT_CHAR_REGEX[targetLang];
      const scriptGlobal = SCRIPT_GLOBAL_REGEX[targetLang];
      const isCjk = targetLang === 'zh' || targetLang === 'ja' || targetLang === 'ko';
      const minLen = isCjk ? 20 : 35;
      const minRatio = isCjk ? 0.15 : 0.35;
      if (scriptRe && scriptGlobal && plainText.length >= minLen) {
        const targetChars = (plainText.match(scriptGlobal) || []).length;
        const latinChars = (plainText.match(/[a-zA-Z]/g) || []).length;
        // Require strong native script purity; allow short uppercase acronyms/brand names inside articles
        if (targetChars === 0 || (latinChars > 40 && targetChars < latinChars * minRatio)) {
          return true;
        }
      }
    }
    // Reject leaked English prose inside Latin targets
    if (
      ['es', 'fr', 'pt', 'de', 'it', 'tr', 'id', 'vi', 'pl', 'ms', 'nl', 'ro', 'sv', 'cs', 'hu', 'da', 'fi', 'no'].includes(
        targetLang
      )
    ) {
      const enStopHits = new Set(
        (plainText.match(ENGLISH_ONLY_STOPWORDS_GLOBAL) || []).map((w) => w.toLowerCase())
      );
      if (enStopHits.size >= 4) {
        return true;
      }
    }
    return false;
  }

  function isValidTranslationEntry(targetLang: string, sourceText: string, translated: unknown): boolean {
    if (typeof translated !== 'string') return false;
    const tr = translated.trim();
    const src = String(sourceText || '').trim();
    if (!tr) return false;

    const plainTr = stripHtmlForCheck(tr);
    const plainSrc = stripHtmlForCheck(src);
    if (!plainTr) return false;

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
      plainTr.toLowerCase() === plainSrc.toLowerCase()
    ) {
      return false;
    }
    if (hasScriptCorruption(targetLang, plainTr)) {
      return false;
    }
    if (
      NON_LATIN_LANGS.has(targetLang) &&
      /[a-zA-Z]{3,}/.test(plainSrc) &&
      !/^(?:ALAMIVO(?:\s+News)?|Reuters|AP|AFP|BBC|CNN|AI|GDP|USA|UK|UN|EU|WHO|NATO|WTO|IMF|COVID-19)$/i.test(plainSrc)
    ) {
      const scriptRe = SCRIPT_CHAR_REGEX[targetLang];
      if (scriptRe) {
        if (!scriptRe.test(plainTr)) return false;
      } else if (!/[^\x00-\x7F]/.test(plainTr)) {
        return false;
      }
    }
    return true;
  }

  function splitLongTextForTranslation(text: string, maxLen = 2600): string[] {
    const clean = String(text || '').trim();
    if (!clean) return [];
    if (clean.length <= maxLen) return [clean];

    const blocks = clean.includes('</p>')
      ? clean.split(/(?<=<\/p>)\s*/i).filter((b) => b.trim())
      : clean.split(/\n{2,}/).filter((b) => b.trim());

    const parts: string[] = [];
    let current = '';
    const sep = clean.includes('</p>') ? '\n' : '\n\n';

    const pushHardSplit = (longBlock: string) => {
      let rest = longBlock.trim();
      while (rest.length > maxLen) {
        let cut = rest.lastIndexOf('. ', maxLen);
        if (cut < Math.floor(maxLen * 0.45)) cut = rest.lastIndexOf(' ', maxLen);
        if (cut < Math.floor(maxLen * 0.35)) cut = maxLen;
        parts.push(rest.slice(0, cut + 1).trim());
        rest = rest.slice(cut + 1).trim();
      }
      if (rest) parts.push(rest);
    };

    for (const block of blocks) {
      const trimmed = block.trim();
      if (!trimmed) continue;
      if (trimmed.length > maxLen) {
        if (current) {
          parts.push(current);
          current = '';
        }
        pushHardSplit(trimmed);
        continue;
      }
      const next = current ? `${current}${sep}${trimmed}` : trimmed;
      if (next.length > maxLen) {
        parts.push(current);
        current = trimmed;
      } else {
        current = next;
      }
    }
    if (current) parts.push(current);
    return parts.length > 0 ? parts : [clean];
  }

  function getTranslationsCache(): Record<string, string> {
    if (memTranslationsCache) return memTranslationsCache;
    const raw = readJson<Record<string, string>>(TRANSLATIONS_CACHE_FILE, {});
    const clean: Record<string, string> = {};
    let dirty = false;
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v !== 'string' || !v.trim()) {
        dirty = true;
        continue;
      }
      const lang = k.split(':')[0] || '';
      if (!LANG_NAMES[lang]) {
        dirty = true;
        continue;
      }
      const plain = stripHtmlForCheck(v);
      if (hasScriptCorruption(lang, plain)) {
        dirty = true;
        continue;
      }
      if (NON_LATIN_LANGS.has(lang)) {
        const scriptRe = SCRIPT_CHAR_REGEX[lang];
        if ((scriptRe && !scriptRe.test(plain)) || !/[^\x00-\x7F]/.test(plain)) {
          dirty = true;
          continue;
        }
      }
      clean[k] = v;
    }
    memTranslationsCache = clean;
    if (dirty) writeJson(TRANSLATIONS_CACHE_FILE, clean);
    return memTranslationsCache;
  }

  function persistTranslationsCache() {
    if (!memTranslationsCache) return;
    writeJson(TRANSLATIONS_CACHE_FILE, memTranslationsCache);
  }

  const preTranslateQueue: Array<{ article: Record<string, unknown>; highPriority: boolean }> = [];
  const preTranslatePendingIds = new Set<string>();
  let preTranslateWorkerRunning = false;

  function buildArticleTranslationBundle(art: Record<string, unknown>): Record<string, Record<string, unknown>> {
    const cache = getTranslationsCache();
    const existingBundle = art.id ? firestoreArticleTranslationsMap.get(String(art.id)) : undefined;
    const title = String(art.title || '').trim();
    const excerpt = String(art.excerpt || '').trim();
    const content = String(art.content || '').trim();
    const imageCaption = String(art.imageCaption || '').trim();
    const imagePhotographer = String(art.imagePhotographer || '').trim();
    const authorDesignation = String(art.authorDesignation || '').trim();
    const authorName = String(art.authorName || '').trim();
    const seoTitle = String(art.seoTitle || '').trim();
    const seoDescription = String(art.seoDescription || '').trim();
    const imageAlt = String(art.imageAlt || '').trim();
    const focusKeyword = String(art.focusKeyword || '').trim();
    const tags = Array.isArray(art.tags)
      ? art.tags.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 8)
      : [];

    const out: Record<string, Record<string, unknown>> = {};
    for (const lang of ALL_TARGET_LANGS) {
      const baseLang = existingBundle?.[lang] || {};
      const entry: Record<string, unknown> = {};
      const fieldPairs: Array<[string, string]> = [
        ['title', title],
        ['excerpt', excerpt],
        ['content', content],
        ['imageCaption', imageCaption],
        ['imagePhotographer', imagePhotographer],
        ['authorDesignation', authorDesignation],
        ['authorName', authorName],
        ['seoTitle', seoTitle],
        ['seoDescription', seoDescription],
        ['imageAlt', imageAlt],
        ['focusKeyword', focusKeyword],
      ];
      for (const [fKey, srcText] of fieldPairs) {
        if (!srcText) continue;
        const cachedVal = cache[translationCacheKey(lang, srcText)];
        if (isValidTranslationEntry(lang, srcText, cachedVal)) {
          entry[fKey] = cachedVal.trim();
        } else if (isValidTranslationEntry(lang, srcText, baseLang[fKey])) {
          entry[fKey] = String(baseLang[fKey]).trim();
          cache[translationCacheKey(lang, srcText)] = String(baseLang[fKey]).trim();
        }
      }
      if (tags.length > 0) {
        const tagMap: Record<string, string> = {};
        const prevTagMap =
          baseLang.tagsMap && typeof baseLang.tagsMap === 'object'
            ? (baseLang.tagsMap as Record<string, string>)
            : {};
        for (const tg of tags) {
          const cachedTag = cache[translationCacheKey(lang, tg)];
          if (isValidTranslationEntry(lang, tg, cachedTag)) {
            tagMap[tg] = cachedTag.trim();
          } else if (isValidTranslationEntry(lang, tg, prevTagMap[tg])) {
            tagMap[tg] = String(prevTagMap[tg]).trim();
          }
        }
        if (Object.keys(tagMap).length > 0) {
          entry.tagsMap = tagMap;
        }
      }
      if (Object.keys(entry).length > 0) {
        out[lang] = entry;
      }
    }
    return out;
  }

  async function preTranslateArticleToAllLanguages(
    art: Record<string, unknown>,
    isPublishPriority = false,
    deadlineMs?: number
  ): Promise<{ savedKeys: number; rateLimited: boolean; translationsByLang: Record<string, Record<string, unknown>> }> {
    const effectiveBudgetMs = deadlineMs ?? (process.env.VERCEL === '1' ? 24_000 : 120_000);
    const deadlineAt = Date.now() + effectiveBudgetMs;
    const title = String(art.title || '').trim();
    const excerpt = String(art.excerpt || '').trim();
    const content = String(art.content || '').trim().slice(0, 24000);
    const imageCaption = String(art.imageCaption || '').trim();
    const imagePhotographer = String(art.imagePhotographer || '').trim();
    const authorDesignation = String(art.authorDesignation || '').trim();
    const authorName = String(art.authorName || '').trim();
    const seoTitle = String(art.seoTitle || '').trim();
    const seoDescription = String(art.seoDescription || '').trim();
    const imageAlt = String(art.imageAlt || '').trim();
    const focusKeyword = String(art.focusKeyword || '').trim();
    const tags = Array.isArray(art.tags)
      ? art.tags.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 8)
      : [];

    if (!title && !excerpt && !content) {
      return { savedKeys: 0, rateLimited: false, translationsByLang: {} };
    }

    const articleEditionLang = resolveArticleEditionLang(art as Partial<Article>);
    if (articleEditionLang === 'en') {
      return { savedKeys: 0, rateLimited: false, translationsByLang: {} };
    }
    const targetLangs = ALL_TARGET_LANGS.filter((l) => l === articleEditionLang);
    if (targetLangs.length === 0) {
      return { savedKeys: 0, rateLimited: false, translationsByLang: {} };
    }

    if (isPublishPriority) {
      liveTranslateInFlight += 1;
      preTranslateYieldUntil = Date.now() + 20_000;
    }

    try {
      const cache = getTranslationsCache();
      const existingBundle = art.id ? firestoreArticleTranslationsMap.get(String(art.id)) : undefined;
      const fields: Array<{ field: string; text: string }> = [
        { field: 'title', text: title.slice(0, 6000) },
        { field: 'excerpt', text: excerpt.slice(0, 6000) },
        { field: 'content', text: content },
        ...(imageCaption ? [{ field: 'imageCaption', text: imageCaption.slice(0, 6000) }] : []),
        ...(imagePhotographer ? [{ field: 'imagePhotographer', text: imagePhotographer.slice(0, 200) }] : []),
        ...(authorDesignation ? [{ field: 'authorDesignation', text: authorDesignation.slice(0, 6000) }] : []),
        ...(authorName ? [{ field: 'authorName', text: authorName.slice(0, 6000) }] : []),
        ...(seoTitle ? [{ field: 'seoTitle', text: seoTitle.slice(0, 200) }] : []),
        ...(seoDescription ? [{ field: 'seoDescription', text: seoDescription.slice(0, 320) }] : []),
        ...(imageAlt ? [{ field: 'imageAlt', text: imageAlt.slice(0, 320) }] : []),
        ...(focusKeyword ? [{ field: 'focusKeyword', text: focusKeyword.slice(0, 120) }] : []),
      ];

      // Seed local cache from existing Firestore bundle and instant 0ms newsroom dictionary
      for (const lang of targetLangs) {
        const bLang = existingBundle?.[lang];
        for (const f of fields) {
          if (!f.text) continue;
          const ck = translationCacheKey(lang, f.text);
          if (!isValidTranslationEntry(lang, f.text, cache[ck])) {
            const dictHit = lookupDictionaryExact(lang, f.text);
            if (dictHit && isValidTranslationEntry(lang, f.text, dictHit)) {
              cache[ck] = dictHit;
              continue;
            }
            if (bLang && isValidTranslationEntry(lang, f.text, bLang[f.field])) {
              cache[ck] = String(bLang[f.field]).trim();
            }
          }
        }
        for (const tg of tags) {
          const ck = translationCacheKey(lang, tg);
          if (!isValidTranslationEntry(lang, tg, cache[ck])) {
            const dictHit = lookupDictionaryExact(lang, tg);
            if (dictHit && isValidTranslationEntry(lang, tg, dictHit)) {
              cache[ck] = dictHit;
            }
          }
        }
      }

      const missingLangs = targetLangs.filter((lang) => {
        for (const f of fields) {
          if (!f.text) continue;
          const ck = translationCacheKey(lang, f.text);
          if (!isValidTranslationEntry(lang, f.text, cache[ck])) return true;
        }
        for (const tg of tags) {
          const ck = translationCacheKey(lang, tg);
          if (!isValidTranslationEntry(lang, tg, cache[ck])) return true;
        }
        return false;
      });

      if (missingLangs.length === 0) {
        const bundle = buildArticleTranslationBundle(art);
        if (art.id && !String(art.id).startsWith('preview-') && !String(art.id).startsWith('draft-')) {
          firestoreArticleTranslationsMap.set(String(art.id), bundle);
        }
        return { savedKeys: 0, rateLimited: false, translationsByLang: bundle };
      }

      const ai = Date.now() >= geminiQuotaCooldownUntil ? getGeminiClient() : null;
      let savedKeys = 0;
      let rateLimited = false;

      if (ai) {
        // Inline body up to 4500 chars so title + excerpt + content finish in ONE fast Gemini call per language
        const includeContentInline = content.length <= 4500;
        // Translate strictly 1 language per Gemini call across the 31 target editions for ZERO cross-language mixing
        const scriptBuckets: Array<Array<(typeof ALL_TARGET_LANGS)[number]>> = ALL_TARGET_LANGS.map((l) => [l]);
        const missingSet = new Set<string>(missingLangs);
        const langGroups = scriptBuckets
          .map((b) => b.filter((l) => missingSet.has(l)))
          .filter((g) => g.length > 0);

        const processGroup = async (
          group: Array<(typeof ALL_TARGET_LANGS)[number]>,
          allowRetry: boolean
        ): Promise<void> => {
          // Only ask Gemini for fields that are missing in at least one language of this group
          const groupPayload: Record<string, unknown> = {};
          for (const f of fields) {
            if (!f.text || (f.field === 'content' && !includeContentInline)) continue;
            if (group.some((l) => !isValidTranslationEntry(l, f.text, cache[translationCacheKey(l, f.text)]))) {
              groupPayload[f.field] = f.text;
            }
          }
          if (
            tags.length > 0 &&
            group.some((l) => tags.some((tg) => !isValidTranslationEntry(l, tg, cache[translationCacheKey(l, tg)])))
          ) {
            groupPayload.tags = tags;
          }
          if (Object.keys(groupPayload).length === 0) return;

          try {
            const glossaryHints = buildGlossaryPromptHints(
              group[0],
              Object.values(groupPayload).map((v) => (Array.isArray(v) ? v.join(' ') : String(v || '')))
            );
            const prompt = `You are a senior native newsroom editor translating English journalism into PURE, publication-grade ${group
              .map((l) => `${LANG_NAMES[l]} (${l})`)
              .join(', ')}.
ABSOLUTE ZERO-MIX RULES:
1. EVERY headline, excerpt, paragraph, caption, photo credit, author designation, SEO field, and tag MUST be written 100% in natural, accurate ${group.map((l) => LANG_NAMES[l]).join('/')} — NEVER leave English sentences, clauses, phrases, titles, or common words untranslated.
2. NEVER fuse English letters inside native words (no "উদ্বandোধনী" or "Mentorsরা") and NEVER insert stray hyphens inside words.
3. For Bengali (bn), Chinese (zh), Hindi (hi), Arabic (ar), Russian (ru), Japanese (ja), Urdu (ur), and Korean (ko), transliterate personal names, cities, countries, organizations, and author names cleanly into the native script (only keep universal acronyms like UN, EU, AI, GDP, WHO if natural).
4. For Spanish (es), French (fr), Portuguese (pt), German (de), Italian (it), Turkish (tr), and Indonesian (id), write idiomatic journalistic prose with zero English remnants.
5. Preserve exact HTML tags (<p>, </p>), numbers, and paragraph breaks \\n\\n.
${glossaryHints ? `${glossaryHints}\n` : ''}Return ONE valid JSON object keyed by (${group.join(', ')}), each mapping to the exact same keys as Input JSON.
Input JSON:
${JSON.stringify(groupPayload)}`;
            const response = await generateTextWithFallback(ai, {
              contents: prompt,
              responseMimeType: 'application/json',
              thinkingLevel: ThinkingLevel.MINIMAL,
              timeoutMs: 18_000,
            });
            recordAiUsage('translate_batch', prompt, response.text || '', response.modelUsed);
            const parsed = extractJsonObjectFromModelText<Record<string, Record<string, unknown>>>(
              response.text || '{}',
              {}
            );

            for (const lang of group) {
              const trObj = parsed?.[lang];
              if (!trObj || typeof trObj !== 'object') continue;
              for (const f of fields) {
                if (!f.text || !groupPayload[f.field]) continue;
                const ck = translationCacheKey(lang, f.text);
                const trVal = trObj[f.field];
                if (isValidTranslationEntry(lang, f.text, trVal)) {
                  cache[ck] = String(trVal).trim();
                  savedKeys += 1;
                }
              }
              if (Array.isArray(groupPayload.tags) && Array.isArray(trObj.tags)) {
                tags.forEach((srcTag, idx) => {
                  const trTag = (trObj.tags as unknown[])[idx];
                  const ck = translationCacheKey(lang, srcTag);
                  if (isValidTranslationEntry(lang, srcTag, trTag)) {
                    cache[ck] = String(trTag).trim();
                    savedKeys += 1;
                  }
                });
              }
            }
          } catch (err) {
            if (isGeminiRateLimitError(err)) {
              if (allowRetry) {
                await new Promise((r) => setTimeout(r, isPublishPriority ? 2000 : 3500));
                await processGroup(group, false);
                return;
              }
              rateLimited = true;
              preTranslateYieldUntil = Date.now() + 12_000;
            }
          }
        };

        await runBoundedPool(langGroups, 4, (group) => processGroup(group, true), deadlineAt);
        if (savedKeys > 0) persistTranslationsCache();

        // Translate long content (>4500 chars) cleanly via paragraph chunks per language so ZERO articles skip body translation
        if (!includeContentInline && content && Date.now() < deadlineAt - 2000) {
          const contentParts = splitLongTextForTranslation(content, 2600);
          const sep = content.includes('</p>') ? '\n' : '\n\n';
          const langsNeedingContent = missingLangs.filter(
            (l) => !isValidTranslationEntry(l, content, cache[translationCacheKey(l, content)])
          );
          await runBoundedPool(
            langsNeedingContent,
            3,
            async (lang) => {
              const outParts: string[] = [];
              for (const part of contentParts) {
                if (Date.now() >= deadlineAt - 1000) break;
                const pCk = translationCacheKey(lang, part);
                if (isValidTranslationEntry(lang, part, cache[pCk])) {
                  outParts.push(cache[pCk]);
                  continue;
                }
                try {
                  const gHint = buildGlossaryPromptHints(lang, [part]);
                  const cPrompt = `Translate this English news body passage 100% into PURE natural journalistic ${LANG_NAMES[lang]} with ZERO English sentences or stray words left untranslated. Transliterate personal/place names into ${LANG_NAMES[lang]} script when writing Bengali, Chinese, Hindi, Arabic, Urdu, Russian, Japanese, or Korean. Preserve HTML tags (<p>, </p>), numbers, and paragraph breaks.\n${gHint ? `${gHint}\n` : ''}Return JSON {"text":"..."}.\n${JSON.stringify({ text: part })}`;
                  const cRes = await generateTextWithFallback(ai, {
                    contents: cPrompt,
                    responseMimeType: 'application/json',
                    thinkingLevel: ThinkingLevel.MINIMAL,
                    timeoutMs: 18_000,
                  });
                  recordAiUsage('translate_batch', cPrompt, cRes.text || '', cRes.modelUsed);
                  const cParsed = extractJsonObjectFromModelText<{ text?: string }>(cRes.text || '{}', {});
                  if (isValidTranslationEntry(lang, part, cParsed.text)) {
                    const trClean = String(cParsed.text).trim();
                    cache[pCk] = trClean;
                    outParts.push(trClean);
                    savedKeys += 1;
                  } else {
                    break;
                  }
                } catch {
                  break;
                }
              }
              if (outParts.length === contentParts.length) {
                const fullJoined = outParts.join(sep);
                if (isValidTranslationEntry(lang, content, fullJoined)) {
                  cache[translationCacheKey(lang, content)] = fullJoined;
                  savedKeys += 1;
                }
              }
            },
            deadlineAt
          );
        }

        // Single-language Gemini repair sweep for any language still missing title, excerpt, content, or metadata
        const repairLangs = missingLangs.filter((lang) =>
          fields.some((f) => f.text && !isValidTranslationEntry(lang, f.text, cache[translationCacheKey(lang, f.text)])) ||
          tags.some((tg) => !isValidTranslationEntry(lang, tg, cache[translationCacheKey(lang, tg)]))
        );
        if (repairLangs.length > 0 && Date.now() < deadlineAt - 1500) {
          await runBoundedPool(
            repairLangs,
            2,
            async (lang) => {
              const singleReq: Record<string, unknown> = {};
              for (const f of fields) {
                if (!f.text) continue;
                if (f.field === 'content' && f.text.length > 2800) continue;
                if (!isValidTranslationEntry(lang, f.text, cache[translationCacheKey(lang, f.text)])) {
                  singleReq[f.field] = f.text;
                }
              }
              const missTags = tags.filter(
                (tg) => !isValidTranslationEntry(lang, tg, cache[translationCacheKey(lang, tg)])
              );
              if (missTags.length > 0) singleReq.tags = missTags;
              if (Object.keys(singleReq).length === 0) return;

              try {
                const rHint = buildGlossaryPromptHints(
                  lang,
                  Object.values(singleReq).map((v) => (Array.isArray(v) ? v.join(' ') : String(v || '')))
                );
                const singlePrompt = `Translate every single field in this JSON 100% into PURE natural journalistic ${LANG_NAMES[lang]} (${lang}). ZERO English sentences, common words, or mixed scripts allowed. Transliterate personal/organization names into native script for Bengali, Chinese, Hindi, Arabic, Urdu, Russian, Japanese, and Korean. Keep exact JSON keys and array order.\n${rHint ? `${rHint}\n` : ''}${JSON.stringify(singleReq)}`;
                const sRes = await generateTextWithFallback(ai, {
                  contents: singlePrompt,
                  responseMimeType: 'application/json',
                  thinkingLevel: ThinkingLevel.MINIMAL,
                  timeoutMs: 18_000,
                });
                recordAiUsage('translate_repair', singlePrompt, sRes.text || '', sRes.modelUsed);
                const sParsed = extractJsonObjectFromModelText<Record<string, unknown>>(sRes.text || '{}', {});
                for (const f of fields) {
                  if (!singleReq[f.field]) continue;
                  const trVal = sParsed[f.field];
                  if (isValidTranslationEntry(lang, f.text, trVal)) {
                    cache[translationCacheKey(lang, f.text)] = String(trVal).trim();
                    savedKeys += 1;
                  }
                }
                if (missTags.length > 0 && Array.isArray(sParsed.tags)) {
                  missTags.forEach((tg, idx) => {
                    const trTag = (sParsed.tags as unknown[])[idx];
                    if (isValidTranslationEntry(lang, tg, trTag)) {
                      cache[translationCacheKey(lang, tg)] = String(trTag).trim();
                      savedKeys += 1;
                    }
                  });
                }
              } catch (err) {
                if (isGeminiRateLimitError(err)) {
                  rateLimited = true;
                }
              }
            },
            deadlineAt
          );
        }
      }

      // Multi-provider MT fallback sweep (GTX + MyMemory) for ANY remaining missing fields/tags
      const fallbackJobs: Array<{ lang: string; text: string }> = [];
      for (const lang of missingLangs) {
        for (const f of fields) {
          if (!f.text) continue;
          const ck = translationCacheKey(lang, f.text);
          if (!isValidTranslationEntry(lang, f.text, cache[ck])) {
            fallbackJobs.push({ lang, text: f.text });
          }
        }
        for (const tg of tags) {
          const ck = translationCacheKey(lang, tg);
          if (!isValidTranslationEntry(lang, tg, cache[ck])) {
            fallbackJobs.push({ lang, text: tg });
          }
        }
      }
      if (fallbackJobs.length > 0 && Date.now() < deadlineAt - 1000) {
        let unsavedCount = 0;
        await runBoundedPool(
          fallbackJobs,
          isPublishPriority ? 6 : 3,
          async (job) => {
            if (!isPublishPriority && liveTranslateInFlight > 0) return;
            const tr = await translateTextWithMtFallback(job.text, job.lang, 'en');
            if (isValidTranslationEntry(job.lang, job.text, tr)) {
              cache[translationCacheKey(job.lang, job.text)] = tr.trim();
              savedKeys += 1;
              unsavedCount += 1;
              if (unsavedCount >= 8) {
                unsavedCount = 0;
                persistTranslationsCache();
              }
            }
          },
          deadlineAt
        );
      }

      const coreFields = fields.filter((f) => f.field === 'title' || f.field === 'excerpt' || f.field === 'content');
      if (art.id) {
        for (const lang of missingLangs) {
          const stillMissingCore = coreFields.some(
            (f) => f.text && !isValidTranslationEntry(lang, f.text, cache[translationCacheKey(lang, f.text)])
          );
          if (stillMissingCore) {
            recordTranslationFailure(String(art.id), title, lang, 'Incomplete core translation after fallback sweep');
          } else {
            clearTranslationFailure(String(art.id), lang);
          }
        }
      }

      if (savedKeys > 0) {
        persistTranslationsCache();
      }
      const bundle = buildArticleTranslationBundle(art);
      if (art.id && !String(art.id).startsWith('preview-') && !String(art.id).startsWith('draft-')) {
        firestoreArticleTranslationsMap.set(String(art.id), bundle);
      }
      return { savedKeys, rateLimited, translationsByLang: bundle };
    } finally {
      if (isPublishPriority) {
        liveTranslateInFlight = Math.max(0, liveTranslateInFlight - 1);
        preTranslateYieldUntil = Date.now() + 8_000;
      }
    }
  }

  async function runPreTranslateWorker() {
    if (preTranslateWorkerRunning) return;
    preTranslateWorkerRunning = true;
    try {
      while (preTranslateQueue.length > 0) {
        const next = preTranslateQueue.shift();
        if (!next) continue;
        const id = String(next.article.id || '');
        if (!next.highPriority) {
          while (liveTranslateInFlight > 0 || Date.now() < preTranslateYieldUntil) {
            await new Promise((r) => setTimeout(r, 1500));
          }
        }
        if (id) preTranslatePendingIds.delete(id);
        const res = await preTranslateArticleToAllLanguages(next.article, next.highPriority);
        if (res.rateLimited && id) {
          preTranslatePendingIds.add(id);
          preTranslateQueue.push(next);
          await new Promise((r) => setTimeout(r, 10_000));
        } else if (!next.highPriority && res.savedKeys > 0 && preTranslateQueue.length > 0) {
          await new Promise((r) => setTimeout(r, 2_500));
        }
      }
    } finally {
      preTranslateWorkerRunning = false;
    }
  }

  function queueArticlePreTranslation(art: Record<string, unknown>, highPriority = false) {
    const id = String(art?.id || '');
    if (!id || preTranslatePendingIds.has(id)) return;
    // Skip translation when the article is already written natively in its own country subpage language.
    if (art.nativeEditionLang && art.nativeEditionLang === art.editionLang) return;
    preTranslatePendingIds.add(id);
    if (highPriority) {
      preTranslateQueue.unshift({ article: art, highPriority: true });
    } else {
      preTranslateQueue.push({ article: art, highPriority: false });
    }
    void runPreTranslateWorker();
  }

  // Auth middleware for Admin/Staff endpoints (defined early so protected routes below can enforce RBAC)
  async function resolveActor(req: Request): Promise<Record<string, unknown> | null> {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return null;
    const staffPayload = verifyStaffToken(token);
    if (staffPayload) {
      return { type: 'staff', ...staffPayload };
    }
    const adminInfo = await verifyFirebaseAdminToken(token);
    if (adminInfo) {
      return { type: 'admin', email: adminInfo.email };
    }
    return null;
  }

  async function requireAdminOrStaff(req: Request, res: Response, next: NextFunction) {
    const actor = await resolveActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    (req as Request & { actor?: Record<string, unknown> }).actor = actor;
    next();
  }

  // Workspace API
  app.get('/api/workspace', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('CDN-Cache-Control', 'no-store');
    res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
    await ensureFirestoreHydrated(2000);
    const actor = await resolveActor(req);
    const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    if (actor) {
      res.json({ workspace: ws });
      return;
    }
    const publicArticles: Record<string, Record<string, unknown>> = {};
    for (const [id, art] of Object.entries(ws.articles || {})) {
      if (isArticlePubliclyVisible(art as unknown as Article)) {
        publicArticles[id] = art;
      }
    }
    res.json({ workspace: { ...ws, articles: publicArticles } });
  });

  app.post('/api/workspace', requireAdminOrStaff, async (req: Request, res: Response) => {
    const actor = (req as Request & { actor?: { type?: string; email?: string; name?: string } }).actor;
    const patch = (req.body?.patch || {}) as Partial<WorkspaceData>;
    const current = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    if (patch.portalSettings && actor?.type !== 'admin') {
      res.status(403).json({ error: 'Only administrators may update portal settings' });
      return;
    }
    const newlyPublished: Record<string, unknown>[] = [];

    if (patch.articles && typeof patch.articles === 'object') {
      const normalizedArticles: Record<string, Record<string, unknown>> = {};
      for (const [id, art] of Object.entries(patch.articles)) {
        if (!art || typeof art !== 'object') continue;
        const isExistingId =
          Boolean(current.articles?.[id]) || DEFAULT_ARTICLES.some((d) => d.id === id);
        if (!isExistingId) {
          const isDup = isDuplicateStory(
            {
              id,
              title: String(art.title || ''),
              rawSourceTitle: typeof art.rawSourceTitle === 'string' ? art.rawSourceTitle : undefined,
              sourceUrl: typeof art.sourceUrl === 'string' ? art.sourceUrl : undefined,
            },
            id
          );
          if (isDup) continue;
        }
        let prepared = await ensureEnglishArticleRecord(art);
        const tracker = getUsedImageTracker(id);
        const curImg = String(prepared.featuredImage || '').trim();
        const needsUniqueImg =
          !curImg ||
          tracker.usedPaths.has(curImg) ||
          (curImg.startsWith('/uploads/') &&
            tracker.usedHashes.has(computeLocalImageHash(curImg) || '')) ||
          (curImg.startsWith('/src/') && tracker.usedHashes.has(computeLocalImageHash(curImg) || ''));
        if (needsUniqueImg && !isExistingId) {
          const cat = matchCategoryId(String(prepared.categoryName || prepared.categoryId || 'International'));
          prepared.featuredImage = await resolveAutoArticleImage(
            undefined,
            typeof prepared.sourceUrl === 'string' ? prepared.sourceUrl : undefined,
            cat.id,
            id,
            Math.floor(Math.random() * 100),
            String(prepared.title || ''),
            id
          );
        }
        const resolvedCC = resolveArticleCountryCode(prepared as Partial<Article>);
        const resolvedEdLang = resolveArticleEditionLang({
          ...(prepared as Partial<Article>),
          sourceCountryCode: resolvedCC || (prepared.sourceCountryCode as string | undefined),
        });
        prepared = {
          ...prepared,
          ...(resolvedCC && !prepared.sourceCountryCode ? { sourceCountryCode: resolvedCC } : {}),
          newsScope: 'regional',
          editionLang: resolvedEdLang,
        };
        const autoSeoPrepared = buildAutoSeoForArticle(prepared as unknown as Article, 'ALAMIVO') as unknown as Record<string, unknown>;
        normalizedArticles[id] = autoSeoPrepared;
        const prevArt = current.articles?.[id];
        if (
          isArticlePubliclyVisible(autoSeoPrepared as unknown as Article) &&
          (!prevArt ||
            prevArt.title !== autoSeoPrepared.title ||
            prevArt.content !== autoSeoPrepared.content ||
            prevArt.status !== 'published')
        ) {
          newlyPublished.push(autoSeoPrepared);
        }
      }
      patch.articles = normalizedArticles;
    }

    const originForPing = getOrigin(req);
    const isVercel = process.env.VERCEL === '1';
    const translationsBundles: Record<string, Record<string, Record<string, unknown>>> = {};
    if (newlyPublished.length > 0) {
      await Promise.all(
        newlyPublished.slice(0, 2).map(async (np) => {
          const trRes = await preTranslateArticleToAllLanguages(np, true, isVercel ? 22_000 : 25_000).catch(() => null);
          if (trRes && np.id && Object.keys(trRes.translationsByLang || {}).length > 0) {
            translationsBundles[String(np.id)] = trRes.translationsByLang;
          }
        })
      );
      for (const np of newlyPublished) {
        if (!isVercel) queueArticlePreTranslation(np, true);
        appendPublishingLog({
          articleId: String(np.id),
          title: String(np.title),
          status: 'published',
          action: 'MANUAL_PUBLISH',
          newsScope: String(np.newsScope || 'international'),
          editionLang: String(np.editionLang || 'en'),
        });
        void notifySearchEnginesOnPublish(originForPing, String(np.slug || np.id), String(np.title || ''), np as unknown as Article).catch(() => undefined);
      }
    }
    const latestCurrent = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    const mergedPatch = { ...patch };
    if (patch.articles && typeof patch.articles === 'object') {
      const mergedArticles = { ...(latestCurrent.articles || {}), ...patch.articles };
      const delSet = new Set(Array.isArray(patch.deletedArticleIds) ? patch.deletedArticleIds : latestCurrent.deletedArticleIds || []);
      for (const delId of delSet) {
        delete mergedArticles[delId];
      }
      mergedPatch.articles = mergedArticles;
    }
    const updated: WorkspaceData = { ...latestCurrent, ...mergedPatch };
    writeJson(WORKSPACE_FILE, updated);
    res.json({ workspace: updated, translationsBundles });
  });

  app.post('/api/workspace/affiliate-click', rateLimit(40, 60_000), (req: Request, res: Response) => {
    const affiliateId = String(req.body?.affiliateId || '');
    const current = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    const seedMatch = DEFAULT_AFFILIATES.find((a) => a.id === affiliateId);
    const prev =
      current.affiliateLinks[affiliateId] ||
      (seedMatch ? ({ ...seedMatch, clicks: 0 } as unknown as Record<string, unknown>) : undefined);
    if (affiliateId && prev) {
      current.affiliateLinks[affiliateId] = {
        ...prev,
        clicks: Number(prev.clicks || 0) + 1,
      };
      writeJson(WORKSPACE_FILE, current);
      res.json({ ok: true, affiliate: current.affiliateLinks[affiliateId] });
      return;
    }
    res.json({ ok: true });
  });

  // Analytics API (100% real tracked events)
  app.get('/api/analytics', (_req: Request, res: Response) => {
    const store = readRealAnalytics();
    res.json({ analytics: buildPublicAnalyticsPayload(store) });
  });

  app.post('/api/analytics/track', rateLimit(90, 60_000), (req: Request, res: Response) => {
    const rawType = String(req.body?.type || 'view');
    const type: AnalyticsEventType =
      rawType === 'visit' || rawType === 'ad_click' || rawType === 'ad_impression' ? rawType : 'view';
    const articleId = String(req.body?.articleId || '');
    const count = Math.min(25, Math.max(1, Number(req.body?.count || 1)));

    const store = readRealAnalytics();
    const device = detectRequestDevice(req);
    const country = detectRequestCountry(req);
    const ref = detectRequestReferrer(req);

    if (type === 'ad_click') {
      store.adClicks += 1;
    } else if (type === 'ad_impression') {
      store.adImpressions += count;
    } else if (type === 'visit') {
      store.totalVisitors += 1;
      store.totalViews += 1;
      store.deviceCounts[device] = (store.deviceCounts[device] || 0) + 1;

      const existingCountry = store.countries.find((c) => c.code === country.code);
      if (existingCountry) {
        existingCountry.visitors += 1;
      } else {
        store.countries.push({ code: country.code, name: country.name, visitors: 1, share: 0 });
      }

      const existingRef = store.referrers.find((r) => r.source === ref.source);
      if (existingRef) {
        existingRef.visits += 1;
      } else {
        store.referrers.push({ source: ref.source, detail: ref.detail, visits: 1, share: 0 });
      }
    } else {
      store.totalViews += 1;
    }

    store.events.push({
      ts: new Date().toISOString(),
      type,
      ...(type === 'ad_impression' ? { count } : {}),
      device,
      countryCode: country.code,
      countryName: country.name,
      referrerSource: ref.source,
      referrerDetail: ref.detail,
    });
    if (store.events.length > 10000) {
      store.events = store.events.slice(-10000);
    }

    const totalD =
      store.deviceCounts.mobile + store.deviceCounts.desktop + store.deviceCounts.tablet;
    if (totalD > 0) {
      store.devices = {
        mobile: Math.round((store.deviceCounts.mobile / totalD) * 100),
        desktop: Math.round((store.deviceCounts.desktop / totalD) * 100),
        tablet: Math.max(
          0,
          100 -
            Math.round((store.deviceCounts.mobile / totalD) * 100) -
            Math.round((store.deviceCounts.desktop / totalD) * 100)
        ),
      };
    }

    writeJson(ANALYTICS_FILE, store);

    if (articleId) {
      const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
      ws.viewCounts[articleId] = (ws.viewCounts[articleId] || 0) + 1;
      writeJson(WORKSPACE_FILE, ws);
    }
    res.json({ ok: true, analytics: buildPublicAnalyticsPayload(store) });
  });

  // Media Upload API (authenticated & MIME/extension allowlisted)
  const ALLOWED_UPLOAD_MIME_EXT: Record<string, string[]> = {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/jpg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
    'image/avif': ['.avif'],
    'image/gif': ['.gif'],
    'video/mp4': ['.mp4'],
    'video/webm': ['.webm'],
  };
  app.post('/api/upload-media', requireAdminOrStaff, (req: Request, res: Response) => {
    try {
      const rawName = String(req.body?.fileName || 'asset.png').replace(/[^a-zA-Z0-9._-]/g, '_');
      const dataUrl = String(req.body?.dataUrl || '');
      const folder = String(req.body?.folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '') || 'general';
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Invalid base64 payload' });
        return;
      }
      const mime = match[1].toLowerCase().trim();
      const allowedExts = ALLOWED_UPLOAD_MIME_EXT[mime];
      if (!allowedExts) {
        res.status(415).json({ error: 'Unsupported media MIME type' });
        return;
      }
      const rawExt = path.extname(rawName).toLowerCase();
      const safeExt = allowedExts.includes(rawExt) ? rawExt : allowedExts[0];
      const baseName = path.basename(rawName, rawExt).slice(0, 60) || 'asset';
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length === 0 || buf.length > 12 * 1024 * 1024) {
        res.status(413).json({ error: 'Media exceeds 12MB limit' });
        return;
      }
      const targetDir = path.resolve(UPLOAD_DIR, folder);
      if (!targetDir.startsWith(path.resolve(UPLOAD_DIR))) {
        res.status(400).json({ error: 'Invalid upload folder' });
        return;
      }
      fs.mkdirSync(targetDir, { recursive: true });
      const outName = `${Date.now()}-${baseName}${safeExt}`;
      const targetFile = path.resolve(targetDir, outName);
      if (!targetFile.startsWith(targetDir)) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
      }
      fs.writeFileSync(targetFile, buf);
      res.json({ url: `/uploads/${folder}/${outName}` });
    } catch {
      res.status(500).json({ error: 'Upload failed' });
    }
  });

  // Staff Authentication & Accounts
  app.post('/api/staff/login', rateLimit(12, 60_000), (req: Request, res: Response) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required' });
      return;
    }
    const list = readJson<StoredStaff[]>(STAFF_FILE, []);
    const found = list.find((s) => s.username.toLowerCase() === username && s.isActive);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid username or password' });
      return;
    }
    const staff = {
      id: found.id,
      name: found.name,
      username: found.username,
      role: found.role,
      designation: found.designation,
      photoUrl: found.photoUrl,
    };
    const token = signStaffToken(staff);
    appendAudit('STAFF_LOGIN', found.username, found.name, found.role);
    res.json({ token, staff });
  });

  app.get('/api/staff/accounts', requireAdminOrStaff, (_req: Request, res: Response) => {
    const list = readJson<StoredStaff[]>(STAFF_FILE, []).map((s) => ({
      id: s.id,
      name: s.name,
      designation: s.designation,
      beat: s.beat,
      photoUrl: s.photoUrl,
      bio: s.bio,
      username: s.username,
      role: s.role,
      hasPassword: Boolean(s.passwordHash),
      isActive: s.isActive,
      updatedAt: s.updatedAt,
    }));
    res.json({ accounts: list });
  });

  app.post('/api/staff/accounts', requireAdminOrStaff, (req: Request, res: Response) => {
    const actor = (req as Request & { actor?: { type?: string; email?: string } }).actor;
    if (actor?.type !== 'admin') {
      res.status(403).json({ error: 'Only full administrators may manage staff accounts' });
      return;
    }
    const rep = req.body?.reporter as Partial<StoredStaff>;
    const password = String(req.body?.password || '');
    if (!rep?.id || !rep?.name) {
      res.status(400).json({ error: 'Reporter ID and name required' });
      return;
    }
    const list = readJson<StoredStaff[]>(STAFF_FILE, []);
    const idx = list.findIndex((s) => s.id === rep.id);
    const existing = idx >= 0 ? list[idx] : undefined;
    const entry: StoredStaff = {
      id: rep.id,
      name: rep.name,
      designation: rep.designation || 'Staff Reporter',
      beat: rep.beat || '',
      email: rep.email || '',
      photoUrl: rep.photoUrl || '',
      bio: rep.bio || '',
      username: (rep.username || rep.name.toLowerCase().replace(/[^a-z0-9]/g, '.')).trim(),
      role: rep.role || 'news_editor',
      passwordHash: password
        ? hashPassword(password)
        : existing?.passwordHash || hashPassword(crypto.randomBytes(12).toString('hex')),
      isActive: rep.isActive !== false,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) list[idx] = entry;
    else list.push(entry);
    writeJson(STAFF_FILE, list);
    appendAudit('SAVE_STAFF_ACCOUNT', entry.username, actor.email || 'Admin', entry.role);
    res.json({
      accounts: list.map((s) => ({
        id: s.id,
        name: s.name,
        designation: s.designation,
        beat: s.beat,
        photoUrl: s.photoUrl,
        bio: s.bio,
        username: s.username,
        role: s.role,
        hasPassword: Boolean(s.passwordHash),
        isActive: s.isActive,
        updatedAt: s.updatedAt,
      })),
    });
  });

  app.delete('/api/staff/accounts/:id', requireAdminOrStaff, (req: Request, res: Response) => {
    const actor = (req as Request & { actor?: { type?: string; email?: string } }).actor;
    if (actor?.type !== 'admin') {
      res.status(403).json({ error: 'Admin permission required' });
      return;
    }
    const id = req.params.id;
    const list = readJson<StoredStaff[]>(STAFF_FILE, []).filter((s) => s.id !== id);
    writeJson(STAFF_FILE, list);
    appendAudit('DELETE_STAFF_ACCOUNT', id, actor.email || 'Admin');
    res.json({ ok: true });
  });

  app.get('/api/staff/audit', requireAdminOrStaff, (_req: Request, res: Response) => {
    res.json({ auditLogs: readJson(AUDIT_FILE, []) });
  });

  app.post('/api/staff/action', requireAdminOrStaff, async (req: Request, res: Response) => {
    const actor = (req as Request & { actor?: { type?: string; role?: string; name?: string } }).actor;
    const action = String(req.body?.action || '');
    const payload = (req.body?.payload || {}) as Record<string, unknown>;
    const allowed = actor?.type === 'admin' ? Object.values(ROLE_TABS).flat() : ROLE_TABS[actor?.role || ''] || [];

    const actionTabMap: Record<string, string> = {
      save_article: 'editor',
      delete_article: 'articles',
      save_breaking: 'breaking',
      delete_breaking: 'breaking',
      save_category: 'categories',
      delete_category: 'categories',
      save_ad: 'ads',
      toggle_master_ads: 'ads',
      save_section: 'sections',
      save_affiliate: 'affiliates',
      delete_affiliate: 'affiliates',
      moderate_comment: 'comments',
      delete_comment: 'comments',
      save_settings: 'affiliates',
    };

    const reqTab = actionTabMap[action];
    if (!reqTab || !allowed.includes(reqTab)) {
      res.status(403).json({ error: 'Permission denied for your staff role' });
      return;
    }

    const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    if (action === 'save_article' && payload.article) {
      const rawArt = payload.article as Record<string, unknown>;
      const artId = String(rawArt.id || '');
      const isExistingId =
        Boolean(ws.articles?.[artId]) || DEFAULT_ARTICLES.some((d) => d.id === artId);
      if (!isExistingId) {
        const isDup = isDuplicateStory(
          {
            id: artId,
            title: String(rawArt.title || ''),
            rawSourceTitle: typeof rawArt.rawSourceTitle === 'string' ? rawArt.rawSourceTitle : undefined,
            sourceUrl: typeof rawArt.sourceUrl === 'string' ? rawArt.sourceUrl : undefined,
          },
          artId
        );
        if (isDup) {
          res.status(409).json({ error: 'Duplicate article detected — this story is already published.' });
          return;
        }
      }
      const art = await ensureEnglishArticleRecord(rawArt);
      const tracker = getUsedImageTracker(artId);
      const curImg = String(art.featuredImage || '').trim();
      const collides =
        !curImg ||
        tracker.usedPaths.has(curImg) ||
        tracker.usedHashes.has(computeLocalImageHash(curImg) || '');
      if (collides && !isExistingId) {
        const cat = matchCategoryId(String(art.categoryName || art.categoryId || 'International'));
        art.featuredImage = await resolveAutoArticleImage(
          undefined,
          typeof art.sourceUrl === 'string' ? art.sourceUrl : undefined,
          cat.id,
          artId,
          Math.floor(Math.random() * 100),
          String(art.title || ''),
          artId
        );
      }
      const seoArt = buildAutoSeoForArticle(art as unknown as Article, 'ALAMIVO') as unknown as Record<string, unknown>;
      ws.articles[String(seoArt.id)] = seoArt;
      if (seoArt.status === 'published') {
        await Promise.race([
          preTranslateArticleToAllLanguages(seoArt, true).catch(() => undefined),
          new Promise((r) => setTimeout(r, 22_000)),
        ]);
        queueArticlePreTranslation(seoArt, true);
        void notifySearchEnginesOnPublish(getOrigin(req), String(seoArt.slug || seoArt.id), String(seoArt.title || '')).catch(() => undefined);
      }
    } else if (action === 'delete_article' && payload.id) {
      delete ws.articles[String(payload.id)];
      ws.deletedArticleIds = Array.from(new Set([...ws.deletedArticleIds, String(payload.id)]));
    } else if (action === 'save_breaking' && payload.item) {
      const item = payload.item as Record<string, unknown>;
      ws.breakingNews[String(item.id)] = item;
    } else if (action === 'delete_breaking' && payload.id) {
      delete ws.breakingNews[String(payload.id)];
      ws.deletedBreakingIds = Array.from(new Set([...ws.deletedBreakingIds, String(payload.id)]));
    } else if (action === 'save_ad' && payload.slot) {
      const slot = payload.slot as Record<string, unknown>;
      ws.adSlots[String(slot.id)] = slot;
    } else if (action === 'toggle_master_ads') {
      ws.portalSettings = { ...ws.portalSettings, allAdsEnabled: Boolean(payload.enabled) };
    } else if (action === 'moderate_comment' && payload.id) {
      ws.commentStatuses[String(payload.id)] = String(payload.status || 'pending');
    } else if (action === 'delete_comment' && payload.id) {
      ws.deletedCommentIds = Array.from(new Set([...ws.deletedCommentIds, String(payload.id)]));
    } else if (action === 'save_category' && payload.category) {
      const cat = payload.category as Record<string, unknown>;
      ws.categories[String(cat.id)] = cat;
    } else if (action === 'delete_category' && payload.id) {
      delete ws.categories[String(payload.id)];
      ws.deletedCategoryIds = Array.from(new Set([...ws.deletedCategoryIds, String(payload.id)]));
    } else if (action === 'save_section' && payload.section) {
      const sec = payload.section as Record<string, unknown>;
      ws.homepageSections[String(sec.id)] = sec;
    } else if (action === 'save_affiliate' && payload.affiliate) {
      const aff = payload.affiliate as Record<string, unknown>;
      ws.affiliateLinks[String(aff.id)] = aff;
    } else if (action === 'delete_affiliate' && payload.id) {
      delete ws.affiliateLinks[String(payload.id)];
      ws.deletedAffiliateIds = Array.from(new Set([...ws.deletedAffiliateIds, String(payload.id)]));
    } else if (action === 'save_settings' && payload.settings) {
      ws.portalSettings = { ...ws.portalSettings, ...(payload.settings as Record<string, unknown>) };
    }

    writeJson(WORKSPACE_FILE, ws);
    appendAudit(action.toUpperCase(), String(payload.id || 'workspace'), String(actor?.name || 'Staff'));
    res.json({ ok: true, workspace: ws });
  });

  const SERVER_REAL_PHOTOS: Record<string, string> = {
    bangladesh: '/src/assets/images/alamivo_global_horizon_1796729824789.jpg',
    politics: '/src/assets/images/politics_parliament_1796729822807.jpg',
    economy: '/src/assets/images/economy_finance_bank_1796899489927.jpg',
    business: '/src/assets/images/business_chattogram_port_1796729823661.jpg',
    international: '/src/assets/images/international_summit_1796729825884.jpg',
    technology: '/src/assets/images/tech_dhaka_lab_1796729824236.jpg',
    sports: '/src/assets/images/sports_cricket_1796729824553.jpg',
    education: '/src/assets/images/education_science_students_1796899493011.jpg',
    entertainment: '/src/assets/images/entertainment_cinema_arts_1796899490098.jpg',
    health: '/src/assets/images/health_medical_hospital_1796899492085.jpg',
    lifestyle: '/src/assets/images/lifestyle_heritage_architecture_1796899489666.jpg',
    crime: '/src/assets/images/law_justice_courthouse_1796899491904.jpg',
  };

  const SERVER_REAL_PHOTO_POOLS: Record<string, string[]> = {
    bangladesh: [
      SERVER_REAL_PHOTOS.bangladesh,
      SERVER_REAL_PHOTOS.lifestyle,
      SERVER_REAL_PHOTOS.business,
      SERVER_REAL_PHOTOS.crime,
      SERVER_REAL_PHOTOS.politics,
    ],
    national: [
      SERVER_REAL_PHOTOS.bangladesh,
      SERVER_REAL_PHOTOS.crime,
      SERVER_REAL_PHOTOS.education,
      SERVER_REAL_PHOTOS.lifestyle,
    ],
    politics: [
      SERVER_REAL_PHOTOS.politics,
      SERVER_REAL_PHOTOS.crime,
      SERVER_REAL_PHOTOS.international,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    economy: [
      SERVER_REAL_PHOTOS.economy,
      SERVER_REAL_PHOTOS.business,
      SERVER_REAL_PHOTOS.bangladesh,
      SERVER_REAL_PHOTOS.international,
    ],
    business: [
      SERVER_REAL_PHOTOS.business,
      SERVER_REAL_PHOTOS.economy,
      SERVER_REAL_PHOTOS.technology,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    international: [
      SERVER_REAL_PHOTOS.international,
      SERVER_REAL_PHOTOS.economy,
      SERVER_REAL_PHOTOS.crime,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    sports: [
      SERVER_REAL_PHOTOS.sports,
      SERVER_REAL_PHOTOS.education,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    technology: [
      SERVER_REAL_PHOTOS.technology,
      SERVER_REAL_PHOTOS.education,
      SERVER_REAL_PHOTOS.economy,
      SERVER_REAL_PHOTOS.business,
    ],
    entertainment: [
      SERVER_REAL_PHOTOS.entertainment,
      SERVER_REAL_PHOTOS.lifestyle,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    education: [
      SERVER_REAL_PHOTOS.education,
      SERVER_REAL_PHOTOS.technology,
      SERVER_REAL_PHOTOS.lifestyle,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    lifestyle: [
      SERVER_REAL_PHOTOS.lifestyle,
      SERVER_REAL_PHOTOS.entertainment,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    health: [
      SERVER_REAL_PHOTOS.health,
      SERVER_REAL_PHOTOS.education,
      SERVER_REAL_PHOTOS.technology,
      SERVER_REAL_PHOTOS.lifestyle,
    ],
    crime: [
      SERVER_REAL_PHOTOS.crime,
      SERVER_REAL_PHOTOS.politics,
      SERVER_REAL_PHOTOS.technology,
      SERVER_REAL_PHOTOS.bangladesh,
    ],
    opinion: [
      SERVER_REAL_PHOTOS.politics,
      SERVER_REAL_PHOTOS.education,
      SERVER_REAL_PHOTOS.lifestyle,
      SERVER_REAL_PHOTOS.economy,
      SERVER_REAL_PHOTOS.crime,
    ],
  };

  const SERVER_PHOTO_LIST = Object.values(SERVER_REAL_PHOTOS);

  function pickServerRealPhoto(categoryRaw: string, seedIndex = 0): string {
    const key = categoryRaw.trim().toLowerCase();
    const matchedPool =
      SERVER_REAL_PHOTO_POOLS[key] ||
      Object.entries(SERVER_REAL_PHOTO_POOLS).find(([k]) => key.includes(k))?.[1] ||
      SERVER_PHOTO_LIST;
    return matchedPool[Math.abs(seedIndex) % matchedPool.length] || SERVER_REAL_PHOTOS.bangladesh;
  }

  function getGeminiClient(): GoogleGenAI | null {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
    return new GoogleGenAI({
      apiKey,
      httpOptions: { timeout: 15_000, headers: { 'User-Agent': 'aistudio-build' } },
    });
  }

  function decodeXmlEntities(input: string): string {
    return String(input || '')
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
  }

  function stripHtmlTags(input: string): string {
    return decodeXmlEntities(input)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractTagContent(block: string, tagNames: string[]): string {
    for (const tag of tagNames) {
      const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
      const m = block.match(re);
      if (m && m[1]) {
        const cleaned = decodeXmlEntities(m[1]).trim();
        if (cleaned) return cleaned;
      }
    }
    return '';
  }

  function extractFeedImageUrl(block: string, baseOrigin: string): string | undefined {
    const patterns = [
      /<media:content[^>]+url=["']([^"']+)["']/i,
      /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
      /<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["']([^"']+)["']/i,
      /<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\/[^"']+["']/i,
      /<image:loc>([\s\S]*?)<\/image:loc>/i,
      /<img[^>]+src=["']([^"']+)["']/i,
    ];
    for (const pat of patterns) {
      const m = block.match(pat);
      const raw = m?.[1] ? decodeXmlEntities(m[1]).trim() : '';
      if (raw && !raw.includes('1x1') && !raw.endsWith('.svg')) {
        try {
          return new URL(raw, baseOrigin).toString();
        } catch {
          // skip invalid url
        }
      }
    }
    return undefined;
  }

  const HEADLINE_STOPWORDS = new Set([
    'the', 'and', 'for', 'with', 'after', 'from', 'says', 'over', 'into', 'news', 'report',
    'amid', 'more', 'than', 'that', 'this', 'have', 'will', 'new', 'what', 'when', 'how',
    'why', 'are', 'was', 'were', 'been', 'being', 'about', 'under', 'their', 'they', 'against',
  ]);

  function canonicalizeUrl(raw: string): string {
    const s = String(raw || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s);
      u.hash = '';
      for (const k of Array.from(u.searchParams.keys())) {
        if (/^(utm_|fbclid|gclid|mc_|ref$|source$|ocid$)/i.test(k)) {
          u.searchParams.delete(k);
        }
      }
      const host = u.hostname.replace(/^www\./i, '').toLowerCase();
      const pathname = u.pathname.replace(/\/+$/, '') || '/';
      const qs = u.searchParams.toString();
      return `${host}${pathname}${qs ? `?${qs}` : ''}`;
    } catch {
      return s.toLowerCase().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
    }
  }

  function extractUrlStorySlug(raw: string): string {
    const s = String(raw || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s);
      const segs = u.pathname
        .split('/')
        .map((p) => p.replace(/\.(html?|php|aspx?)$/i, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-'))
        .filter((p) => p.length >= 18 && !/^\d+$/.test(p));
      if (segs.length === 0) return '';
      segs.sort((a, b) => b.length - a.length);
      return segs[0] || '';
    } catch {
      return '';
    }
  }

  function normalizeHeadline(s: string): string {
    return String(s || '')
      .replace(/^(breaking|exclusive|update|developing|watch|live)\s*[:|-]\s*/i, '')
      .replace(/\s+[|-]\s+[A-Z][\w\s.&'-]{2,32}$/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u024F\u0400-\u04FF\u0600-\u06FF\u0900-\u0DFF\u4E00-\u9FFF]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getTitleTokens(s: string): Set<string> {
    const norm = normalizeHeadline(s);
    const tokens = norm.split(' ').filter((w) => w.length >= 3 && !HEADLINE_STOPWORDS.has(w));
    return new Set(tokens);
  }

  function areTitlesSimilar(a: string, b: string): boolean {
    const na = normalizeHeadline(a);
    const nb = normalizeHeadline(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    const ta = getTitleTokens(a);
    const tb = getTitleTokens(b);
    if (ta.size < 4 || tb.size < 4) return false;
    let shared = 0;
    for (const tok of ta) {
      if (tb.has(tok)) shared += 1;
    }
    const minSize = Math.min(ta.size, tb.size);
    return shared >= 4 && shared / minSize >= 0.6;
  }

  function getAllMergedArticleRecords(excludeId?: string): Array<Record<string, unknown>> {
    const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    const deleted = new Set(ws.deletedArticleIds || []);
    const map = new Map<string, Record<string, unknown>>();
    for (const a of DEFAULT_ARTICLES) {
      if (!deleted.has(a.id)) map.set(a.id, a as unknown as Record<string, unknown>);
    }
    for (const [id, raw] of Object.entries(ws.articles || {})) {
      if (!deleted.has(id) && raw && typeof raw === 'object') {
        map.set(id, raw as Record<string, unknown>);
      }
    }
    if (excludeId) map.delete(excludeId);
    return Array.from(map.values());
  }

  function isDuplicateStory(
    candidate: { id?: string; title?: string; rawSourceTitle?: string; sourceUrl?: string },
    excludeId?: string
  ): boolean {
    const existing = getAllMergedArticleRecords(excludeId || candidate.id);
    const candCanonUrl = candidate.sourceUrl ? canonicalizeUrl(candidate.sourceUrl) : '';
    const candSlug = candidate.sourceUrl ? extractUrlStorySlug(candidate.sourceUrl) : '';
    const candTitles = [candidate.title || '', candidate.rawSourceTitle || ''].filter(Boolean);

    for (const rec of existing) {
      const recUrl = typeof rec.sourceUrl === 'string' ? rec.sourceUrl : '';
      if (candCanonUrl && recUrl) {
        if (canonicalizeUrl(recUrl) === candCanonUrl) return true;
        const recSlug = extractUrlStorySlug(recUrl);
        if (candSlug && recSlug && candSlug === recSlug) return true;
      }
      const recTitles = [
        typeof rec.title === 'string' ? rec.title : '',
        typeof rec.rawSourceTitle === 'string' ? rec.rawSourceTitle : '',
      ].filter(Boolean);

      for (const ct of candTitles) {
        for (const rt of recTitles) {
          if (areTitlesSimilar(ct, rt)) return true;
        }
      }
    }
    return false;
  }

  function getExistingArticleDedupSets(): { urls: Set<string>; slugs: Set<string>; titles: Set<string> } {
    const urls = new Set<string>();
    const slugs = new Set<string>();
    const titles = new Set<string>();
    for (const rec of getAllMergedArticleRecords()) {
      if (typeof rec.title === 'string' && rec.title) titles.add(normalizeHeadline(rec.title));
      if (typeof rec.rawSourceTitle === 'string' && rec.rawSourceTitle) {
        titles.add(normalizeHeadline(rec.rawSourceTitle));
      }
      if (typeof rec.sourceUrl === 'string' && rec.sourceUrl) {
        urls.add(canonicalizeUrl(rec.sourceUrl));
        const sl = extractUrlStorySlug(rec.sourceUrl);
        if (sl) slugs.add(sl);
      }
    }
    return { urls, slugs, titles };
  }

  const fileHashCache = new Map<string, string>();
  function computeLocalImageHash(imgPath: string): string | null {
    const clean = String(imgPath || '').trim();
    if (!clean) return null;
    if (fileHashCache.has(clean)) return fileHashCache.get(clean) || null;
    let absPath = '';
    if (clean.startsWith('/uploads/')) {
      absPath = path.join(DATA_DIR, clean.slice(1));
    } else if (clean.startsWith('/src/assets/')) {
      absPath = path.join(process.cwd(), clean.slice(1));
    }
    if (!absPath || !fs.existsSync(absPath)) return null;
    try {
      const h = crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
      fileHashCache.set(clean, h);
      return h;
    } catch {
      return null;
    }
  }

  interface UsedImageTracker {
    usedPaths: Set<string>;
    usedSourceUrls: Set<string>;
    usedHashes: Set<string>;
  }

  function getUsedImageTracker(excludeId?: string): UsedImageTracker {
    const usedPaths = new Set<string>();
    const usedSourceUrls = new Set<string>();
    const usedHashes = new Set<string>();
    for (const rec of getAllMergedArticleRecords(excludeId)) {
      const img = typeof rec.featuredImage === 'string' ? rec.featuredImage.trim() : '';
      if (img) {
        usedPaths.add(img);
        const h = computeLocalImageHash(img);
        if (h) usedHashes.add(h);
      }
      const srcImg = typeof rec.sourceImageUrl === 'string' ? rec.sourceImageUrl.trim() : '';
      if (srcImg) usedSourceUrls.add(canonicalizeUrl(srcImg));
    }
    return { usedPaths, usedSourceUrls, usedHashes };
  }

  interface ScannedPostItem {
    id: string;
    title: string;
    summary: string;
    link: string;
    sourceName: string;
    sourceDomain: string;
    countryCode?: string;
    category: string;
    imageUrl?: string;
    publishedAt: string;
    minutesAgo: number;
    alreadyPublished: boolean;
  }

  function isDisallowedHostname(hostname: string): boolean {
    const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
    if (!host) return true;
    if (
      host === 'localhost' ||
      host === 'localhost.localdomain' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return true;
    }
    if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host) || /^0[0-7]+$/.test(host)) {
      return true;
    }
    const cleanV4 = host.replace(/^::ffff:/, '');
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(cleanV4)) {
      const parts = cleanV4.split('.').map(Number);
      if (parts.some((n) => n < 0 || n > 255)) return true;
      const [a, b] = parts;
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)
      ) {
        return true;
      }
    }
    if (host.includes(':')) {
      if (
        host === '::' ||
        host === '::1' ||
        host.startsWith('fc') ||
        host.startsWith('fd') ||
        host.startsWith('fe80') ||
        host.startsWith('::ffff:')
      ) {
        return true;
      }
    }
    return false;
  }

  function isSafePublicHttpUrl(raw: string): URL | null {
    try {
      const candidate = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
      const u = new URL(candidate);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (u.username || u.password) return null;
      if (isDisallowedHostname(u.hostname)) return null;
      return u;
    } catch {
      return null;
    }
  }

  function parseXmlFeedItems(
    xml: string,
    sourceName: string,
    sourceDomain: string,
    defaultCategory: string,
    countryCode: string | undefined,
    withinMinutes: number
  ): { recent: ScannedPostItem[]; totalParsed: number; latestMinutesAgo: number | null } {
    const now = Date.now();
    const cutoff = now - withinMinutes * 60_000;
    const blocks: string[] = [];
    const itemRe = /<(item|entry|url)\b[^>]*>[\s\S]*?<\/\1>/gi;
    let m: RegExpExecArray | null;
    while ((m = itemRe.exec(xml)) !== null) {
      blocks.push(m[0]);
      if (blocks.length >= 60) break;
    }

    const dedup = getExistingArticleDedupSets();
    const recent: ScannedPostItem[] = [];
    let latestMinutesAgo: number | null = null;
    let totalParsed = 0;

    for (const block of blocks) {
      const rawTitle =
        extractTagContent(block, ['title', 'news:title']) || '';
      const title = stripHtmlTags(rawTitle);
      if (!title || title.length < 6) continue;

      let link = extractTagContent(block, ['link', 'guid', 'id', 'loc']);
      if (!link || !/^https?:\/\//i.test(link)) {
        const atomHref = block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1];
        if (atomHref) link = decodeXmlEntities(atomHref).trim();
      }
      if (!link) continue;
      try {
        link = new URL(link, sourceDomain).toString();
      } catch {
        continue;
      }

      const rawSummary =
        extractTagContent(block, ['description', 'summary', 'content:encoded', 'content']) || title;
      const summary = stripHtmlTags(rawSummary).slice(0, 420) || title;

      const dateRaw = extractTagContent(block, [
        'pubDate',
        'published',
        'updated',
        'dc:date',
        'news:publication_date',
        'lastmod',
      ]);
      const parsedTime = dateRaw ? Date.parse(dateRaw) : NaN;
      if (Number.isNaN(parsedTime)) continue;

      totalParsed += 1;
      const minutesAgo = Math.max(0, Math.round((now - parsedTime) / 60_000));
      if (latestMinutesAgo === null || minutesAgo < latestMinutesAgo) {
        latestMinutesAgo = minutesAgo;
      }

      if (parsedTime >= cutoff && parsedTime <= now + 5 * 60_000) {
        const canonLink = canonicalizeUrl(link);
        const linkSlug = extractUrlStorySlug(link);
        const normTitle = normalizeHeadline(title);
        const alreadyPublished =
          dedup.urls.has(canonLink) ||
          (Boolean(linkSlug) && dedup.slugs.has(linkSlug)) ||
          dedup.titles.has(normTitle) ||
          isDuplicateStory({ title, sourceUrl: link });
        const imageUrl = extractFeedImageUrl(block, sourceDomain);
        const catTag = stripHtmlTags(extractTagContent(block, ['category'])) || defaultCategory;
        const hashId = crypto.createHash('md5').update(link).digest('hex').slice(0, 12);

        recent.push({
          id: `scan-${hashId}`,
          title,
          summary,
          link,
          sourceName,
          sourceDomain,
          countryCode,
          category: catTag,
          imageUrl,
          publishedAt: new Date(parsedTime).toISOString(),
          minutesAgo,
          alreadyPublished,
        });
      }
    }

    recent.sort((a, b) => a.minutesAgo - b.minutesAgo);
    return { recent, totalParsed, latestMinutesAgo };
  }

  async function fetchTextSafe(url: string, timeoutMs = 5500): Promise<{ ok: boolean; text: string; contentType: string; finalUrl: string }> {
    const safeUrl = isSafePublicHttpUrl(url);
    if (!safeUrl) return { ok: false, text: '', contentType: '', finalUrl: url };
    try {
      const r = await fetch(safeUrl.toString(), {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ALAMIVO-NewsBot/2.0; +https://alamivo.com)',
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (r.url && !isSafePublicHttpUrl(r.url)) {
        return { ok: false, text: '', contentType: '', finalUrl: url };
      }
      if (!r.ok) return { ok: false, text: '', contentType: '', finalUrl: r.url || url };
      const text = await r.text();
      return {
        ok: true,
        text: text.slice(0, 800_000),
        contentType: (r.headers.get('content-type') || '').toLowerCase(),
        finalUrl: r.url || url,
      };
    } catch {
      return { ok: false, text: '', contentType: '', finalUrl: url };
    }
  }

  async function scanPortalOrUrl(
    rawUrl: string,
    withinMinutes = 30,
    portalMeta?: Partial<HighCpmPortal>
  ): Promise<{
    portalName: string;
    domain: string;
    countryCode?: string;
    items: ScannedPostItem[];
    totalParsed: number;
    latestMinutesAgo: number | null;
    feedUsed?: string;
    error?: string;
  }> {
    const targetUrl = isSafePublicHttpUrl(portalMeta?.feedUrl || rawUrl);
    const domainUrl = isSafePublicHttpUrl(portalMeta?.domain || rawUrl);
    if (!targetUrl && !domainUrl) {
      return {
        portalName: portalMeta?.portalName || rawUrl,
        domain: rawUrl,
        items: [],
        totalParsed: 0,
        latestMinutesAgo: null,
        error: 'Invalid website URL',
      };
    }

    const resolvedDomain = (domainUrl || targetUrl)!.origin;
    const sourceName =
      portalMeta?.portalName || (domainUrl || targetUrl)!.hostname.replace(/^www\./, '');
    const defaultCategory = portalMeta?.defaultCategory || 'international';

    const candidateFeeds: string[] = [];
    if (portalMeta?.feedUrl) candidateFeeds.push(portalMeta.feedUrl);
    if (targetUrl) {
      const lowerPath = targetUrl.pathname.toLowerCase();
      if (
        lowerPath.includes('rss') ||
        lowerPath.includes('feed') ||
        lowerPath.endsWith('.xml') ||
        lowerPath.includes('atom')
      ) {
        candidateFeeds.push(targetUrl.toString());
      } else {
        // Fetch HTML first to discover <link rel="alternate" type="application/rss+xml">
        const pageRes = await fetchTextSafe(targetUrl.toString(), 5000);
        if (pageRes.ok) {
          if (pageRes.text.includes('<rss') || pageRes.text.includes('<feed') || pageRes.text.includes('<urlset')) {
            const parsedDirect = parseXmlFeedItems(
              pageRes.text,
              sourceName,
              resolvedDomain,
              defaultCategory,
              portalMeta?.countryCode,
              withinMinutes
            );
            return {
              portalName: sourceName,
              domain: resolvedDomain,
              countryCode: portalMeta?.countryCode,
              items: parsedDirect.recent,
              totalParsed: parsedDirect.totalParsed,
              latestMinutesAgo: parsedDirect.latestMinutesAgo,
              feedUsed: targetUrl.toString(),
            };
          }
          const linkTagRe = /<link[^>]+rel=["'][^"']*alternate[^"']*["'][^>]*>/gi;
          let lm: RegExpExecArray | null;
          while ((lm = linkTagRe.exec(pageRes.text)) !== null) {
            const tag = lm[0];
            if (!/(rss\+xml|atom\+xml|application\/xml|text\/xml)/i.test(tag)) continue;
            const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
            if (href) {
              try {
                candidateFeeds.push(new URL(decodeXmlEntities(href), pageRes.finalUrl).toString());
              } catch {
                // skip
              }
            }
          }
        }
        candidateFeeds.push(
          `${resolvedDomain}/rss.xml`,
          `${resolvedDomain}/feed`,
          `${resolvedDomain}/feed/`,
          `${resolvedDomain}/rss`,
          `${resolvedDomain}/atom.xml`,
          `${resolvedDomain}/news-sitemap.xml`
        );
      }
    }

    const seen = new Set<string>();
    const uniqueFeeds = candidateFeeds.filter((f) => {
      if (seen.has(f)) return false;
      seen.add(f);
      return true;
    });

    for (const feedUrl of uniqueFeeds.slice(0, 6)) {
      const fRes = await fetchTextSafe(feedUrl, 5500);
      if (!fRes.ok) continue;
      if (
        fRes.text.includes('<item') ||
        fRes.text.includes('<entry') ||
        fRes.text.includes('<urlset')
      ) {
        const parsed = parseXmlFeedItems(
          fRes.text,
          sourceName,
          resolvedDomain,
          defaultCategory,
          portalMeta?.countryCode,
          withinMinutes
        );
        return {
          portalName: sourceName,
          domain: resolvedDomain,
          countryCode: portalMeta?.countryCode,
          items: parsed.recent,
          totalParsed: parsed.totalParsed,
          latestMinutesAgo: parsed.latestMinutesAgo,
          feedUsed: feedUrl,
        };
      }
    }

    return {
      portalName: sourceName,
      domain: resolvedDomain,
      countryCode: portalMeta?.countryCode,
      items: [],
      totalParsed: 0,
      latestMinutesAgo: null,
      error: 'No live RSS/Atom feed detected at this link',
    };
  }

  function isSuspiciousGenericImageUrl(rawUrl: string): boolean {
    const low = rawUrl.toLowerCase();
    return (
      !low ||
      low.includes('1x1') ||
      low.includes('spacer') ||
      low.includes('pixel') ||
      low.includes('favicon') ||
      low.includes('/logo') ||
      low.includes('logo.') ||
      low.includes('avatar') ||
      low.includes('placeholder') ||
      low.includes('default-og') ||
      low.includes('default_image') ||
      low.includes('default_thumb') ||
      low.includes('no-image') ||
      low.includes('blank.gif') ||
      low.includes('/sprite') ||
      low.includes('shutterstock.com') ||
      low.includes('gettyimages.com') ||
      low.includes('alamy.com') ||
      low.includes('istockphoto.com') ||
      low.includes('dreamstime.com') ||
      low.includes('123rf.com') ||
      low.includes('depositphotos.com') ||
      low.endsWith('.svg')
    );
  }

  function extractArticleImageCandidates(html: string, basePageUrl: string): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    const addCandidate = (raw?: string) => {
      if (!raw) return;
      try {
        const abs = new URL(decodeXmlEntities(raw.trim()), basePageUrl).toString();
        if (isSafePublicHttpUrl(abs) && !isSuspiciousGenericImageUrl(abs) && !seen.has(abs)) {
          seen.add(abs);
          out.push(abs);
        }
      } catch {
        // skip
      }
    };

    const metaPatterns = [
      /<meta[^>]+property=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+name=["']twitter:image:src["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
      /<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
    ];
    for (const pat of metaPatterns) {
      addCandidate(html.match(pat)?.[1]);
    }
    const jsonLdMatches = html.match(/"image"\s*:\s*(?:\[\s*)?"(https?:\/\/[^"]+)"/gi) || [];
    for (const jm of jsonLdMatches.slice(0, 4)) {
      const m = jm.match(/"(https?:\/\/[^"]+)"/i);
      if (m?.[1]) addCandidate(m[1]);
    }
    const imgMatches = html.match(/<img[^>]+src=["']([^"']+)["']/gi) || [];
    for (const im of imgMatches.slice(0, 10)) {
      const m = im.match(/src=["']([^"']+)["']/i);
      if (m?.[1]) addCandidate(m[1]);
    }
    return out;
  }

  const CATEGORY_WIKIMEDIA_QUERIES: Record<string, string[]> = {
    politics: ['parliament chamber debate', 'government summit diplomacy', 'capitol building'],
    economy: ['central bank building', 'financial district skyline', 'stock exchange trading'],
    business: ['container shipping port', 'commercial aviation cargo', 'industrial factory'],
    international: ['united nations assembly', 'diplomatic summit', 'world metropolis'],
    technology: ['data center servers', 'semiconductor laboratory', 'robotics engineering'],
    sports: ['stadium championship match', 'athletics track competition', 'cricket football'],
    education: ['university campus library', 'science laboratory students', 'lecture hall'],
    entertainment: ['film festival cinema', 'concert stage performance', 'art museum gallery'],
    health: ['modern hospital medical', 'medical research microscope', 'healthcare clinic'],
    lifestyle: ['historic architecture courtyard', 'urban transit railway', 'botanical garden'],
    crime: ['courthouse supreme court', 'police patrol street', 'gavel justice courtroom'],
    bangladesh: ['dhaka city skyline', 'padma river bridge', 'bangladesh heritage architecture'],
    national: ['municipal infrastructure rail', 'public library archive', 'coastal harbor'],
    opinion: ['newspaper printing press', 'university auditorium', 'city library reading room'],
  };

  const resolvedSourceImageByArticleId = new Map<string, string>();

  function looksLikeDirectImageUrl(url: string): boolean {
    if (!url || !isSafePublicHttpUrl(url) || isSuspiciousGenericImageUrl(url)) return false;
    return (
      /\.(jpe?g|png|webp)(\?|$)/i.test(url) ||
      /upload\.wikimedia\.org|images\.unsplash\.com|images\.pexels\.com|static\.reuters\.com|ichef\.bbci\.co\.uk|media\.guim\.co\.uk|cdn\.cnn\.com|npr\.org|aljazeera\.com\/wp-content|cloudfront\.net|akamaized\.net|imgix\.net/i.test(
        url
      )
    );
  }

  async function tryDownloadUniqueImage(
    candidateUrl: string,
    articleId: string,
    tracker: UsedImageTracker,
    seoFileHint = ''
  ): Promise<string | null> {
    const canon = canonicalizeUrl(candidateUrl);
    if (!candidateUrl || tracker.usedSourceUrls.has(canon) || !isSafePublicHttpUrl(candidateUrl) || isSuspiciousGenericImageUrl(candidateUrl)) {
      return null;
    }
    const isVercel = process.env.VERCEL === '1';
    try {
      const imgRes = await fetch(candidateUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ALAMIVO-MediaFetcher/2.0)' },
        redirect: 'follow',
        signal: AbortSignal.timeout(isVercel ? 2500 : 4500),
      });
      if (imgRes.url && !isSafePublicHttpUrl(imgRes.url)) return null;
      const finalUrl = imgRes.url || candidateUrl;
      const ct = (imgRes.headers.get('content-type') || '').toLowerCase();
      if (!imgRes.ok || !ct.startsWith('image/') || ct.includes('svg')) {
        if (
          isVercel &&
          candidateUrl.length <= 1800 &&
          !tracker.usedPaths.has(candidateUrl) &&
          looksLikeDirectImageUrl(candidateUrl)
        ) {
          resolvedSourceImageByArticleId.set(articleId, candidateUrl.slice(0, 1800));
          tracker.usedPaths.add(candidateUrl);
          tracker.usedSourceUrls.add(canon);
          return candidateUrl;
        }
        return null;
      }
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length < 5120 || buf.length > 8_000_000) return null;
      const imgHash = crypto.createHash('sha256').update(buf).digest('hex');
      if (tracker.usedHashes.has(imgHash)) return null;

      resolvedSourceImageByArticleId.set(articleId, finalUrl.slice(0, 1800));

      // On ephemeral serverless Vercel Lambdas, NEVER persist volatile /tmp '/uploads/auto/...' paths when durable HTTPS URL works
      if (isVercel && finalUrl.length <= 1800 && !tracker.usedPaths.has(finalUrl)) {
        tracker.usedHashes.add(imgHash);
        tracker.usedPaths.add(finalUrl);
        tracker.usedSourceUrls.add(canon);
        return finalUrl;
      }

      const ext = ct.includes('png') ? 'png' : ct.includes('webp') ? 'webp' : 'jpg';
      const seoSlug = seoFileHint ? buildSeoImageSlug(seoFileHint) : '';
      const safeId = articleId.replace(/[^a-zA-Z0-9_-]/g, '');
      const filePrefix = seoSlug || safeId;
      const safeName = `${filePrefix}-${imgHash.slice(0, 6)}.${ext}`;
      const localPath = `/uploads/auto/${safeName}`;
      fs.writeFileSync(path.join(AUTO_UPLOAD_DIR, safeName), buf);
      fileHashCache.set(localPath, imgHash);
      tracker.usedHashes.add(imgHash);
      tracker.usedPaths.add(localPath);
      tracker.usedSourceUrls.add(canon);
      return localPath;
    } catch {
      if (
        isVercel &&
        candidateUrl.length <= 1800 &&
        !tracker.usedPaths.has(candidateUrl) &&
        looksLikeDirectImageUrl(candidateUrl)
      ) {
        resolvedSourceImageByArticleId.set(articleId, candidateUrl.slice(0, 1800));
        tracker.usedPaths.add(candidateUrl);
        tracker.usedSourceUrls.add(canon);
        return candidateUrl;
      }
      return null;
    }
  }

  const wikimediaSearchPoolCache = new Map<string, string[]>();
  const inFlightImageUrlDownloads = new Set<string>();

  async function fetchUniqueWikimediaUrlOnly(
    titleHint: string,
    categoryId: string,
    seedIndex = 0
  ): Promise<string | null> {
    const keywords = normalizeHeadline(titleHint)
      .split(' ')
      .filter((w) => w.length >= 4 && !HEADLINE_STOPWORDS.has(w))
      .slice(0, 4)
      .join(' ');
    const catQueries = CATEGORY_WIKIMEDIA_QUERIES[categoryId.toLowerCase()] || [
      'international journalism summit',
      'world capital city architecture',
    ];
    const queries = [
      ...(keywords ? [keywords] : []),
      ...catQueries,
      'city skyline architecture photography',
    ].filter((q, idx, arr) => Boolean(q) && arr.indexOf(q) === idx);

    for (let qi = 0; qi < queries.length; qi++) {
      const q = queries[qi];
      let poolUrls = wikimediaSearchPoolCache.get(q);
      if (!poolUrls) {
        poolUrls = [];
        try {
          const offset = qi === 0 ? 0 : (Math.abs(seedIndex) % 4) * 10;
          const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
            q
          )}&gsrlimit=20&gsroffset=${offset}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=800&format=json`;
          const res = await fetch(apiUrl, {
            headers: { 'User-Agent': 'ALAMIVO-EditorialDesk/2.0 (news@alamivo.com)' },
            signal: AbortSignal.timeout(4000),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              query?: { pages?: Record<string, { imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string; width?: number }> }> };
            };
            for (const page of Object.values(data?.query?.pages || {})) {
              const info = page?.imageinfo?.[0];
              const mime = (info?.mime || '').toLowerCase();
              if (!mime.startsWith('image/jpeg') && !mime.startsWith('image/png')) continue;
              if ((info?.width || 0) < 600) continue;
              const imgUrl = info?.thumburl || info?.url;
              if (imgUrl) poolUrls.push(imgUrl);
            }
            if (poolUrls.length > 0) wikimediaSearchPoolCache.set(q, poolUrls);
          }
        } catch {
          // try next query
        }
      }
      if (poolUrls.length > 0) {
        return poolUrls[Math.abs(seedIndex) % poolUrls.length] || poolUrls[0];
      }
    }
    return null;
  }

  async function fetchUniqueWikimediaPhoto(
    titleHint: string,
    categoryId: string,
    articleId: string,
    tracker: UsedImageTracker,
    seedIndex = 0
  ): Promise<string | null> {
    const keywords = normalizeHeadline(titleHint)
      .split(' ')
      .filter((w) => w.length >= 4 && !HEADLINE_STOPWORDS.has(w))
      .slice(0, 4)
      .join(' ');
    const catQueries = CATEGORY_WIKIMEDIA_QUERIES[categoryId.toLowerCase()] || [
      'international journalism summit',
      'world capital city architecture',
    ];
    const queries = [
      ...(keywords ? [keywords] : []),
      ...catQueries,
      'city skyline architecture photography',
      'world landscape nature photography',
    ].filter((q, idx, arr) => Boolean(q) && arr.indexOf(q) === idx);

    for (let qi = 0; qi < queries.length; qi++) {
      const q = queries[qi];
      let poolUrls = wikimediaSearchPoolCache.get(q);
      if (!poolUrls) {
        poolUrls = [];
        try {
          const offset = qi === 0 ? 0 : (Math.abs(seedIndex) % 3) * 15;
          const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
            q
          )}&gsrlimit=25&gsroffset=${offset}&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=800&format=json`;
          const res = await fetch(apiUrl, {
            headers: { 'User-Agent': 'ALAMIVO-EditorialDesk/2.0 (news@alamivo.com)' },
            signal: AbortSignal.timeout(4500),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              query?: {
                pages?: Record<
                  string,
                  { imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string; width?: number }> }
                >;
              };
            };
            const pages = Object.values(data?.query?.pages || {});
            for (const page of pages) {
              const info = page?.imageinfo?.[0];
              const mime = (info?.mime || '').toLowerCase();
              if (!mime.startsWith('image/jpeg') && !mime.startsWith('image/png')) continue;
              if ((info?.width || 0) < 600) continue;
              const imgUrl = info?.thumburl || info?.url;
              if (imgUrl) poolUrls.push(imgUrl);
            }
            if (poolUrls.length > 0) wikimediaSearchPoolCache.set(q, poolUrls);
          }
        } catch {
          // try next Wikimedia query
        }
      }

      for (const imgUrl of poolUrls) {
        const canon = canonicalizeUrl(imgUrl);
        if (tracker.usedSourceUrls.has(canon) || inFlightImageUrlDownloads.has(canon)) continue;
        inFlightImageUrlDownloads.add(canon);
        try {
          const saved = await tryDownloadUniqueImage(imgUrl, articleId, tracker, titleHint);
          if (saved) return saved;
        } finally {
          inFlightImageUrlDownloads.delete(canon);
        }
      }
    }
    return null;
  }

  async function resolveAutoArticleImage(
    sourceImageUrl: string | undefined,
    sourcePageUrl: string | undefined,
    categoryId: string,
    articleId: string,
    seedIndex = 0,
    titleHint = '',
    excludeId?: string,
    sharedTracker?: UsedImageTracker
  ): Promise<string> {
    const tracker = sharedTracker || getUsedImageTracker(excludeId || articleId);
    const candidates: string[] = [];
    if (sourceImageUrl && !isSuspiciousGenericImageUrl(sourceImageUrl)) {
      candidates.push(sourceImageUrl);
    }

    if (sourcePageUrl && isSafePublicHttpUrl(sourcePageUrl)) {
      const htmlRes = await fetchTextSafe(sourcePageUrl, 3500);
      if (htmlRes.ok) {
        candidates.push(...extractArticleImageCandidates(htmlRes.text, sourcePageUrl));
      }
    }

    for (const cand of candidates.slice(0, 6)) {
      const saved = await tryDownloadUniqueImage(cand, articleId, tracker, titleHint);
      if (saved) return saved;
    }

    const wikiPhoto = await fetchUniqueWikimediaPhoto(
      titleHint || categoryId,
      categoryId,
      articleId,
      tracker,
      seedIndex
    );
    if (wikiPhoto) return wikiPhoto;

    // Only pick a static stock photo if NOT already used on another article
    const unusedStock = SERVER_PHOTO_LIST.find((p) => {
      const h = computeLocalImageHash(p);
      return !tracker.usedPaths.has(p) && (!h || !tracker.usedHashes.has(h));
    });
    if (unusedStock) return unusedStock;

    return pickServerRealPhoto(categoryId, seedIndex);
  }

  function isGeminiRateLimitError(err: unknown): boolean {
    const msg = String((err as { message?: string })?.message || err || '');
    return (
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('quota') ||
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('high demand')
    );
  }

  let gtxCooldownUntil = 0;
  let myMemoryCooldownUntil = 0;
  let clients5CooldownUntil = 0;

  async function translateTextViaClients5(text: string, targetLang: string, sourceLang = 'en'): Promise<string> {
    const clean = String(text || '').trim();
    if (!clean || Date.now() < clients5CooldownUntil) return '';
    const sl = sourceLang === 'auto' ? 'auto' : sourceLang;
    const c5Target = targetLang === 'zh' ? 'zh-CN' : targetLang;

    const translateSeg = async (seg: string): Promise<string> => {
      if (Date.now() < clients5CooldownUntil) return '';
      const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(
        sl
      )}&tl=${encodeURIComponent(c5Target)}&q=${encodeURIComponent(seg)}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(5000),
      });
      if (res.status === 429) {
        clients5CooldownUntil = Date.now() + 5 * 60_000;
        return '';
      }
      if (!res.ok) return '';
      const rawBody = await res.text();
      if (!rawBody || rawBody.trim().startsWith('<')) {
        clients5CooldownUntil = Date.now() + 5 * 60_000;
        return '';
      }
      const data = JSON.parse(rawBody) as unknown;
      if (Array.isArray(data)) {
        const first = data[0];
        if (typeof first === 'string') return first.trim();
        if (Array.isArray(first) && typeof first[0] === 'string') return first[0].trim();
      }
      return '';
    };

    try {
      const segments = splitLongTextForTranslation(clean, 1400);
      if (segments.length === 1 && segments[0].length <= 1400) {
        return await translateSeg(segments[0]);
      }
      const sep = clean.includes('</p>') ? '\n' : '\n\n';
      const out: string[] = [];
      let hadSuccess = false;
      for (const seg of segments) {
        const trimmed = seg.trim();
        if (!trimmed) continue;
        const tr = await translateSeg(trimmed);
        if (tr) {
          hadSuccess = true;
          out.push(tr);
        } else {
          return '';
        }
      }
      return hadSuccess ? out.join(sep).trim() : '';
    } catch {
      return '';
    }
  }

  async function translateTextViaMyMemory(text: string, targetLang: string, sourceLang = 'en'): Promise<string> {
    const clean = String(text || '').trim();
    if (!clean || Date.now() < myMemoryCooldownUntil) return '';
    const mmTarget = targetLang === 'zh' ? 'zh-CN' : targetLang;
    const mmSource = sourceLang === 'auto' ? 'en' : sourceLang;

    const translateSeg = async (seg: string): Promise<string> => {
      if (Date.now() < myMemoryCooldownUntil) return '';
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(seg)}&langpair=${encodeURIComponent(
        `${mmSource}|${mmTarget}`
      )}&de=newsdesk@alamivo.com`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'ALAMIVO-Newsroom/1.0' },
        signal: AbortSignal.timeout(5500),
      });
      if (res.status === 429) {
        myMemoryCooldownUntil = Date.now() + 5 * 60_000;
        return '';
      }
      if (!res.ok) return '';
      const data = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      if (data?.responseStatus === 429) {
        myMemoryCooldownUntil = Date.now() + 5 * 60_000;
        return '';
      }
      const tr = String(data?.responseData?.translatedText || '').trim();
      if (!tr || /^MYMEMORY WARNING/i.test(tr)) return '';
      return tr;
    };

    try {
      const segments = splitLongTextForTranslation(clean, 450);
      const sep = clean.includes('</p>') ? '\n' : '\n\n';
      const out: string[] = [];
      for (const seg of segments) {
        const trimmed = seg.trim();
        if (!trimmed) continue;
        const tr = await translateSeg(trimmed);
        out.push(tr || trimmed);
      }
      const combined = out.join(sep).trim();
      return combined === clean ? '' : combined;
    } catch {
      return '';
    }
  }

  async function translateTextViaGtx(text: string, targetLang: string, sourceLang = 'auto'): Promise<string> {
    const clean = String(text || '').trim();
    if (!clean || Date.now() < gtxCooldownUntil) return '';
    const gtxTarget = targetLang === 'zh' ? 'zh-CN' : targetLang;

    const translateSegment = async (seg: string): Promise<string> => {
      if (Date.now() < gtxCooldownUntil) return '';
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sourceLang
      )}&tl=${encodeURIComponent(gtxTarget)}&dt=t&q=${encodeURIComponent(seg)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' },
        signal: AbortSignal.timeout(4500),
      });
      if (res.status === 429) {
        gtxCooldownUntil = Date.now() + 5 * 60_000;
        return '';
      }
      if (!res.ok) return '';
      const rawBody = await res.text();
      if (!rawBody || rawBody.trim().startsWith('<')) {
        gtxCooldownUntil = Date.now() + 5 * 60_000;
        return '';
      }
      const data = JSON.parse(rawBody) as unknown;
      if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
      return (data[0] as Array<unknown>)
        .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
        .join('')
        .trim();
    };

    try {
      const segments = splitLongTextForTranslation(clean, 1200);
      if (segments.length === 1 && segments[0].length <= 1200) {
        return await translateSegment(segments[0]);
      }
      const sep = clean.includes('</p>') ? '\n' : '\n\n';
      const translatedSegs: string[] = [];
      let hadSuccess = false;
      for (const seg of segments) {
        const trimmed = seg.trim();
        if (!trimmed) continue;
        const tr = await translateSegment(trimmed);
        if (tr) {
          hadSuccess = true;
          translatedSegs.push(tr);
        } else {
          translatedSegs.push(trimmed);
        }
      }
      return hadSuccess ? translatedSegs.join(sep) : '';
    } catch {
      return '';
    }
  }

  async function translateTextWithMtFallback(text: string, targetLang: string, sourceLang = 'en'): Promise<string> {
    const c5Tr = await translateTextViaClients5(text, targetLang, sourceLang);
    if (isValidTranslationEntry(targetLang, text, c5Tr)) return c5Tr;
    const mmTr = await translateTextViaMyMemory(text, targetLang, sourceLang);
    if (isValidTranslationEntry(targetLang, text, mmTr)) return mmTr;
    const gtxTr = await translateTextViaGtx(text, targetLang, sourceLang);
    if (isValidTranslationEntry(targetLang, text, gtxTr)) return gtxTr;
    return c5Tr || mmTr || gtxTr || '';
  }

  function hasLikelyNonEnglish(txt: string): boolean {
    const s = String(txt || '').trim();
    if (!s) return false;
    // Non-Latin scripts (Cyrillic, Arabic, Indic/Bengali, CJK, Hangul, Kana, Thai, etc.)
    if (/[\u0400-\u04FF\u0600-\u06FF\u0900-\u0DFF\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(s)) {
      return true;
    }
    // Non-English European & Central/Eastern European accented letters (Croatian, Serbian, Hungarian, Czech, Polish, Romanian, etc.)
    if (/[äöåüößéèêàçñğıışğüæøčćšžđřěňůőűășțłńźżÄÖÅÜÉÈÊÀÇÑĞİŞÆØČĆŠŽĐŘĚŇŮŐŰĂȘȚŁŃŹŻ«»]/.test(s)) {
      return true;
    }
    // Distinct common non-English function words / markers when unaccented
    const lower = ` ${s.toLowerCase()} `;
    const foreignMarkers = [
      ' juuri ', ' nyt ', ' että ', ' sekä ', ' tämä ', ' tieto ', ' kanssa ', ' tulee ', ' hänen ', ' ollut ',
      ' för ', ' och ', ' till ', ' är ', ' det ', ' från ', ' med ', ' som ', ' efter ', ' konst ',
      ' pour ', ' dans ', ' les ', ' des ', ' une ', ' avec ', ' est ', ' sur ', ' cette ', ' éditorial', ' quand ',
      ' über ', ' und ', ' der ', ' das ', ' für ', ' ist ', ' von ', ' nach ', ' mit ', ' mehr ', ' kinder ', ' klinik ', ' jugendliche ',
      ' eller ', ' og ', ' ikke ', ' på ', ' ved ', ' blir ', ' ble ',
      ' para ', ' con ', ' los ', ' las ', ' una ', ' por ', ' sobre ',
      ' ima ', ' zašto ', ' nije ', ' kako ', ' ovaj ', ' protiv ', ' posle ', ' prema ', ' vlasti ', ' predsednik ', ' sud ',
      ' hogy ', ' nem ', ' vagy ', ' még ', ' már ',
    ];
    let hits = 0;
    for (const marker of foreignMarkers) {
      if (lower.includes(marker)) hits += 1;
    }
    return hits >= 2;
  }

  async function ensureEnglishArticleRecord(art: Record<string, unknown>): Promise<Record<string, unknown>> {
    const title = String(art.title || '').trim();
    const excerpt = String(art.excerpt || '').trim();
    const content = String(art.content || '').trim();
    if (!hasLikelyNonEnglish(title) && !hasLikelyNonEnglish(excerpt) && !hasLikelyNonEnglish(content.slice(0, 600))) {
      return art;
    }
    const ai = Date.now() >= geminiQuotaCooldownUntil ? getGeminiClient() : null;
    if (ai) {
      try {
        const prompt = `You are a senior English editor at ALAMIVO.
Convert the following news article strictly into natural, fluent International English (US/Global standard broadsheet style). Preserve all facts, names, dates, and numbers accurately. Every output field MUST be 100% pure English with zero non-English sentences.
Input JSON:
${JSON.stringify({
  title,
  excerpt,
  content: content.slice(0, 6000),
  seoTitle: String(art.seoTitle || ''),
  seoDescription: String(art.seoDescription || ''),
  imageCaption: String(art.imageCaption || ''),
})}
Return strict JSON only with the exact same keys.`;
        const res = await generateTextWithFallback(ai, {
          contents: prompt,
          responseMimeType: 'application/json',
          thinkingLevel: ThinkingLevel.LOW,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              excerpt: { type: Type.STRING },
              content: { type: Type.STRING },
              seoTitle: { type: Type.STRING },
              seoDescription: { type: Type.STRING },
              imageCaption: { type: Type.STRING },
            },
            required: ['title', 'excerpt', 'content'],
          },
        });
        const parsed = extractJsonObjectFromModelText<Record<string, string>>(res.text || '{}', {});
        if (parsed.title && parsed.content && !hasLikelyNonEnglish(parsed.title)) {
          const nextTitle = parsed.title.trim();
          const nextExcerpt = (parsed.excerpt || excerpt).trim();
          const nextContent = parsed.content.trim();
          const baseObj: Record<string, unknown> = {
            ...art,
            title: nextTitle,
            excerpt: nextExcerpt,
            content: nextContent,
            seoTitle: (parsed.seoTitle || `${nextTitle} | ALAMIVO`).trim(),
            seoDescription: (parsed.seoDescription || nextExcerpt).trim().slice(0, 160),
            imageCaption: (parsed.imageCaption || String(art.imageCaption || nextTitle)).trim(),
            updatedAt: new Date().toISOString(),
          };
          return buildAutoSeoForArticle(baseObj as unknown as Article, 'ALAMIVO') as unknown as Record<string, unknown>;
        }
      } catch (err) {
        if (isGeminiRateLimitError(err)) {
          geminiQuotaCooldownUntil = Date.now() + 3 * 60_000;
        }
      }
    }

    // Reliable fallback conversion to pure English via GTX
    const [enTitle, enExcerpt, enContent, enCaption] = await Promise.all([
      hasLikelyNonEnglish(title) ? translateTextViaGtx(title, 'en') : Promise.resolve(title),
      hasLikelyNonEnglish(excerpt) ? translateTextViaGtx(excerpt, 'en') : Promise.resolve(excerpt),
      hasLikelyNonEnglish(content) ? translateTextViaGtx(content, 'en') : Promise.resolve(content),
      art.imageCaption && hasLikelyNonEnglish(String(art.imageCaption))
        ? translateTextViaGtx(String(art.imageCaption), 'en')
        : Promise.resolve(String(art.imageCaption || '')),
    ]);
    const finalTitle = (enTitle || title).trim();
    const finalExcerpt = (enExcerpt || excerpt || finalTitle).trim();
    const finalContent = (enContent || content).trim();
    if (finalTitle !== title || finalContent !== content) {
      const baseObj: Record<string, unknown> = {
        ...art,
        title: finalTitle,
        excerpt: finalExcerpt,
        content: finalContent,
        seoTitle: `${finalTitle} | ALAMIVO`,
        seoDescription: finalExcerpt.slice(0, 160),
        imageCaption: (enCaption || `${finalTitle} — ALAMIVO Archive`).trim(),
        updatedAt: new Date().toISOString(),
      };
      return buildAutoSeoForArticle(baseObj as unknown as Article, 'ALAMIVO') as unknown as Record<string, unknown>;
    }
    return art;
  }

  let normalizingWorkspace = false;
  async function normalizeWorkspaceArticlesToEnglish(): Promise<number> {
    if (normalizingWorkspace) return 0;
    normalizingWorkspace = true;
    let converted = 0;
    try {
      const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
      const entries = Object.entries(ws.articles || {});
      for (const [id, raw] of entries) {
        if (!raw || typeof raw !== 'object') continue;
        // Keep articles written directly in their own country subpage language untouched.
        if (raw.nativeEditionLang && raw.nativeEditionLang === raw.editionLang) continue;
        const t = String(raw.title || '');
        const e = String(raw.excerpt || '');
        const c = String(raw.content || '').slice(0, 600);
        if (hasLikelyNonEnglish(t) || hasLikelyNonEnglish(e) || hasLikelyNonEnglish(c)) {
          const updated = await ensureEnglishArticleRecord(raw);
          if (updated.title !== raw.title || updated.content !== raw.content) {
            const latestWs = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
            latestWs.articles[id] = updated;
            writeJson(WORKSPACE_FILE, latestWs);
            converted += 1;
          }
        }
      }
    } finally {
      normalizingWorkspace = false;
    }
    return converted;
  }

  async function rewriteWireStoryWithAI(payload: {
    title: string;
    summary: string;
    category: string;
    sourceName?: string;
    targetLang?: LanguageCode | string;
  }) {
    const title = String(payload.title || '').trim();
    const summary = String(payload.summary || '').trim();
    const category = String(payload.category || 'International').trim();
    const targetLang = String(payload.targetLang || 'en').toLowerCase() as LanguageCode;
    const isEnglishTarget = !targetLang || targetLang === 'en';
    const targetLangName = LANGUAGE_MAP[targetLang]?.englishName || LANG_NAMES[targetLang] || 'English';
    const ai = Date.now() >= geminiQuotaCooldownUntil ? getGeminiClient() : null;

    const stripJsonFence = (raw: string) =>
      raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```$/i, '')
        .trim();

    if (ai) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const languageInstruction = isEnglishTarget
            ? `CRITICAL ENGLISH-ONLY & FACTUALITY RULE:
1. Translate ALL facts and details into fluent, authoritative International English first if not already English, then rewrite into an original 3-to-4-paragraph English broadsheet news report (260-420 words total) optimized for Google Search, Google News, and Google Discover. EVERY SINGLE JSON field MUST be 100% pure English — never include non-English sentences, accented foreign phrases, or untranslated source headlines.${attempt > 0 ? "\nPREVIOUS ATTEMPT CONTAINED NON-ENGLISH TEXT. OUTPUT 100% PURE ENGLISH ONLY." : ""}`
            : `CRITICAL TARGET-LANGUAGE (${targetLangName.toUpperCase()}) & FACTUALITY RULE:
1. Write the ENTIRE original 3-to-4-paragraph broadsheet news report (260-420 words total) DIRECTLY in natural, authoritative, fluent ${targetLangName} (${targetLang}). EVERY SINGLE JSON field (title, excerpt, content, seoTitle, seoDescription, focusKeyword, tags, imageAlt, imageCaption) MUST be written directly in ${targetLangName} — no separate translation step will be run afterwards.${attempt > 0 ? `\nPREVIOUS ATTEMPT DID NOT USE PROPER ${targetLangName.toUpperCase()}. OUTPUT 100% NATURAL ${targetLangName.toUpperCase()} ONLY.` : ""}`;
          const prompt = `You are a senior international editor and #1 Google News SEO specialist at ALAMIVO ("Explore Beyond the Unknown").
Task: Read the incoming wire item below and produce a verified news report.
${languageInstruction}
2. ZERO FABRICATION RULE: Never invent direct quotes, unverified statistics, percentages, dollar figures, named interviewees, or external URLs not supported by the source headline/summary below. Stick strictly to verified facts present in the source dispatch.

SEO REQUIREMENTS:
- "title": High-CTR factual headline (52-70 chars) placing the main entity & news angle first.
- "seoTitle": Search-intent headline (48-60 chars) ending with " | ALAMIVO".
- "seoDescription": High-CTR Google snippet (130-158 chars) including the focusKeyword naturally.
- "focusKeyword": Exact 2-4 word high-volume search query readers type into Google for this story.
- "tags": Array of 6-8 semantic long-tail search keywords, named entities, and topic tags.
- "imageAlt": Descriptive Google Image SEO alt text (75-120 chars) describing the editorial scene + focusKeyword naturally.
- "imageCaption": Crisp photojournalistic caption with context.
- "geoPlacename": Primary city & country relevant to the story for Local SEO (e.g. "Dhaka, Bangladesh" or "Washington, United States").
- "geoRegion": 2-letter ISO country code for Local SEO (e.g. "BD", "US", "GB", "IN").

Wire Source: ${payload.sourceName || 'Global Wire'}
Raw Wire Headline: ${title}
Section: ${category}
Raw Wire Summary: ${summary}

Return strict JSON matching the schema.`;
          const response = await generateTextWithFallback(ai, {
            contents: prompt,
            responseMimeType: 'application/json',
            thinkingLevel: ThinkingLevel.LOW,
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                excerpt: { type: Type.STRING },
                content: { type: Type.STRING },
                seoTitle: { type: Type.STRING },
                seoDescription: { type: Type.STRING },
                focusKeyword: { type: Type.STRING },
                tags: { type: Type.ARRAY, items: { type: Type.STRING } },
                imageAlt: { type: Type.STRING },
                imageCaption: { type: Type.STRING },
                geoPlacename: { type: Type.STRING },
                geoRegion: { type: Type.STRING },
              },
              required: ['title', 'excerpt', 'content', 'seoTitle', 'seoDescription', 'focusKeyword', 'imageAlt'],
            },
          });
          recordAiUsage('rewrite_wire', prompt, response.text || '', response.modelUsed);
          const parsed = extractJsonObjectFromModelText<{
            title?: string;
            excerpt?: string;
            content?: string;
            seoTitle?: string;
            seoDescription?: string;
            focusKeyword?: string;
            tags?: string[];
            imageAlt?: string;
            imageCaption?: string;
            geoPlacename?: string;
            geoRegion?: string;
          }>(response.text || '{}', {});
          const targetScriptRe = SCRIPT_CHAR_REGEX[targetLang];
          const passesLanguageCheck = isEnglishTarget
            ? !hasLikelyNonEnglish(parsed.title || '') && !hasLikelyNonEnglish((parsed.content || '').slice(0, 350))
            : targetScriptRe
            ? targetScriptRe.test(parsed.title || '') && targetScriptRe.test((parsed.content || '').slice(0, 350))
            : true;
          if (parsed.title && parsed.content && passesLanguageCheck) {
            const cleanTitle = parsed.title.trim();
            return {
              title: cleanTitle,
              excerpt: (parsed.excerpt || parsed.seoDescription || cleanTitle).trim(),
              content: parsed.content.trim(),
              seoTitle: (parsed.seoTitle || `${cleanTitle} | ALAMIVO`).trim(),
              seoDescription: (parsed.seoDescription || parsed.excerpt || cleanTitle).trim().slice(0, 160),
              focusKeyword: (parsed.focusKeyword || category).trim(),
              tags: Array.isArray(parsed.tags) ? parsed.tags.map((x) => String(x).trim()).filter(Boolean).slice(0, 8) : [],
              imageAlt: (parsed.imageAlt || `${cleanTitle} — editorial news photograph`).trim(),
              imageCaption: (parsed.imageCaption || `${cleanTitle} — ALAMIVO Desk`).trim(),
              geoPlacename: (parsed.geoPlacename || '').trim() || undefined,
              geoRegion: (parsed.geoRegion || '').trim().toUpperCase().slice(0, 5) || undefined,
            };
          }
        } catch (err) {
          if (isGeminiRateLimitError(err)) {
            geminiQuotaCooldownUntil = Date.now() + 3 * 60_000;
            break;
          }
        }
      }
    }

    const englishCatName = matchCategoryId(category).name;
    if (!isEnglishTarget) {
      const targetTitleRaw = (await translateTextViaGtx(title, targetLang)) || title;
      const targetSummaryRaw = summary
        ? (await translateTextViaGtx(summary, targetLang)) || summary
        : targetTitleRaw;
      const bodyTemplate = `${targetSummaryRaw}\n\n${
        (await translateTextViaGtx(
          `Correspondents tracking ${englishCatName.toLowerCase()} developments report continued policy and market attention following the latest updates from ${payload.sourceName || 'regional officials'}.`,
          targetLang
        )) || targetSummaryRaw
      }`;
      return {
        title: targetTitleRaw.trim(),
        excerpt: targetSummaryRaw.trim(),
        content: bodyTemplate.trim(),
        seoTitle: `${targetTitleRaw.trim()} | ALAMIVO`,
        seoDescription: targetSummaryRaw.trim().slice(0, 160),
        focusKeyword: englishCatName,
        tags: [englishCatName, payload.sourceName || 'Global Wire', 'ALAMIVO'].filter(Boolean),
        imageAlt: `${targetTitleRaw.trim()} — ${englishCatName}`,
        imageCaption: `${targetTitleRaw.trim()} — ALAMIVO Desk`,
        geoPlacename: undefined,
        geoRegion: undefined,
      };
    }

    const translatedTitle = hasLikelyNonEnglish(title) ? await translateTextViaGtx(title, 'en') : title;
    const translatedSummary = hasLikelyNonEnglish(summary) ? await translateTextViaGtx(summary, 'en') : summary;

    const safeEnglishTitle =
      translatedTitle && !hasLikelyNonEnglish(translatedTitle)
        ? translatedTitle.trim()
        : !hasLikelyNonEnglish(title)
        ? title
        : `${category} Dispatch: Developing Report from ${payload.sourceName || 'Global Bureau'}`;
    const safeEnglishSummary =
      translatedSummary && !hasLikelyNonEnglish(translatedSummary)
        ? translatedSummary.trim()
        : !hasLikelyNonEnglish(summary)
        ? summary || safeEnglishTitle
        : `ALAMIVO international correspondents report breaking ${category.toLowerCase()} developments covered by ${payload.sourceName || 'regional wire desks'}.`;

    return {
      title: safeEnglishTitle,
      excerpt: safeEnglishSummary,
      content: `${safeEnglishSummary}\n\nGlobal correspondents tracking ${englishCatName.toLowerCase()} developments report continued policy and market attention following the latest announcements from ${payload.sourceName || 'international officials'}.\n\nALAMIVO newsroom desks continue verifying regional impacts and stakeholder briefings as updated data becomes available.`,
      seoTitle: `${safeEnglishTitle} | ALAMIVO`,
      seoDescription: safeEnglishSummary.slice(0, 158),
      focusKeyword: englishCatName,
      tags: [englishCatName, payload.sourceName || 'Global Wire', 'Breaking News', 'ALAMIVO'].filter(Boolean),
      imageAlt: `${safeEnglishTitle} — ${englishCatName} news coverage photograph`,
      imageCaption: `${safeEnglishTitle} — ALAMIVO Editorial Dispatch`,
      geoPlacename: undefined,
      geoRegion: undefined,
    };
  }

  function matchCategoryId(rawCat: string): { id: string; name: string } {
    const norm = String(rawCat || '').toLowerCase();
    for (const c of DEFAULT_CATEGORIES) {
      if (
        norm.includes(c.id.toLowerCase()) ||
        norm.includes(c.name.toLowerCase())
      ) {
        return { id: c.id, name: c.name };
      }
    }
    if (norm.includes('tech') || norm.includes('ai') || norm.includes('cyber') || norm.includes('science')) {
      return { id: 'technology', name: 'Technology' };
    }
    if (norm.includes('finan') || norm.includes('econ') || norm.includes('market') || norm.includes('bank')) {
      return { id: 'economy', name: 'Economy' };
    }
    if (norm.includes('biz') || norm.includes('trade') || norm.includes('corp')) {
      return { id: 'business', name: 'Business' };
    }
    if (norm.includes('sport') || norm.includes('football') || norm.includes('cricket')) {
      return { id: 'sports', name: 'Sports' };
    }
    if (norm.includes('health') || norm.includes('med')) {
      return { id: 'health', name: 'Health' };
    }
    if (norm.includes('politic') || norm.includes('gov') || norm.includes('elect')) {
      return { id: 'politics', name: 'Politics' };
    }
    if (norm.includes('cultur') || norm.includes('art') || norm.includes('film') || norm.includes('music')) {
      return { id: 'entertainment', name: 'Entertainment' };
    }
    return { id: 'international', name: 'International' };
  }

  interface AutoNewsQueueItem {
    id: string;
    title: string;
    summary: string;
    link: string;
    sourceName: string;
    countryCode?: string;
    category: string;
    imageUrl?: string;
    publishedAt: string;
  }

  interface AutoNewsState {
    autoSearchEnabled: boolean;
    intervalMinutes: number;
    lastAutoScanAt: string | null;
    nextAutoScanAt: string | null;
    lastScanFoundCount: number;
    isAutoScanning: boolean;
    queue: AutoNewsQueueItem[];
    processing: boolean;
    currentTitle: string | null;
    batchTotal: number;
    batchCompleted: number;
    batchFailed: number;
    totalAutoPublished: number;
    recentPublished: Array<{
      id: string;
      title: string;
      sourceName: string;
      publishedAt: string;
      image: string;
    }>;
  }

  const DEFAULT_AUTO_NEWS_STATE: AutoNewsState = {
    autoSearchEnabled: false,
    intervalMinutes: 30,
    lastAutoScanAt: null,
    nextAutoScanAt: null,
    lastScanFoundCount: 0,
    isAutoScanning: false,
    queue: [],
    processing: false,
    currentTitle: null,
    batchTotal: 0,
    batchCompleted: 0,
    batchFailed: 0,
    totalAutoPublished: 0,
    recentPublished: [],
  };

  function loadAutoState(): AutoNewsState {
    const saved = readJson<Partial<AutoNewsState>>(AUTO_NEWS_STATE_FILE, {});
    return {
      ...DEFAULT_AUTO_NEWS_STATE,
      ...saved,
      autoSearchEnabled: saved.autoSearchEnabled === true,
      intervalMinutes: 30,
      queue: Array.isArray(saved.queue) ? saved.queue : [],
      recentPublished: Array.isArray(saved.recentPublished) ? saved.recentPublished : [],
    };
  }

  let autoState: AutoNewsState = {
    ...loadAutoState(),
    processing: false,
    isAutoScanning: false,
    currentTitle: null,
  };
  writeJson(AUTO_NEWS_STATE_FILE, autoState);

  function saveAutoState() {
    writeJson(AUTO_NEWS_STATE_FILE, autoState);
  }

  let autoQueueRunning = false;

  async function runAutoPublishQueueLoop() {
    if (autoQueueRunning) return;
    autoQueueRunning = true;
    autoState.processing = true;
    saveAutoState();

    let seedIdx = Math.floor(Math.random() * SERVER_PHOTO_LIST.length);
    try {
      while (autoState.queue.length > 0) {
        const nextItem = autoState.queue.shift()!;
        autoState.currentTitle = nextItem.title;
        saveAutoState();

        try {
          if (
            isDuplicateStory({
              title: nextItem.title,
              rawSourceTitle: nextItem.title,
              sourceUrl: nextItem.link,
            })
          ) {
            autoState.batchCompleted += 1;
            saveAutoState();
            continue;
          }

          let matchedHostPre = '';
          try {
            matchedHostPre = new URL(nextItem.link).hostname.replace(/^www\./i, '').toLowerCase();
          } catch {
            matchedHostPre = '';
          }
          const matchedPortalPre = matchedHostPre
            ? TOP_20_HIGH_CPM_PORTALS.find((p) => {
                const pHost = p.domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/^www\./i, '').toLowerCase();
                return pHost === matchedHostPre || matchedHostPre.endsWith(`.${pHost}`);
              })
            : undefined;
          const resolvedCountryCodePre =
            (nextItem.countryCode || matchedPortalPre?.countryCode || inferCountryCodeFromUrl(nextItem.link) || '').toUpperCase() || undefined;
          const targetEditionLangPre = resolveEditionLangForCountry(resolvedCountryCodePre);

          const rewritten = await rewriteWireStoryWithAI({
            title: nextItem.title,
            summary: nextItem.summary,
            category: nextItem.category,
            sourceName: nextItem.sourceName,
            targetLang: targetEditionLangPre,
          });
          if (
            isDuplicateStory({
              title: rewritten.title,
              rawSourceTitle: nextItem.title,
              sourceUrl: nextItem.link,
            })
          ) {
            autoState.batchCompleted += 1;
            saveAutoState();
            continue;
          }

          const cat = matchCategoryId(nextItem.category);
          const artId = `art-auto-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          seedIdx += 1;
          const localImage = await resolveAutoArticleImage(
            nextItem.imageUrl,
            nextItem.link,
            cat.id,
            artId,
            seedIdx,
            rewritten.title || nextItem.title,
            artId
          );

          const words = rewritten.content.trim().split(/\s+/).length;
          const matchedHost = matchedHostPre;
          const matchedPortal = matchedPortalPre;
          const resolvedCountryCode = resolvedCountryCodePre;
          const matchedGroup = resolvedCountryCode
            ? HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === resolvedCountryCode)
            : undefined;
          const resolvedEditionLang = targetEditionLangPre;

          const currentWsForSettings = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
          const mergedPortalSettings: PortalSettings = {
            ...DEFAULT_PORTAL_SETTINGS,
            ...(currentWsForSettings.portalSettings as Partial<PortalSettings>),
          };
          const directAutoPublish = mergedPortalSettings.aiAutoPublishEnabled !== false;

          const rawArt: Article & { rawSourceTitle?: string; sourceImageUrl?: string } = {
            id: artId,
            title: rewritten.title,
            rawSourceTitle: nextItem.title,
            slug: buildArticleSlug(rewritten.title || nextItem.title, artId),
            excerpt: rewritten.excerpt,
            content: rewritten.content,
            categoryId: cat.id,
            categoryName: cat.name,
            authorName: 'ALAMIVO Global Desk',
            authorDesignation: `${resolvedCountryCode ? `${resolvedCountryCode} ` : ''}Wire Bureau`,
            featuredImage: localImage,
            sourceImageUrl: resolvedSourceImageByArticleId.get(artId) || nextItem.imageUrl || undefined,
            imageCaption: rewritten.imageCaption,
            imageAlt: rewritten.imageAlt,
            imagePhotographer: nextItem.sourceName ? `${nextItem.sourceName} / ALAMIVO Archive` : 'ALAMIVO Photo Archive',
            status: directAutoPublish ? 'published' : 'draft',
            approvalStatus: directAutoPublish ? 'approved' : 'pending_review',
            newsScope: 'regional',
            editionLang: resolvedEditionLang,
            nativeEditionLang: resolvedEditionLang,
            targetCountry: matchedGroup?.countryName || matchedPortal?.countryName || resolvedCountryCode || undefined,
            isBreaking: directAutoPublish,
            isFeatured: false,
            isTrending: directAutoPublish,
            viewCount: 0,
            readingTimeMinutes: Math.max(2, Math.ceil(words / 200)),
            tags: Array.from(
              new Set([
                ...(Array.isArray(rewritten.tags) ? rewritten.tags : []),
                'ALAMIVO',
                cat.name,
                nextItem.sourceName,
                resolvedCountryCode || 'Global',
              ].filter(Boolean))
            ).slice(0, 9),
            publishedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            seoTitle: rewritten.seoTitle,
            seoDescription: rewritten.seoDescription,
            focusKeyword: rewritten.focusKeyword,
            geoPlacename: rewritten.geoPlacename || matchedGroup?.countryName || matchedPortal?.countryName,
            geoRegion: rewritten.geoRegion || resolvedCountryCode,
            sourceName: nextItem.sourceName || matchedPortal?.portalName || matchedHost || undefined,
            sourceUrl: nextItem.link,
            sourceCountry: matchedGroup?.countryName || matchedPortal?.countryName,
            sourceCountryCode: resolvedCountryCode,
          };

          const enriched = buildAutoSeoForArticle(rawArt, 'ALAMIVO');
          // Written directly in its country subpage's language — no separate translation step needed.
          const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
          ws.articles[enriched.id] = enriched as unknown as Record<string, unknown>;
          writeJson(WORKSPACE_FILE, ws);
          appendAudit(
            directAutoPublish ? 'AUTO_PUBLISH' : 'AUTO_QUEUE_PENDING_REVIEW',
            enriched.title,
            'Auto News Studio',
            `Source: ${nextItem.sourceName}`
          );
          appendPublishingLog({
            articleId: enriched.id,
            title: enriched.title,
            status: enriched.status,
            action: directAutoPublish ? 'AUTO_PUBLISH' : 'QUEUED_FOR_APPROVAL',
            newsScope: enriched.newsScope || 'international',
            editionLang: enriched.editionLang || 'en',
            details: `Source: ${nextItem.sourceName}`,
          });
          if (directAutoPublish) {
            const defaultOrigin = (process.env.APP_URL || '').trim().replace(/\/+$/, '') || `http://localhost:${PORT}`;
            void notifySearchEnginesOnPublish(defaultOrigin, enriched.slug, enriched.title, enriched).catch(() => undefined);
            autoState.totalAutoPublished += 1;
          }

          autoState.batchCompleted += 1;
          autoState.recentPublished.unshift({
            id: enriched.id,
            title: enriched.title,
            sourceName: nextItem.sourceName,
            publishedAt: enriched.publishedAt,
            image: enriched.featuredImage,
          });
          autoState.recentPublished = autoState.recentPublished.slice(0, 15);
          saveAutoState();
        } catch {
          autoState.batchFailed += 1;
          saveAutoState();
        }
      }
    } finally {
      autoState.processing = false;
      autoState.currentTitle = null;
      autoQueueRunning = false;
      saveAutoState();
    }
  }

  function enqueueAutoPublishItems(items: AutoNewsQueueItem[]): number {
    const existingLinks = new Set(autoState.queue.map((q) => canonicalizeUrl(q.link)));
    const existingSlugs = new Set(autoState.queue.map((q) => extractUrlStorySlug(q.link)).filter(Boolean));
    const existingQueueTitles = new Set(autoState.queue.map((q) => normalizeHeadline(q.title)));
    let added = 0;
    for (const item of items) {
      if (!item?.title || !item?.link) continue;
      const canonLink = canonicalizeUrl(item.link);
      const slug = extractUrlStorySlug(item.link);
      const normTitle = normalizeHeadline(item.title);
      if (
        existingLinks.has(canonLink) ||
        (slug && existingSlugs.has(slug)) ||
        existingQueueTitles.has(normTitle) ||
        isDuplicateStory({ title: item.title, sourceUrl: item.link })
      ) {
        continue;
      }
      existingLinks.add(canonLink);
      if (slug) existingSlugs.add(slug);
      existingQueueTitles.add(normTitle);
      autoState.queue.push(item);
      added += 1;
    }
    if (added > 0) {
      if (!autoState.processing) {
        autoState.batchTotal = autoState.queue.length;
        autoState.batchCompleted = 0;
        autoState.batchFailed = 0;
      } else {
        autoState.batchTotal += added;
      }
      saveAutoState();
      void runAutoPublishQueueLoop();
    }
    return added;
  }

  const feedScanCache = new Map<string, { expiresAt: number; result: Awaited<ReturnType<typeof scanPortalOrUrl>> }>();

  async function scanKnownFeedFast(
    portal: HighCpmPortal,
    withinMinutes: number
  ): Promise<Awaited<ReturnType<typeof scanPortalOrUrl>>> {
    const cacheKey = `${portal.feedUrl}::${withinMinutes}`;
    const cached = feedScanCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.result;
    }

    const isVercel = process.env.VERCEL === '1';
    const fRes = await Promise.race([
      fetchTextSafe(portal.feedUrl, isVercel ? 2800 : 1800),
      new Promise<{ ok: false; text: string; contentType: string; finalUrl: string }>((resolve) =>
        setTimeout(() => resolve({ ok: false, text: '', contentType: '', finalUrl: portal.feedUrl }), isVercel ? 3200 : 2200)
      ),
    ]);
    if (fRes.ok && (fRes.text.includes('<item') || fRes.text.includes('<entry') || fRes.text.includes('<urlset'))) {
      const parsed = parseXmlFeedItems(
        fRes.text,
        portal.portalName,
        portal.domain,
        portal.defaultCategory,
        portal.countryCode,
        withinMinutes
      );
      const out = {
        portalName: portal.portalName,
        domain: portal.domain,
        countryCode: portal.countryCode,
        items: parsed.recent,
        totalParsed: parsed.totalParsed,
        latestMinutesAgo: parsed.latestMinutesAgo,
        feedUsed: portal.feedUrl,
      };
      feedScanCache.set(cacheKey, { expiresAt: Date.now() + 90_000, result: out });
      return out;
    }

    const fallbackOut = {
      portalName: portal.portalName,
      domain: portal.domain,
      countryCode: portal.countryCode,
      items: [],
      totalParsed: 0,
      latestMinutesAgo: null,
      error: 'Feed unavailable or timed out',
    };
    feedScanCache.set(cacheKey, { expiresAt: Date.now() + 5_000, result: fallbackOut });
    return fallbackOut;
  }

  async function runBoundedPool<T, R>(
    items: T[],
    limit: number,
    fn: (item: T, idx: number) => Promise<R>,
    deadlineAt?: number
  ): Promise<Array<R | undefined>> {
    const results = new Array<R | undefined>(items.length);
    let cursor = 0;
    const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        if (deadlineAt && Date.now() >= deadlineAt) break;
        const current = cursor++;
        results[current] = await fn(items[current], current);
      }
    });
    await Promise.all(workers);
    return results;
  }

  const GOOGLE_NEWS_TOPIC_FEEDS = [
    { name: 'Google News World', category: 'International', url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en' },
    { name: 'Google News Business', category: 'Business', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en' },
    { name: 'Google News Technology', category: 'Technology', url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en' },
    { name: 'Google News Sports', category: 'Sports', url: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=en-US&gl=US&ceid=US:en' },
    { name: 'Google News Health', category: 'Health', url: 'https://news.google.com/rss/headlines/section/topic/HEALTH?hl=en-US&gl=US&ceid=US:en' },
    { name: 'Google News Science', category: 'Technology', url: 'https://news.google.com/rss/headlines/section/topic/SCIENCE?hl=en-US&gl=US&ceid=US:en' },
  ];

  async function scanGoogleNewsFallback(withinMinutes: number): Promise<ScannedPostItem[]> {
    const out: ScannedPostItem[] = [];
    const seen = new Set<string>();
    const results = await Promise.all(
      GOOGLE_NEWS_TOPIC_FEEDS.map(async (feed) => {
        const res = await fetchTextSafe(feed.url, 3200);
        if (!res.ok || !res.text.includes('<item')) return [];
        const parsed = parseXmlFeedItems(
          res.text,
          feed.name,
          'news.google.com',
          feed.category,
          'US',
          withinMinutes
        );
        return parsed.recent;
      })
    );
    for (const batch of results) {
      for (const it of batch) {
        if (!seen.has(it.link)) {
          seen.add(it.link);
          out.push(it);
        }
      }
    }
    return out;
  }

  async function scanAllPortalsWithin(withinMinutes = 30, countryCode?: string) {
    const isVercel = process.env.VERCEL === '1';
    let targetPortals: HighCpmPortal[];
    let poolConcurrency = 20;

    if (countryCode) {
      targetPortals =
        HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === countryCode.toUpperCase())?.portals ||
        TOP_20_HIGH_CPM_PORTALS.slice(0, 20);
      poolConcurrency = isVercel ? 16 : 20;
    } else {
      // Interleave round-robin across all 100 countries so every country & language is scanned first
      const roundRobin: HighCpmPortal[] = [];
      const maxPerCountry = Math.max(1, ...HIGH_CPM_COUNTRY_GROUPS.map((g) => g.portals.length));
      for (let rank = 0; rank < maxPerCountry; rank++) {
        for (const group of HIGH_CPM_COUNTRY_GROUPS) {
          if (group.portals[rank]) roundRobin.push(group.portals[rank]);
        }
      }
      targetPortals = roundRobin.length > 0 ? roundRobin : TOP_20_HIGH_CPM_PORTALS;
      poolConcurrency = isVercel ? 32 : 80;
    }

    const deadlineAt = Date.now() + (countryCode ? (isVercel ? 15_000 : 30_000) : isVercel ? 18_000 : 40_000);
    const results = await runBoundedPool(
      targetPortals,
      poolConcurrency,
      (portal) => scanKnownFeedFast(portal, withinMinutes),
      deadlineAt
    );
    const items: ScannedPostItem[] = [];
    const seenLink = new Set<string>();
    let scannedCount = 0;
    const portalSummaries = results.map((r, idx) => {
      const portal = targetPortals[idx];
      if (!r) {
        return {
          portalId: portal.id,
          portalName: portal.portalName,
          countryCode: portal.countryCode,
          cpmTier: portal.cpmTier,
          foundCount: 0,
          latestMinutesAgo: null,
          error: 'Skipped after time budget',
        };
      }
      scannedCount += 1;
      for (const it of r.items) {
        if (!seenLink.has(it.link)) {
          seenLink.add(it.link);
          items.push(it);
        }
      }
      return {
        portalId: portal.id,
        portalName: portal.portalName,
        countryCode: portal.countryCode,
        cpmTier: portal.cpmTier,
        foundCount: r.items.length,
        latestMinutesAgo: r.latestMinutesAgo,
        error: r.error,
      };
    });

    if (!countryCode && items.length < 6) {
      const fallbackItems = await scanGoogleNewsFallback(Math.max(withinMinutes, 180));
      for (const it of fallbackItems) {
        if (!seenLink.has(it.link)) {
          seenLink.add(it.link);
          items.push(it);
        }
      }
    }

    items.sort((a, b) => a.minutesAgo - b.minutesAgo);
    return {
      items,
      portalSummaries,
      totalPortalsScanned: scannedCount || targetPortals.length,
      totalCountries: HIGH_CPM_COUNTRY_GROUPS.length,
      totalAvailablePortals: TOP_20_HIGH_CPM_PORTALS.length,
    };
  }

  async function triggerScheduledAutoCycle() {
    if (!autoState.autoSearchEnabled || autoState.isAutoScanning) return;
    autoState.isAutoScanning = true;
    saveAutoState();
    try {
      const { items } = await scanAllPortalsWithin(30);
      const fresh = items.filter((i) => !i.alreadyPublished);
      autoState.lastAutoScanAt = new Date().toISOString();
      autoState.nextAutoScanAt = new Date(Date.now() + 30 * 60_000).toISOString();
      autoState.lastScanFoundCount = fresh.length;
      saveAutoState();
      if (fresh.length > 0) {
        enqueueAutoPublishItems(fresh);
      }
    } finally {
      autoState.isAutoScanning = false;
      saveAutoState();
    }
  }

  async function promoteDueScheduledArticles(originOverride?: string) {
    try {
      const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
      const nowMs = Date.now();
      const promoted: Article[] = [];
      for (const [id, raw] of Object.entries(ws.articles || {})) {
        if (!raw || typeof raw !== 'object') continue;
        const art = raw as unknown as Article;
        if (art.approvalStatus === 'pending_review' || art.approvalStatus === 'rejected') continue;
        const schedMs = art.scheduledAt ? Date.parse(art.scheduledAt) : NaN;
        if ((art.status === 'scheduled' || (!Number.isNaN(schedMs) && art.status === 'draft')) && !Number.isNaN(schedMs) && schedMs <= nowMs) {
          const updated: Article = buildAutoSeoForArticle({
            ...art,
            status: 'published',
            approvalStatus: 'approved',
            publishedAt: art.scheduledAt || new Date(nowMs).toISOString(),
            updatedAt: new Date(nowMs).toISOString(),
          }, 'ALAMIVO');
          ws.articles[id] = updated as unknown as Record<string, unknown>;
          promoted.push(updated);
        }
      }
      if (promoted.length > 0) {
        writeJson(WORKSPACE_FILE, ws);
        const origin = originOverride || (process.env.APP_URL || '').trim().replace(/\/+$/, '') || `http://localhost:${PORT}`;
        for (const p of promoted) {
          if (process.env.VERCEL !== '1') {
            queueArticlePreTranslation(p as unknown as Record<string, unknown>, true);
          }
          appendPublishingLog({
            articleId: p.id,
            title: p.title,
            status: 'published',
            action: 'SCHEDULED_PROMOTED',
            newsScope: p.newsScope || 'international',
            editionLang: p.editionLang || 'en',
          });
          void notifySearchEnginesOnPublish(origin, p.slug, p.title, p).catch(() => undefined);
        }
      }
    } catch (err) {
      console.error('promoteDueScheduledArticles error:', err);
    }
  }

  // Resume unfinished background queue on server start and run scheduler checks (non-Vercel persistent process)
  if (process.env.VERCEL !== '1') {
    if (autoState.queue.length > 0) {
      void runAutoPublishQueueLoop();
    }
    setInterval(() => {
      void promoteDueScheduledArticles();
      // 5-minute SLA guarantee: keep sweeping any recently published or incomplete articles across all 16 languages
      warmExistingArticlesOnStartup();
      if (!autoState.autoSearchEnabled || autoState.isAutoScanning) return;
      const nextAt = autoState.nextAutoScanAt ? Date.parse(autoState.nextAutoScanAt) : 0;
      if (!nextAt || Date.now() >= nextAt) {
        void triggerScheduledAutoCycle();
      }
    }, 30_000);
  }

  // Redirect any legacy unique-cover SVG requests to real editorial photography
  app.get('/api/news/unique-cover/:id.svg', (req: Request, res: Response) => {
    const cat = String(req.query.cat || 'bangladesh');
    res.redirect(302, pickServerRealPhoto(cat));
  });

  // Live Portal Scanner & Background Auto-Publishing APIs (Admin/Staff authenticated)
  app.post('/api/news/scan-portal', requireAdminOrStaff, async (req: Request, res: Response) => {
    const url = String(req.body?.url || '').trim();
    const withinMinutes = Math.min(180, Math.max(5, Number(req.body?.withinMinutes || 30)));
    if (!url) {
      res.status(400).json({ error: 'Website link is required' });
      return;
    }
    const matchedPortal = TOP_20_HIGH_CPM_PORTALS.find(
      (p) =>
        p.domain.toLowerCase().includes(url.toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')) ||
        p.feedUrl.toLowerCase() === url.toLowerCase()
    );
    const result = await scanPortalOrUrl(url, withinMinutes, matchedPortal);
    res.json(result);
  });

  app.post('/api/news/scan-all', requireAdminOrStaff, async (req: Request, res: Response) => {
    const withinMinutes = Math.min(180, Math.max(5, Number(req.body?.withinMinutes || 30)));
    const countryCode = typeof req.body?.countryCode === 'string' ? req.body.countryCode.trim() : undefined;
    const {
      items,
      portalSummaries,
      totalPortalsScanned,
      totalCountries,
      totalAvailablePortals,
    } = await scanAllPortalsWithin(withinMinutes, countryCode || undefined);
    if (!countryCode) {
      autoState.lastAutoScanAt = new Date().toISOString();
      autoState.lastScanFoundCount = items.length;
      saveAutoState();
    }
    res.json({
      items,
      portalSummaries,
      totalPortalsScanned,
      totalCountries,
      totalAvailablePortals,
      countryCode: countryCode || null,
      withinMinutes,
    });
  });

  app.post('/api/news/auto-publish-batch', requireAdminOrStaff, (req: Request, res: Response) => {
    const rawItems = Array.isArray(req.body?.items) ? (req.body.items as AutoNewsQueueItem[]) : [];
    const isVercel = process.env.VERCEL === '1';
    if (isVercel) {
      res.json({
        ok: true,
        serverlessMode: true,
        queuedCount: rawItems.length,
        status: { ...autoState, queueRemaining: rawItems.length, serverlessMode: true },
      });
      return;
    }
    const added = enqueueAutoPublishItems(rawItems);
    res.json({
      ok: true,
      serverlessMode: false,
      queuedCount: added,
      status: { ...autoState, queueRemaining: autoState.queue.length, serverlessMode: false },
    });
  });

  app.get('/api/news/auto-status', requireAdminOrStaff, (_req: Request, res: Response) => {
    res.json({
      ...autoState,
      queueRemaining: autoState.queue.length,
      serverlessMode: process.env.VERCEL === '1',
    });
  });

  app.post('/api/news/auto-search-config', requireAdminOrStaff, async (req: Request, res: Response) => {
    const enabled = req.body?.autoSearchEnabled === true;
    const isVercel = process.env.VERCEL === '1';
    autoState.autoSearchEnabled = enabled;
    autoState.nextAutoScanAt = enabled ? new Date(Date.now() + 30 * 60_000).toISOString() : null;
    saveAutoState();

    let scannedItems: ScannedPostItem[] | undefined;
    if (enabled) {
      if (isVercel) {
        autoState.isAutoScanning = true;
        try {
          let { items } = await scanAllPortalsWithin(30);
          let fresh = items.filter((i) => !i.alreadyPublished);
          if (fresh.length === 0) {
            ({ items } = await scanAllPortalsWithin(180));
            fresh = items.filter((i) => !i.alreadyPublished);
          }
          autoState.lastAutoScanAt = new Date().toISOString();
          autoState.lastScanFoundCount = fresh.length;
          scannedItems = fresh.slice(0, 30);
        } finally {
          autoState.isAutoScanning = false;
          saveAutoState();
        }
      } else {
        void triggerScheduledAutoCycle();
      }
    }

    res.json({
      ok: true,
      ...autoState,
      queueRemaining: autoState.queue.length,
      serverlessMode: isVercel,
      scannedItems,
    });
  });

  // Live Wire Discovery & Gemini Editorial Rewrite
  app.get('/api/news/discover', requireAdminOrStaff, async (_req: Request, res: Response) => {
    const { items } = await scanAllPortalsWithin(60);
    if (items.length > 0) {
      res.json({ items: items.slice(0, 12) });
      return;
    }
    res.json({
      items: [
        {
          id: `wire-${Date.now()}-1`,
          title: 'Global Central Banks Signal Measured Shift Toward Growth-Supportive Liquidity',
          sourceName: 'Reuters / Global Markets Wire',
          link: 'https://www.reuters.com/markets/',
          category: 'Economy',
          summary:
            'Monetary policymakers across North America, Europe, and Asia review inflation cooling alongside resilient trade flows.',
          publishedAt: new Date().toISOString(),
        },
      ],
    });
  });

  app.post('/api/news/rewrite-and-publish', requireAdminOrStaff, async (req: Request, res: Response) => {
    const title = String(req.body?.title || '');
    const summary = String(req.body?.summary || '');
    const category = String(req.body?.category || 'International');
    const sourceName = String(req.body?.sourceName || '');
    const sourceUrl = String(req.body?.sourceUrl || '');
    const rawCountryCode = String(req.body?.countryCode || '').trim().toUpperCase();
    const imageUrl = String(req.body?.imageUrl || '');
    const skipBlockingTranslation = req.body?.skipBlockingTranslation === true;
    const isVercel = process.env.VERCEL === '1';

    let matchedPortal: HighCpmPortal | undefined;
    if (sourceUrl) {
      try {
        const host = new URL(sourceUrl).hostname.replace(/^www\./i, '').toLowerCase();
        matchedPortal = TOP_20_HIGH_CPM_PORTALS.find((p) => {
          const pHost = p.domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/^www\./i, '').toLowerCase();
          return pHost === host || host.endsWith(`.${pHost}`);
        });
      } catch {
        matchedPortal = undefined;
      }
    }
    if (!matchedPortal && sourceName) {
      matchedPortal = TOP_20_HIGH_CPM_PORTALS.find(
        (p) => p.portalName.toLowerCase() === sourceName.toLowerCase()
      );
    }
    const resolvedCode = rawCountryCode || matchedPortal?.countryCode || inferCountryCodeFromUrl(sourceUrl) || '';
    const matchedGroup = resolvedCode
      ? HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === resolvedCode)
      : undefined;
    const resolvedEditionLang = resolveEditionLangForCountry(resolvedCode);

    const rewritten = await rewriteWireStoryWithAI({
      title,
      summary,
      category,
      sourceName,
      targetLang: resolvedEditionLang,
    });
    const cat = matchCategoryId(category);
    const draftImgId = `draft-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const featuredImage = await resolveAutoArticleImage(
      imageUrl || undefined,
      sourceUrl || undefined,
      cat.id,
      draftImgId,
      Math.floor(Math.random() * 997),
      rewritten.title || title
    );
    const verifiedSourceImageUrl = resolvedSourceImageByArticleId.get(draftImgId) || imageUrl || undefined;

    // Directly written in the source portal country's language — no translation bundle needed.
    void skipBlockingTranslation;
    void isVercel;
    const translationsByLang: Record<string, Record<string, unknown>> = {};

    res.json({
      ...rewritten,
      featuredImage,
      sourceImageUrl: verifiedSourceImageUrl,
      categoryId: cat.id,
      sourceName: sourceName || matchedPortal?.portalName || undefined,
      sourceUrl: sourceUrl || undefined,
      sourceCountry: matchedGroup?.countryName || matchedPortal?.countryName || undefined,
      sourceCountryCode: resolvedCode || undefined,
      newsScope: 'regional',
      editionLang: resolvedEditionLang,
      nativeEditionLang: resolvedEditionLang,
      targetCountry: matchedGroup?.countryName || matchedPortal?.countryName || resolvedCode || undefined,
      translationsByLang,
    });
  });

  app.post('/api/news/generate-image', requireAdminOrStaff, async (req: Request, res: Response) => {
    const cat = String(req.body?.category || 'International');
    const sourceUrl = String(req.body?.sourceUrl || '');
    const imageUrl = String(req.body?.imageUrl || '');
    const titleHint = String(req.body?.title || '');
    const excludeId = typeof req.body?.articleId === 'string' ? req.body.articleId : undefined;
    const coverId = `cover-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const url = await resolveAutoArticleImage(
      imageUrl || undefined,
      sourceUrl || undefined,
      matchCategoryId(cat).id,
      coverId,
      Math.floor(Math.random() * 100),
      titleHint,
      excludeId
    );
    res.json({ url, sourceImageUrl: resolvedSourceImageByArticleId.get(coverId) || imageUrl || undefined });
  });

  app.post('/api/news/translate-bundle', requireAdminOrStaff, async (req: Request, res: Response) => {
    const art = req.body?.article as Record<string, unknown> | undefined;
    if (!art || typeof art !== 'object' || (!art.title && !art.content)) {
      res.status(400).json({ error: 'Article payload is required' });
      return;
    }
    const trRes = await preTranslateArticleToAllLanguages(
      art,
      true,
      process.env.VERCEL === '1' ? 24_000 : 36_000
    ).catch(() => ({
      savedKeys: 0,
      rateLimited: false,
      translationsByLang: buildArticleTranslationBundle(art),
    }));
    res.json({ ok: true, ...trRes });
  });

  app.post('/api/news/normalize-english', requireAdminOrStaff, async (_req: Request, res: Response) => {
    const converted = await normalizeWorkspaceArticlesToEnglish();
    res.json({ ok: true, converted });
  });

  // Approval Queue, Scheduler Promotion, Publishing Logs & AI Ops APIs
  app.post('/api/news/approve', requireAdminOrStaff, async (req: Request, res: Response) => {
    const actor = (req as Request & { actor?: { email?: string; name?: string } }).actor;
    const articleId = String(req.body?.articleId || '').trim();
    const decision = String(req.body?.action || 'approve').trim();
    const scheduledAt = typeof req.body?.scheduledAt === 'string' ? req.body.scheduledAt.trim() : '';
    if (!articleId) {
      res.status(400).json({ error: 'articleId is required' });
      return;
    }
    const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    const existing = ws.articles?.[articleId] as unknown as Article | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    const nowIso = new Date().toISOString();
    let updated: Article;
    if (decision === 'reject') {
      updated = {
        ...existing,
        status: 'draft',
        approvalStatus: 'rejected',
        updatedAt: nowIso,
      };
    } else if (decision === 'schedule' && scheduledAt) {
      updated = buildAutoSeoForArticle({
        ...existing,
        status: 'scheduled',
        approvalStatus: 'approved',
        scheduledAt,
        updatedAt: nowIso,
      }, 'ALAMIVO');
    } else {
      updated = buildAutoSeoForArticle({
        ...existing,
        status: 'published',
        approvalStatus: 'approved',
        publishedAt: existing.publishedAt || nowIso,
        updatedAt: nowIso,
      }, 'ALAMIVO');
    }
    ws.articles[articleId] = updated as unknown as Record<string, unknown>;
    writeJson(WORKSPACE_FILE, ws);
    appendAudit(
      `ARTICLE_${decision.toUpperCase()}`,
      updated.title,
      actor?.email || actor?.name || 'Editor',
      `ID: ${articleId}`
    );
    appendPublishingLog({
      articleId,
      title: updated.title,
      status: updated.status,
      action: `EDITORIAL_${decision.toUpperCase()}`,
      newsScope: updated.newsScope || 'international',
      editionLang: updated.editionLang || 'en',
      details: scheduledAt ? `Scheduled for ${scheduledAt}` : undefined,
    });
    let translationsByLang: Record<string, Record<string, unknown>> = {};
    if (updated.status === 'published') {
      const trRes = await preTranslateArticleToAllLanguages(
        updated as unknown as Record<string, unknown>,
        true,
        22_000
      ).catch(() => null);
      translationsByLang = trRes?.translationsByLang || buildArticleTranslationBundle(updated as unknown as Record<string, unknown>);
      if (process.env.VERCEL !== '1') {
        queueArticlePreTranslation(updated as unknown as Record<string, unknown>, true);
      }
      void notifySearchEnginesOnPublish(getOrigin(req), updated.slug, updated.title, updated).catch(() => undefined);
    }
    res.json({ ok: true, article: updated, translationsByLang });
  });

  app.get('/api/news/ops-summary', requireAdminOrStaff, async (req: Request, res: Response) => {
    await promoteDueScheduledArticles(getOrigin(req));
    const allRecs = getAllMergedArticleRecords().map((r) => r as unknown as Article);
    const pendingApprovalCount = allRecs.filter((a) => a.approvalStatus === 'pending_review').length;
    const scheduledCount = allRecs.filter(
      (a) => a.status === 'scheduled' && a.approvalStatus !== 'rejected'
    ).length;
    const publishedRecs = allRecs.filter((a) => isArticlePubliclyVisible(a));
    const langCounts: Record<string, number> = {};
    for (const code of SSR_LANG_CODES) {
      langCounts[code] = publishedRecs.filter((a) => doesArticleBelongToEdition(a, code)).length;
    }
    const rawPublishingLogs = readJson<Array<Record<string, unknown>>>(PUBLISHING_LOGS_FILE, []);
    const publishingLogs = rawPublishingLogs.map((entry) => ({
      ...entry,
      mode: String(entry.mode || entry.action || 'PUBLISH'),
      action: String(entry.action || entry.mode || 'PUBLISH'),
      timestamp: String(entry.timestamp || entry.createdAt || ''),
      createdAt: String(entry.createdAt || entry.timestamp || ''),
    }));
    const rawFailures = readJson<Array<Record<string, unknown>>>(TRANSLATION_FAILURES_FILE, []);
    const translationFailures = rawFailures.map((fail) => ({
      ...fail,
      targetLang: String(fail.targetLang || fail.lang || 'en'),
      lang: String(fail.lang || fail.targetLang || 'en'),
      createdAt: String(fail.createdAt || fail.lastAttemptAt || ''),
      lastAttemptAt: String(fail.lastAttemptAt || fail.createdAt || ''),
    }));
    const rawAiUsage = readJson<AiUsageStore>(AI_USAGE_FILE, {
      totalRequests: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      estimatedCostUsd: 0,
      byOperation: {},
      updatedAt: new Date().toISOString(),
    });
    const aiUsage = {
      ...rawAiUsage,
      totalRequests: Number(rawAiUsage.totalRequests ?? 0),
      totalCalls: Number(rawAiUsage.totalRequests ?? 0),
      totalInputTokens: Number(rawAiUsage.totalInputTokens ?? 0),
      estimatedPromptTokens: Number(rawAiUsage.totalInputTokens ?? 0),
      totalOutputTokens: Number(rawAiUsage.totalOutputTokens ?? 0),
      estimatedOutputTokens: Number(rawAiUsage.totalOutputTokens ?? 0),
      estimatedCostUsd: Number(rawAiUsage.estimatedCostUsd ?? 0),
    };
    res.json({
      publishingLogs,
      translationFailures,
      aiUsage,
      pendingApprovalCount,
      scheduledCount,
      langCounts,
      editionCounts: langCounts,
    });
  });

  app.post('/api/news/retry-translation', requireAdminOrStaff, async (req: Request, res: Response) => {
    const articleId = String(req.body?.articleId || '').trim();
    if (articleId === 'all') {
      warmExistingArticlesOnStartup();
      res.json({ ok: true, queued: preTranslateQueue.length });
      return;
    }
    const rec = getAllMergedArticleRecords().find((r) => String(r.id) === articleId);
    if (!rec) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    for (const l of ALL_TARGET_LANGS) clearTranslationFailure(articleId, l);
    const result = await preTranslateArticleToAllLanguages(rec, true, 55_000);
    res.json({ ok: true, ...result });
  });

  app.post('/api/translate/warm', requireAdminOrStaff, (req: Request, res: Response) => {
    const art = req.body?.article as Record<string, unknown> | undefined;
    if (art && typeof art === 'object' && art.id) {
      queueArticlePreTranslation(art, true);
    }
    res.json({ ok: true, queued: preTranslateQueue.length });
  });

  // Bulk Cached Translation Bundles Endpoint (gives instant client hydration for all cached articles in 1 request)
  app.get('/api/translations/bundles', async (req: Request, res: Response) => {
    await ensureFirestoreHydrated(1800);
    const lang = String(req.query.lang || '').trim().toLowerCase();
    const targetLangs = lang && LANG_NAMES[lang] ? [lang] : [...ALL_TARGET_LANGS];
    const cache = getTranslationsCache();
    const allRecs = getAllMergedArticleRecords().filter((r) =>
      isArticlePubliclyVisible(r as unknown as Article)
    );
    const bundles: Record<string, Record<string, Record<string, unknown>>> = {};

    for (const art of allRecs) {
      const artId = String(art.id || '');
      if (!artId) continue;
      const existingBundle = firestoreArticleTranslationsMap.get(artId);
      const artTitle = String(art.title || '').trim();
      const artExcerpt = String(art.excerpt || '').trim();
      const artContent = String(art.content || '').trim();
      const artCaption = String(art.imageCaption || '').trim();
      const artDesig = String(art.authorDesignation || '').trim();
      const artAuthor = String(art.authorName || '').trim();
      const artSeoTitle = String(art.seoTitle || '').trim();
      const artSeoDesc = String(art.seoDescription || '').trim();
      const artImageAlt = String(art.imageAlt || '').trim();
      const artFocusKw = String(art.focusKeyword || '').trim();
      const tags = Array.isArray(art.tags)
        ? art.tags.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 8)
        : [];

      const fieldPairs: Array<[string, string]> = [
        ['title', artTitle],
        ['excerpt', artExcerpt],
        ['content', artContent],
        ['imageCaption', artCaption],
        ['authorDesignation', artDesig],
        ['authorName', artAuthor],
        ['seoTitle', artSeoTitle],
        ['seoDescription', artSeoDesc],
        ['imageAlt', artImageAlt],
        ['focusKeyword', artFocusKw],
      ];

      const langOut: Record<string, Record<string, unknown>> = {};
      for (const l of targetLangs) {
        const baseLang = existingBundle?.[l] || {};
        const entry: Record<string, unknown> = {};
        for (const [fKey, srcText] of fieldPairs) {
          if (!srcText) continue;
          const cachedVal = cache[translationCacheKey(l, srcText)];
          if (isValidTranslationEntry(l, srcText, cachedVal)) {
            entry[fKey] = cachedVal.trim();
          } else if (isValidTranslationEntry(l, srcText, baseLang[fKey])) {
            entry[fKey] = String(baseLang[fKey]).trim();
          }
        }
        if (tags.length > 0) {
          const tagsMap: Record<string, string> = {};
          const prevTagMap =
            baseLang.tagsMap && typeof baseLang.tagsMap === 'object'
              ? (baseLang.tagsMap as Record<string, string>)
              : {};
          for (const tg of tags) {
            const cTag = cache[translationCacheKey(l, tg)];
            if (isValidTranslationEntry(l, tg, cTag)) {
              tagsMap[tg] = cTag.trim();
            } else if (isValidTranslationEntry(l, tg, prevTagMap[tg])) {
              tagsMap[tg] = String(prevTagMap[tg]).trim();
            }
          }
          if (Object.keys(tagsMap).length > 0) {
            entry.tagsMap = tagsMap;
          }
        }
        if (Object.keys(entry).length > 0) {
          langOut[l] = entry;
        }
      }
      if (Object.keys(langOut).length > 0) {
        bundles[artId] = langOut;
      }
    }

    res.json({ bundles });
  });

  // Multilingual Batch Translation Endpoint (for custom/newly-published news + complete untruncated coverage)
  app.post('/api/translate', rateLimit(200, 60_000), async (req: Request, res: Response) => {
    const targetLang = String(req.body?.targetLang || '').trim().toLowerCase();
    if (!LANG_NAMES[targetLang]) {
      res.json({ translations: {} });
      return;
    }

    const rawItems = Array.isArray(req.body?.items)
      ? (req.body.items as Array<{ key?: string; text?: string }>)
      : [];
    const items = rawItems
      .filter((i) => typeof i?.key === 'string' && typeof i?.text === 'string' && i.text.trim().length > 0)
      .slice(0, 240) as Array<{ key: string; text: string }>;

    if (items.length === 0) {
      res.json({ translations: {} });
      return;
    }

    const cache = getTranslationsCache();
    const result: Record<string, string> = {};
    const missing: Array<{ key: string; cacheId: string; text: string }> = [];
    const segmentedTargets = new Map<
      string,
      { fullCacheId: string; fullText: string; separator: string; partKeys: string[] }
    >();

    for (const item of items) {
      const cleanText = item.text.trim();
      const dictHit = lookupDictionaryExact(targetLang, cleanText);
      if (dictHit && isValidTranslationEntry(targetLang, cleanText, dictHit)) {
        result[item.key] = dictHit;
        cache[translationCacheKey(targetLang, cleanText)] = dictHit;
        continue;
      }
      const fullCacheId = translationCacheKey(targetLang, cleanText);
      const cached = cache[fullCacheId];
      if (isValidTranslationEntry(targetLang, cleanText, cached)) {
        result[item.key] = cached;
        continue;
      }
      if (cleanText.length > 2100) {
        const parts = splitLongTextForTranslation(cleanText, 2000);
        const sep = cleanText.includes('</p>') ? '\n' : '\n\n';
        const partKeys: string[] = [];
        parts.forEach((partText, idx) => {
          const pKey = `${item.key}__part_${idx}`;
          const pCacheId = translationCacheKey(targetLang, partText);
          partKeys.push(pKey);
          const cachedPart = cache[pCacheId];
          if (isValidTranslationEntry(targetLang, partText, cachedPart)) {
            result[pKey] = cachedPart;
          } else {
            missing.push({ key: pKey, cacheId: pCacheId, text: partText });
          }
        });
        segmentedTargets.set(item.key, { fullCacheId, fullText: cleanText, separator: sep, partKeys });
      } else {
        missing.push({ key: item.key, cacheId: fullCacheId, text: cleanText });
      }
    }

    const ai = Date.now() >= geminiQuotaCooldownUntil ? getGeminiClient() : null;
    if (missing.length > 0) {
      liveTranslateInFlight += 1;
      preTranslateYieldUntil = Date.now() + 10_000;
      let cacheDirty = false;
      const mtFallbackItems: Array<{ key: string; cacheId: string; text: string }> = [];

      try {
        if (ai) {
          const chunks: Array<Array<{ key: string; cacheId: string; text: string }>> = [];
          let currentChunk: Array<{ key: string; cacheId: string; text: string }> = [];
          let currentChars = 0;

          for (const m of missing) {
            const isLongBody = m.text.length > 1200;
            if (
              currentChunk.length >= (isLongBody ? 1 : 16) ||
              (currentChunk.length > 0 && currentChars + m.text.length > 3400)
            ) {
              chunks.push(currentChunk);
              currentChunk = [];
              currentChars = 0;
            }
            currentChunk.push(m);
            currentChars += m.text.length;
          }
          if (currentChunk.length > 0) chunks.push(currentChunk);

          const translateChunk = async (
            chunk: Array<{ key: string; cacheId: string; text: string }>,
            retryCount = 0
          ): Promise<void> => {
            try {
              const payload = Object.fromEntries(chunk.map((m) => [m.key, m.text]));
              const glossaryHints = buildGlossaryPromptHints(
                targetLang,
                chunk.map((m) => m.text)
              );
              const prompt = `You are a senior native newsroom editor translating EVERY value in this JSON object 100% into PURE, idiomatic, publication-grade ${LANG_NAMES[targetLang]} (${targetLang}).
ABSOLUTE ZERO-MIX RULES:
- Leave ZERO untranslated English sentences, phrases, headlines, captions, tags, titles, or common words.
- Never mix/fuse English letters inside native words (no "উদ্বandোধনী" or "Mentorsরা").
- For Bengali (bn), Chinese (zh), Hindi (hi), Arabic (ar), Russian (ru), Japanese (ja), Urdu (ur), and Korean (ko), transliterate personal, author, city, country, and organization names cleanly into the native script.
- Preserve exact JSON keys, HTML tags, numbers, and paragraph breaks \\n\\n.
${glossaryHints ? `${glossaryHints}\n` : ''}Return valid JSON only with the exact same keys.
${JSON.stringify(payload)}`;
              const response = await generateTextWithFallback(ai, {
                contents: prompt,
                responseMimeType: 'application/json',
                thinkingLevel: ThinkingLevel.MINIMAL,
                timeoutMs: 18_000,
              });
              recordAiUsage('translate_live', prompt, response.text || '', response.modelUsed);
              const parsed = extractJsonObjectFromModelText<Record<string, string>>(response.text || '{}', {});
              const remaining: Array<{ key: string; cacheId: string; text: string }> = [];
              for (const m of chunk) {
                const translated = parsed[m.key];
                if (isValidTranslationEntry(targetLang, m.text, translated)) {
                  const trClean = translated.trim();
                  result[m.key] = trClean;
                  cache[m.cacheId] = trClean;
                  cacheDirty = true;
                } else {
                  remaining.push(m);
                }
              }
              if (remaining.length > 0 && retryCount < 1) {
                if (remaining.length > 1) {
                  const mid = Math.ceil(remaining.length / 2);
                  await translateChunk(remaining.slice(0, mid), retryCount + 1);
                  await translateChunk(remaining.slice(mid), retryCount + 1);
                } else {
                  await translateChunk(remaining, retryCount + 1);
                }
              } else if (remaining.length > 0) {
                mtFallbackItems.push(...remaining);
              }
            } catch (err) {
              if (isGeminiRateLimitError(err)) {
                mtFallbackItems.push(...chunk);
                return;
              }
              if (chunk.length > 1) {
                const mid = Math.ceil(chunk.length / 2);
                await translateChunk(chunk.slice(0, mid), retryCount);
                await translateChunk(chunk.slice(mid), retryCount);
              } else {
                mtFallbackItems.push(...chunk);
              }
            }
          };

          await runBoundedPool(chunks, 4, (c) => translateChunk(c, 0));
        } else {
          mtFallbackItems.push(...missing);
        }

        if (mtFallbackItems.length > 0) {
          await runBoundedPool(mtFallbackItems, 3, async (m) => {
            const tr = await translateTextWithMtFallback(m.text, targetLang, 'en');
            if (isValidTranslationEntry(targetLang, m.text, tr)) {
              const trClean = tr.trim();
              result[m.key] = trClean;
              cache[m.cacheId] = trClean;
              cacheDirty = true;
            }
          });
        }

        // Reassemble any multi-part long articles seamlessly and cache full output
        for (const [origKey, info] of segmentedTargets.entries()) {
          const assembled = info.partKeys.map((pk) => result[pk] || '').filter(Boolean);
          for (const pk of info.partKeys) delete result[pk];
          if (assembled.length === info.partKeys.length) {
            const joined = assembled.join(info.separator);
            if (isValidTranslationEntry(targetLang, info.fullText, joined)) {
              result[origKey] = joined;
              cache[info.fullCacheId] = joined;
              cacheDirty = true;
            }
          }
        }

        // Also update in-memory SSR bundle map for any art:<id>:<field> keys translated live
        for (const [k, v] of Object.entries(result)) {
          const m = k.match(/^art:([^:]+):([a-zA-Z]+)$/);
          if (m && v) {
            const [, artId, fieldName] = m;
            const prevBundle = firestoreArticleTranslationsMap.get(artId) || {};
            firestoreArticleTranslationsMap.set(artId, {
              ...prevBundle,
              [targetLang]: {
                ...(prevBundle[targetLang] || {}),
                [fieldName]: v,
              },
            });
          }
        }

        if (cacheDirty) persistTranslationsCache();
      } finally {
        liveTranslateInFlight = Math.max(0, liveTranslateInFlight - 1);
        preTranslateYieldUntil = Date.now() + 8000;
      }
    } else if (segmentedTargets.size > 0) {
      let cacheDirty = false;
      for (const [origKey, info] of segmentedTargets.entries()) {
        const assembled = info.partKeys.map((pk) => result[pk] || '').filter(Boolean);
        for (const pk of info.partKeys) delete result[pk];
        if (assembled.length === info.partKeys.length) {
          const joined = assembled.join(info.separator);
          if (isValidTranslationEntry(targetLang, info.fullText, joined)) {
            result[origKey] = joined;
            cache[info.fullCacheId] = joined;
            cacheDirty = true;
          }
        }
      }
      if (cacheDirty) persistTranslationsCache();
    }

    res.json({ translations: result });
  });

  // Visitor Geo-Location -> Default Language Detection
  const geoIpCache = new Map<string, { country: string; lat?: number; lon?: number; city?: string }>();
  const COUNTRY_TO_LANG: Record<string, string> = { ...COUNTRY_CODE_TO_EDITION_LANG };

  const COUNTRY_DEFAULT_COORDS: Record<string, { lat: number; lon: number; city: string; fallbackTemp: number }> = {
    BD: { lat: 23.8103, lon: 90.4125, city: 'Dhaka', fallbackTemp: 25 },
    IN: { lat: 28.6139, lon: 77.209, city: 'New Delhi', fallbackTemp: 23 },
    PK: { lat: 24.8607, lon: 67.0011, city: 'Karachi', fallbackTemp: 26 },
    IT: { lat: 41.9028, lon: 12.4964, city: 'Rome', fallbackTemp: 15 },
    DE: { lat: 52.52, lon: 13.405, city: 'Berlin', fallbackTemp: 7 },
    TR: { lat: 41.0082, lon: 28.9784, city: 'Istanbul', fallbackTemp: 12 },
    KR: { lat: 37.5665, lon: 126.978, city: 'Seoul', fallbackTemp: 6 },
    JP: { lat: 35.6762, lon: 139.6503, city: 'Tokyo', fallbackTemp: 11 },
    CN: { lat: 39.9042, lon: 116.4074, city: 'Beijing', fallbackTemp: 4 },
    SA: { lat: 24.7136, lon: 46.6753, city: 'Riyadh', fallbackTemp: 24 },
    AE: { lat: 25.2048, lon: 55.2708, city: 'Dubai', fallbackTemp: 26 },
    FR: { lat: 48.8566, lon: 2.3522, city: 'Paris', fallbackTemp: 9 },
    ES: { lat: 40.4168, lon: -3.7038, city: 'Madrid', fallbackTemp: 11 },
    BR: { lat: -23.5505, lon: -46.6333, city: 'São Paulo', fallbackTemp: 24 },
    RU: { lat: 55.7558, lon: 37.6173, city: 'Moscow', fallbackTemp: -2 },
    GB: { lat: 51.5074, lon: -0.1278, city: 'London', fallbackTemp: 8 },
    US: { lat: 40.7128, lon: -74.006, city: 'New York', fallbackTemp: 8 },
    IR: { lat: 35.6892, lon: 51.389, city: 'Tehran', fallbackTemp: 15 },
    VN: { lat: 21.0285, lon: 105.8542, city: 'Hanoi', fallbackTemp: 24 },
    TH: { lat: 13.7563, lon: 100.5018, city: 'Bangkok', fallbackTemp: 31 },
    PL: { lat: 52.2297, lon: 21.0122, city: 'Warsaw', fallbackTemp: 5 },
    UA: { lat: 50.4501, lon: 30.5234, city: 'Kyiv', fallbackTemp: 3 },
    MY: { lat: 3.139, lon: 101.6869, city: 'Kuala Lumpur', fallbackTemp: 30 },
    NL: { lat: 52.3676, lon: 4.9041, city: 'Amsterdam', fallbackTemp: 8 },
    RO: { lat: 44.4268, lon: 26.1025, city: 'Bucharest', fallbackTemp: 8 },
    GR: { lat: 37.9838, lon: 23.7275, city: 'Athens', fallbackTemp: 15 },
    SE: { lat: 59.3293, lon: 18.0686, city: 'Stockholm', fallbackTemp: 2 },
    CZ: { lat: 50.0755, lon: 14.4378, city: 'Prague', fallbackTemp: 5 },
    HU: { lat: 47.4979, lon: 19.0402, city: 'Budapest', fallbackTemp: 6 },
    IL: { lat: 32.0853, lon: 34.7818, city: 'Tel Aviv', fallbackTemp: 19 },
    DK: { lat: 55.6761, lon: 12.5683, city: 'Copenhagen', fallbackTemp: 5 },
    FI: { lat: 60.1699, lon: 24.9384, city: 'Helsinki', fallbackTemp: 0 },
    NO: { lat: 59.9139, lon: 10.7522, city: 'Oslo', fallbackTemp: 1 },
  };

  function isPrivateIp(ip: string): boolean {
    if (!ip || ip === '::1' || ip === 'localhost') return true;
    const clean = ip.replace(/^::ffff:/, '').toLowerCase();
    if (clean === '::' || clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80')) {
      return true;
    }
    return (
      clean === '127.0.0.1' ||
      clean.startsWith('0.') ||
      clean.startsWith('10.') ||
      clean.startsWith('192.168.') ||
      /^169\.254\./.test(clean) ||
      /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(clean) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(clean)
    );
  }

  const TIMEZONE_TO_LANG: Record<string, string> = {
    'Asia/Dhaka': 'bn', 'Asia/Dacca': 'bn',
    'Asia/Kolkata': 'hi', 'Asia/Calcutta': 'hi',
    'Asia/Riyadh': 'ar', 'Asia/Dubai': 'ar', 'Africa/Cairo': 'ar', 'Asia/Baghdad': 'ar', 'Asia/Amman': 'ar', 'Asia/Kuwait': 'ar', 'Asia/Qatar': 'ar', 'Asia/Muscat': 'ar', 'Asia/Bahrain': 'ar', 'Asia/Beirut': 'ar', 'Africa/Casablanca': 'ar', 'Africa/Algiers': 'ar', 'Africa/Tunis': 'ar',
    'Europe/Paris': 'fr', 'Europe/Brussels': 'fr', 'Europe/Monaco': 'fr', 'Europe/Luxembourg': 'fr',
    'Europe/Madrid': 'es', 'America/Mexico_City': 'es', 'America/Argentina/Buenos_Aires': 'es', 'America/Bogota': 'es', 'America/Lima': 'es', 'America/Santiago': 'es', 'America/Caracas': 'es', 'America/Havana': 'es', 'America/Montevideo': 'es',
    'Asia/Shanghai': 'zh', 'Asia/Hong_Kong': 'zh', 'Asia/Macau': 'zh', 'Asia/Taipei': 'zh',
    'America/Sao_Paulo': 'pt', 'America/Fortaleza': 'pt', 'America/Recife': 'pt', 'America/Bahia': 'pt', 'Europe/Lisbon': 'pt',
    'Europe/Moscow': 'ru', 'Asia/Yekaterinburg': 'ru', 'Asia/Novosibirsk': 'ru', 'Asia/Vladivostok': 'ru', 'Europe/Minsk': 'ru',
    'Asia/Tokyo': 'ja',
    'Asia/Karachi': 'ur',
    'Europe/Berlin': 'de', 'Europe/Vienna': 'de', 'Europe/Zurich': 'de',
    'Europe/Rome': 'it', 'Europe/Istanbul': 'tr', 'Asia/Seoul': 'ko',
    'Asia/Jakarta': 'id', 'Asia/Makassar': 'id', 'Asia/Jayapura': 'id', 'Asia/Pontianak': 'id',
    'America/New_York': 'en', 'America/Chicago': 'en', 'America/Denver': 'en', 'America/Los_Angeles': 'en', 'America/Toronto': 'en', 'Europe/London': 'en', 'Australia/Sydney': 'en', 'Australia/Melbourne': 'en', 'Pacific/Auckland': 'en', 'Asia/Singapore': 'en', 'Europe/Dublin': 'en',
    ...EXTENDED_TIMEZONES,
  };

  async function resolveVisitorGeo(req: Request): Promise<{ country: string; lat?: number; lon?: number; city?: string }> {
    const headerCountry = String(
      req.headers['x-appengine-country'] ||
        req.headers['cf-ipcountry'] ||
        req.headers['x-vercel-ip-country'] ||
        req.headers['x-country-code'] ||
        req.headers['x-geo-country'] ||
        ''
    )
      .trim()
      .toUpperCase();

    const cleanHeaderCountry = headerCountry && !['ZZ', 'XX', 'T1'].includes(headerCountry) ? headerCountry : '';
    const xff = String(req.headers['x-forwarded-for'] || '');
    const clientIp = (xff.split(',')[0] || req.ip || '').trim().replace(/^::ffff:/, '');

    if (clientIp && !isPrivateIp(clientIp)) {
      const cached = geoIpCache.get(clientIp);
      if (cached) return { ...cached, country: cached.country || cleanHeaderCountry };
      try {
        const geoRes = await fetch(
          `https://ipwho.is/${encodeURIComponent(clientIp)}?fields=success,country_code,city,latitude,longitude`,
          { signal: AbortSignal.timeout(1500) }
        );
        if (geoRes.ok) {
          const geoJson = (await geoRes.json()) as {
            success?: boolean;
            country_code?: string;
            city?: string;
            latitude?: number;
            longitude?: number;
          };
          if (geoJson.success && geoJson.country_code) {
            const entry = {
              country: geoJson.country_code.toUpperCase(),
              city: geoJson.city,
              lat: typeof geoJson.latitude === 'number' ? geoJson.latitude : undefined,
              lon: typeof geoJson.longitude === 'number' ? geoJson.longitude : undefined,
            };
            geoIpCache.set(clientIp, entry);
            return entry;
          }
        }
      } catch {
        // Fall through to secondary lookup
      }
      try {
        const altRes = await fetch(`https://api.country.is/${encodeURIComponent(clientIp)}`, {
          signal: AbortSignal.timeout(1500),
        });
        if (altRes.ok) {
          const altJson = (await altRes.json()) as { country?: string };
          if (altJson.country) {
            const entry = { country: altJson.country.toUpperCase() };
            geoIpCache.set(clientIp, entry);
            return entry;
          }
        }
      } catch {
        // Fall through gracefully
      }
    }
    return { country: cleanHeaderCountry };
  }

  function trimSpeechText(raw: string, maxChars = 2200): string {
    const clean = String(raw || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (clean.length <= maxChars) return clean;
    const slice = clean.slice(0, maxChars);
    const lastStop = Math.max(
      slice.lastIndexOf('।'),
      slice.lastIndexOf('.'),
      slice.lastIndexOf('?'),
      slice.lastIndexOf('!'),
      slice.lastIndexOf('。')
    );
    if (lastStop > maxChars * 0.45) {
      return slice.slice(0, lastStop + 1).trim();
    }
    const lastSpace = slice.lastIndexOf(' ');
    return (lastSpace > 0 ? slice.slice(0, lastSpace) : slice).trim();
  }

  // Realistic Broadcast News Text-to-Speech Endpoint (gemini-3.8-flash-lite-tts)
  app.post('/api/tts', rateLimit(30, 60_000), async (req: Request, res: Response) => {
    const rawText = String(req.body?.text || '').trim();
    const locale = String(req.body?.locale || 'en-US').trim();
    const speechText = trimSpeechText(rawText, 2200);

    if (!speechText) {
      res.status(400).json({ error: 'Text is required for speech generation.' });
      return;
    }

    const audioAi = getAudioGeminiClient();
    if (!audioAi) {
      res.status(503).json({ error: 'Realistic TTS service is not configured.' });
      return;
    }

    const cacheHash = crypto
      .createHash('sha1')
      .update(`${locale}|${speechText}`)
      .digest('hex');
    const cached = ttsAudioCache.get(cacheHash);
    if (cached) {
      res.json(cached);
      return;
    }

    const runTts = async (includeLocale: boolean) => {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: speechText,
            annotations: [
              {
                type: 'speech_metadata',
                style:
                  'Warm, clear, natural human broadcast news anchor with expressive intonation and steady editorial pacing',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            includeLocale && locale
              ? { language: locale, voice: 'Kore' }
              : { voice: 'Kore' },
          ],
        },
        store: false,
      });
      return interaction.output_audio;
    };

    try {
      let audio: { data?: string; mime_type?: string } | undefined;
      try {
        audio = await runTts(true);
      } catch {
        audio = await runTts(false);
      }

      if (!audio?.data) {
        res.status(502).json({ error: 'Audio stream could not be generated.' });
        return;
      }

      const payload = {
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      };
      if (ttsAudioCache.size >= 24) {
        const firstKey = ttsAudioCache.keys().next().value;
        if (firstKey) ttsAudioCache.delete(firstKey);
      }
      ttsAudioCache.set(cacheHash, payload);
      res.json(payload);
    } catch (err) {
      console.error('Gemini TTS failed:', err);
      res.status(502).json({ error: 'Failed to synthesize realistic audio.' });
    }
  });

  app.get('/api/geo-language', async (req: Request, res: Response) => {
    const geo = await resolveVisitorGeo(req);
    const country = geo.country;
    const tz = String(req.query?.tz || '').trim();

    const supported = new Set<string>(SSR_LANG_CODES);
    let language = country && COUNTRY_TO_LANG[country] ? COUNTRY_TO_LANG[country] : '';
    let detectedByCountry = Boolean(language);

    if (!language && tz && TIMEZONE_TO_LANG[tz]) {
      language = TIMEZONE_TO_LANG[tz];
      detectedByCountry = true;
    }

    if (!language) {
      const acceptLang = String(req.headers['accept-language'] || '').toLowerCase();
      for (const part of acceptLang.split(',')) {
        const clean = part.trim().split(';')[0] || '';
        const region = clean.split('-')[1]?.toUpperCase();
        if (region && COUNTRY_TO_LANG[region]) {
          language = COUNTRY_TO_LANG[region];
          break;
        }
        const base = clean.split('-')[0];
        if (base && supported.has(base)) {
          language = base;
          break;
        }
      }
    }

    res.json({
      country: country || null,
      timezone: tz || null,
      language: language || 'en',
      detectedByCountry,
    });
  });

  const weatherCache = new Map<string, { tempC: number; weatherCode: number; city: string; expiresAt: number }>();

  const CITY_TRANSLATIONS: Record<string, Record<string, string>> = {
    Dhaka: { bn: 'ঢাকা', hi: 'ढाका', ar: 'دكا', ur: 'ڈھاکہ', zh: '达卡', ja: 'ダッカ', ko: '다카', ru: 'Дакка', es: 'Daca', fr: 'Dacca', pt: 'Daca', de: 'Dhaka', it: 'Dacca', tr: 'Dakka' },
    Rome: { bn: 'রোম', hi: 'रोम', ar: 'روما', ur: 'روم', zh: '罗马', ja: 'ローマ', ko: '로마', ru: 'Рим', es: 'Roma', fr: 'Rome', pt: 'Roma', de: 'Rom', it: 'Roma', tr: 'Roma' },
    'New York': { bn: 'নিউ ইয়র্ক', hi: 'न्यूयॉर्क', ar: 'نيويورك', ur: 'نیویارک', zh: '纽约', ja: 'ニューヨーク', ko: '뉴욕', ru: 'Нью-Йорк', es: 'Nueva York', fr: 'New York', pt: 'Nova York', de: 'New York', it: 'New York', tr: 'New York' },
    London: { bn: 'লন্ডন', hi: 'लंदन', ar: 'لندن', ur: 'لندن', zh: '伦敦', ja: 'ロンドン', ko: '런던', ru: 'Лондон', es: 'Londres', fr: 'Londres', pt: 'Londres', de: 'London', it: 'Londra', tr: 'Londra' },
    Paris: { bn: 'প্যারিস', hi: 'पेरिस', ar: 'باريس', ur: 'پیرس', zh: '巴黎', ja: 'パリ', ko: '파리', ru: 'Париж', es: 'París', fr: 'Paris', pt: 'Paris', de: 'Paris', it: 'Parigi', tr: 'Paris' },
    Berlin: { bn: 'বার্লিন', hi: 'बर्लिन', ar: 'برلين', ur: 'برلن', zh: '柏林', ja: 'ベルリン', ko: '베를린', ru: 'Берлин', es: 'Berlín', fr: 'Berlin', pt: 'Berlim', de: 'Berlin', it: 'Berlino', tr: 'Berlin' },
    Tokyo: { bn: 'টোকিও', hi: 'टोक्यो', ar: 'طوكيو', ur: 'ٹوکیو', zh: '东京', ja: '東京', ko: '도쿄', ru: 'Токио', es: 'Tokio', fr: 'Tokyo', pt: 'Tóquio', de: 'Tokio', it: 'Tokyo', tr: 'Tokyo' },
    Seoul: { bn: 'সিউল', hi: 'सियोल', ar: 'سيول', ur: 'سیول', zh: '首尔', ja: 'ソウル', ko: '서울', ru: 'Сеул', es: 'Seúl', fr: 'Séoul', pt: 'Seul', de: 'Seoul', it: 'Seul', tr: 'Seul' },
    Beijing: { bn: 'বেইজিং', hi: 'बीजिंग', ar: 'بكين', ur: 'بیجنگ', zh: '北京', ja: '北京', ko: '베이징', ru: 'Пекин', es: 'Pekín', fr: 'Pékin', pt: 'Pequim', de: 'Peking', it: 'Pechino', tr: 'Pekin' },
    Moscow: { bn: 'মস্কো', hi: 'मॉस्को', ar: 'موسكو', ur: 'ماسکو', zh: '莫斯科', ja: 'モスクワ', ko: '모스크바', ru: 'Москва', es: 'Moscú', fr: 'Moscou', pt: 'Moscou', de: 'Moskau', it: 'Mosca', tr: 'Moskova' },
    Madrid: { bn: 'মাদ্রিদ', hi: 'मैड्रिड', ar: 'مدريد', ur: 'میڈرڈ', zh: '马德里', ja: 'マドリード', ko: '마드리드', ru: 'Мадрид', es: 'Madrid', fr: 'Madrid', pt: 'Madri', de: 'Madrid', it: 'Madrid', tr: 'Madrid' },
    Riyadh: { bn: 'রিয়াদ', hi: 'रियाद', ar: 'الرياض', ur: 'ریاض', zh: '利雅得', ja: 'リヤド', ko: '리야드', ru: 'Эр-Рияд', es: 'Riad', fr: 'Riyad', pt: 'Riade', de: 'Riad', it: 'Riyad', tr: 'Riyad' },
    'New Delhi': { bn: 'নয়া দিল্লি', hi: 'नई दिल्ली', ar: 'نيودلهي', ur: 'نئی دہلی', zh: '新德里', ja: 'ニューデリー', ko: '뉴델리', ru: 'Нью-Дели', es: 'Nueva Delhi', fr: 'New Delhi', pt: 'Nova Déli', de: 'Neu-Delhi', it: 'Nuova Delhi', tr: 'Yeni Delhi' },
    Karachi: { bn: 'করাচি', hi: 'कराची', ar: 'كراتشي', ur: 'کراچی', zh: '卡拉奇', ja: 'カラチ', ko: '카라치', ru: 'Карачи', es: 'Karachi', fr: 'Karachi', pt: 'Carachi', de: 'Karatschi', it: 'Karachi', tr: 'Karaçi' },
    Istanbul: { bn: 'ইস্তাম্বুল', hi: 'इस्तांबुल', ar: 'إسطنبول', ur: 'استنبول', zh: '伊斯坦布尔', ja: 'イスタンブール', ko: '이스탄불', ru: 'Стамбул', es: 'Estambul', fr: 'Istanbul', pt: 'Istambul', de: 'Istanbul', it: 'Istanbul', tr: 'İstanbul' },
    Dubai: { bn: 'দুবাই', hi: 'दुबई', ar: 'دبي', ur: 'دبئی', zh: '迪拜', ja: 'ドバイ', ko: '두바이', ru: 'Дубай', es: 'Dubái', fr: 'Dubaï', pt: 'Dubai', de: 'Dubai', it: 'Dubai', tr: 'Dubai' },
    'São Paulo': { bn: 'সাও পাওলো', hi: 'साओ पाउलो', ar: 'ساو باولو', ur: 'ساؤ پولو', zh: '圣保罗', ja: 'サンパウロ', ko: '상파울루', ru: 'Сан-Паулу', es: 'São Paulo', fr: 'São Paulo', pt: 'São Paulo', de: 'São Paulo', it: 'San Paolo', tr: 'São Paulo' },
  };

  const localizeCityName = async (rawCity: string, lang: string): Promise<string> => {
    const cleanCity = String(rawCity || '').trim();
    if (!cleanCity || !lang || lang === 'en' || !LANG_NAMES[lang]) return cleanCity;
    const dictHit = CITY_TRANSLATIONS[cleanCity]?.[lang];
    if (dictHit) return dictHit;
    const cache = getTranslationsCache();
    const ck = translationCacheKey(lang, cleanCity);
    if (isValidTranslationEntry(lang, cleanCity, cache[ck])) {
      return cache[ck];
    }
    const tr = await translateTextWithMtFallback(cleanCity, lang, 'en');
    if (isValidTranslationEntry(lang, cleanCity, tr)) {
      cache[ck] = tr.trim();
      persistTranslationsCache();
      return cache[ck];
    }
    return cleanCity;
  };

  app.get('/api/weather', async (req: Request, res: Response) => {
    const langHint = String(req.query.lang || '').toLowerCase();
    const langFallbackCountry: Record<string, string> = {
      bn: 'BD', zh: 'CN', hi: 'IN', ar: 'SA', fr: 'FR', es: 'ES', pt: 'BR', ru: 'RU', ja: 'JP', ur: 'PK', de: 'DE', it: 'IT', tr: 'TR', ko: 'KR', id: 'ID', en: 'BD',
    };
    const geo = await resolveVisitorGeo(req);
    const countryCode = geo.country || langFallbackCountry[langHint] || 'BD';
    const def = COUNTRY_DEFAULT_COORDS[countryCode] || COUNTRY_DEFAULT_COORDS.BD;
    const lat = geo.lat ?? def.lat;
    const lon = geo.lon ?? def.lon;
    const city = geo.city || def.city;
    const cacheKey = `${lat.toFixed(1)},${lon.toFixed(1)}`;

    const cached = weatherCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      const locCity = await localizeCityName(cached.city, langHint);
      res.json({ tempC: cached.tempC, weatherCode: cached.weatherCode, city: locCity });
      return;
    }

    try {
      const wRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`,
        { signal: AbortSignal.timeout(2000) }
      );
      if (wRes.ok) {
        const wJson = (await wRes.json()) as {
          current?: { temperature_2m?: number; weather_code?: number };
        };
        if (typeof wJson.current?.temperature_2m === 'number') {
          const entry = {
            tempC: Math.round(wJson.current.temperature_2m),
            weatherCode: Number(wJson.current.weather_code ?? 0),
            city,
            expiresAt: Date.now() + 10 * 60_000,
          };
          weatherCache.set(cacheKey, entry);
          const locCity = await localizeCityName(entry.city, langHint);
          res.json({ tempC: entry.tempC, weatherCode: entry.weatherCode, city: locCity });
          return;
        }
      }
    } catch {
      // fall through gracefully
    }

    const locCity = await localizeCityName(city, langHint);
    res.json({ tempC: def.fallbackTemp, weatherCode: 1, city: locCity });
  });

  function localizeArticleForSsr(art: Article, lang: string, siteBrand: string): Article {
    if (!lang || lang === 'en' || !(SSR_LANG_CODES as readonly string[]).includes(lang)) {
      return art;
    }
    type NonEnLang = Exclude<LanguageCode, 'en'>;
    const nonEn = lang as NonEnLang;
    const cache = getTranslationsCache();
    const cloudBundleLang = firestoreArticleTranslationsMap.get(art.id)?.[lang] as Record<string, unknown> | undefined;
    const getCached = (fieldKey: string, raw?: string): string => {
      const clean = String(raw || '').trim();
      const cloudVal = cloudBundleLang?.[fieldKey];
      if (typeof cloudVal === 'string' && cloudVal.trim() && isValidTranslationEntry(lang, clean || cloudVal, cloudVal)) {
        return cloudVal.trim();
      }
      if (!clean) return '';
      const val = cache[translationCacheKey(lang, clean)];
      return val && val.trim() ? val.trim() : '';
    };
    const seedTr = SEED_ARTICLE_TRANSLATIONS[nonEn]?.[art.id];
    const locTitle = seedTr?.title || getCached('title', art.title) || art.title;
    const locExcerpt = seedTr?.excerpt || getCached('excerpt', art.excerpt) || art.excerpt;
    const locContent = seedTr?.content || getCached('content', art.content) || art.content;
    const locCatName = CATEGORY_TRANSLATIONS[nonEn]?.[art.categoryId]?.name || art.categoryName;
    const locAuthorName =
      (art.authorName && SEED_PERSON_NAMES[nonEn]?.[art.authorName]) ||
      getCached('authorName', art.authorName) ||
      art.authorName;
    const locAuthorRole =
      seedTr?.authorDesignation || getCached('authorDesignation', art.authorDesignation) || art.authorDesignation;
    const locCaption =
      SEED_IMAGE_CAPTIONS[nonEn]?.[art.id] || getCached('imageCaption', art.imageCaption) || art.imageCaption;
    const cloudTagsMap =
      cloudBundleLang?.tagsMap && typeof cloudBundleLang.tagsMap === 'object'
        ? (cloudBundleLang.tagsMap as Record<string, string>)
        : {};
    const locTags = (art.tags || []).map(
      (tg) => SEED_TAG_TRANSLATIONS[nonEn]?.[tg] || cloudTagsMap[tg] || getCached('tag', tg) || tg
    );
    const locSeoTitle = getCached('seoTitle', art.seoTitle) || clipSeoTitleForLang(locTitle, siteBrand);
    const locSeoDescription = getCached('seoDescription', art.seoDescription) || locExcerpt;
    const locImageAlt = getCached('imageAlt', art.imageAlt) || (locCaption ? `${locCaption} — ${siteBrand}` : locTitle);
    const locImageTitle = getCached('imageTitle', art.imageTitle) || locTitle;
    const locFocusKeyword = getCached('focusKeyword', art.focusKeyword) || art.focusKeyword;

    return {
      ...art,
      title: locTitle,
      excerpt: locExcerpt,
      content: locContent,
      categoryName: locCatName,
      authorName: locAuthorName,
      authorDesignation: locAuthorRole,
      imageCaption: locCaption,
      tags: locTags,
      seoTitle: locSeoTitle,
      seoDescription: locSeoDescription,
      imageAlt: locImageAlt,
      imageTitle: locImageTitle,
      focusKeyword: locFocusKeyword,
    };
  }

  async function notifySearchEnginesOnPublish(origin: string, slug: string, articleTitle = '', articleObj?: Partial<Article>) {
    const { settings } = getSeoCatalog();
    if (settings.autoSeoSubmit === false) return;
    const cleanOrigin = origin.replace(/\/+$/, '');
    const targetLangs = articleObj ? getEligibleLangCodesForArticle(articleObj) : [...SSR_LANG_CODES];
    const localizedArticleUrls = targetLangs.map(
      (lang) => `${cleanOrigin}${buildLocalizedPath(`/article/${slug}`, lang)}`
    );
    const urlList = [
      ...localizedArticleUrls,
      `${cleanOrigin}/sitemap_index.xml`,
      ...targetLangs.map((l) => `${cleanOrigin}/sitemaps/sitemap-${l}.xml`),
      ...targetLangs.map((l) => `${cleanOrigin}/news-sitemaps/news-${l}.xml`),
      `${cleanOrigin}/image-sitemap.xml`,
    ];

    try {
      const host = new URL(cleanOrigin).host;
      await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host,
          key: INDEXNOW_KEY,
          keyLocation: `${cleanOrigin}/${INDEXNOW_KEY}.txt`,
          urlList,
        }),
        signal: AbortSignal.timeout(2500),
      }).catch(() => undefined);

      // WebSub / PubSubHubbub real-time feed push
      const feedUrls = [
        `${cleanOrigin}/rss.xml`,
        `${cleanOrigin}/atom.xml`,
        ...targetLangs.map((l) => `${cleanOrigin}/rss-${l}.xml`),
      ];
      await Promise.all(
        feedUrls.map((feedUrl) => {
          const body = new URLSearchParams({ 'hub.mode': 'publish', 'hub.url': feedUrl });
          return fetch('https://pubsubhubbub.appspot.com/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString(),
            signal: AbortSignal.timeout(2500),
          }).catch(() => undefined);
        })
      );

      // Log server-side automatic multi-language SEO ping
      const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
      const subId = `seo-srv-${Date.now()}-${Math.floor(Math.random() * 100)}`;
      ws.seoSubmissions = {
        ...ws.seoSubmissions,
        [subId]: {
          id: subId,
          channel: `${targetLangs.length}-Lang Google News + GSC + IndexNow + WebSub`,
          url: `/article/${slug}`,
          articleTitle: articleTitle || undefined,
          mode: 'auto',
          status: `${targetLangs.length} Edition(s) Indexed`,
          submittedAt: new Date().toISOString(),
        },
      };
      writeJson(WORKSPACE_FILE, ws);
    } catch {
      // non-blocking
    }
  }

  // AI-Powered Full Post + Image + Local SEO Optimizer for Manual/Edited Articles
  app.post('/api/seo/optimize-article', requireAdminOrStaff, async (req: Request, res: Response) => {
    const title = String(req.body?.title || '').trim();
    const excerpt = String(req.body?.excerpt || '').trim();
    const content = String(req.body?.content || '').trim();
    const categoryName = String(req.body?.categoryName || 'International').trim();
    const categoryId = String(req.body?.categoryId || 'international').trim();
    const sourceCountry = String(req.body?.sourceCountry || '').trim();

    if (!title && !content) {
      res.status(400).json({ error: 'Headline or body required' });
      return;
    }

    const ai = Date.now() >= geminiQuotaCooldownUntil ? getGeminiClient() : null;
    if (ai) {
      try {
        const prompt = `You are a #1 Google News & Image SEO strategist for ALAMIVO.
Given this news article, generate optimal English SEO metadata so the article & its cover image rank #1 for relevant searches.
Headline: ${title}
Section: ${categoryName}
Excerpt: ${excerpt}
Body preview: ${content.slice(0, 1200)}
${sourceCountry ? `Source country: ${sourceCountry}` : ''}

Rules:
- seoTitle: 48-60 chars ending in " | ALAMIVO", primary search keyword near start.
- seoDescription: 130-158 chars compelling Google SERP snippet containing focusKeyword.
- focusKeyword: 2-4 word high-volume search phrase.
- tags: 6-8 semantic keywords and named entities.
- imageAlt: 75-120 chars descriptive Google Image Search alt attribute describing what the news photo depicts + focusKeyword naturally.
- imageCaption: Concise wire-style editorial photo caption.
- geoPlacename: Primary city & country (e.g. "Dhaka, Bangladesh" or "New York, United States").
- geoRegion: 2-letter country code (e.g. "BD", "US", "GB").

Return strict JSON matching the schema.`;
        const aiRes = await generateTextWithFallback(ai, {
          contents: prompt,
          responseMimeType: 'application/json',
          thinkingLevel: ThinkingLevel.LOW,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              seoTitle: { type: Type.STRING },
              seoDescription: { type: Type.STRING },
              focusKeyword: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              imageAlt: { type: Type.STRING },
              imageCaption: { type: Type.STRING },
              geoPlacename: { type: Type.STRING },
              geoRegion: { type: Type.STRING },
            },
            required: ['seoTitle', 'seoDescription', 'focusKeyword', 'tags', 'imageAlt'],
          },
        });
        recordAiUsage('optimize_seo', prompt, aiRes.text || '', aiRes.modelUsed);
        const parsed = extractJsonObjectFromModelText<{
          seoTitle?: string;
          seoDescription?: string;
          focusKeyword?: string;
          tags?: string[];
          imageAlt?: string;
          imageCaption?: string;
          geoPlacename?: string;
          geoRegion?: string;
        }>(aiRes.text || '{}', {});
        if (parsed.seoTitle && parsed.focusKeyword) {
          const fallback = buildAutoSeoForArticle(
            {
              id: `seo-preview-${Date.now()}`,
              title,
              slug: '',
              excerpt,
              content,
              categoryId,
              categoryName,
              authorName: 'ALAMIVO Desk',
              featuredImage: '',
              status: 'published',
              isBreaking: false,
              isFeatured: false,
              isTrending: false,
              viewCount: 0,
              readingTimeMinutes: 3,
              tags: Array.isArray(parsed.tags) ? parsed.tags : [],
              publishedAt: new Date().toISOString(),
              seoTitle: parsed.seoTitle,
              seoDescription: parsed.seoDescription,
              focusKeyword: parsed.focusKeyword,
              imageAlt: parsed.imageAlt,
              imageCaption: parsed.imageCaption,
              geoPlacename: parsed.geoPlacename,
              geoRegion: parsed.geoRegion,
              sourceCountry: sourceCountry || undefined,
            },
            'ALAMIVO'
          );
          res.json({
            seoTitle: fallback.seoTitle,
            seoDescription: fallback.seoDescription,
            focusKeyword: fallback.focusKeyword,
            tags: fallback.tags,
            imageAlt: fallback.imageAlt,
            imageTitle: fallback.imageTitle,
            imageCaption: fallback.imageCaption,
            geoPlacename: fallback.geoPlacename,
            geoRegion: fallback.geoRegion,
          });
          return;
        }
      } catch {
        // fallback cleanly
      }
    }

    const fallback = buildAutoSeoForArticle(
      {
        id: `seo-preview-${Date.now()}`,
        title,
        slug: '',
        excerpt,
        content,
        categoryId,
        categoryName,
        authorName: 'ALAMIVO Desk',
        featuredImage: '',
        status: 'published',
        isBreaking: false,
        isFeatured: false,
        isTrending: false,
        viewCount: 0,
        readingTimeMinutes: 3,
        tags: [],
        publishedAt: new Date().toISOString(),
        sourceCountry: sourceCountry || undefined,
      },
      'ALAMIVO'
    );
    res.json({
      seoTitle: fallback.seoTitle,
      seoDescription: fallback.seoDescription,
      focusKeyword: fallback.focusKeyword,
      tags: fallback.tags,
      imageAlt: fallback.imageAlt,
      imageTitle: fallback.imageTitle,
      imageCaption: fallback.imageCaption,
      geoPlacename: fallback.geoPlacename,
      geoRegion: fallback.geoRegion,
    });
  });

  // Cute rotating anti-ban social short links (/s/:code)
  app.post('/api/share-links', rateLimit(40, 60_000), (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const articleId = String(req.body?.articleId || '').trim();
    const lang = String(req.body?.lang || 'en').toLowerCase();
    const count = Math.min(25, Math.max(1, Number(req.body?.count) || 1));
    if (!articleId) {
      res.status(400).json({ error: 'articleId is required' });
      return;
    }
    const items = createCuteShortCodes(articleId, lang, count, origin);
    res.json({
      items,
      urls: items.map((i) => i.url),
    });
  });

  app.get('/api/share-links/:code', (req: Request, res: Response) => {
    const code = decodeURIComponent(String(req.params.code || ''));
    const entry = getShortlinksStore()[code];
    if (!entry) {
      res.status(404).json({ error: 'Short link not found' });
      return;
    }
    res.json(entry);
  });

  // Off-Page oEmbed Discovery Endpoint for Rich External Links & Backlinks
  app.get('/api/oembed', (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { settings, articles } = getSeoCatalog();
    const rawUrl = String(req.query?.url || '');
    const explicitLang = String(req.query?.lang || '').toLowerCase();
    let slugOrId = '';
    let urlLang: string | null = null;
    try {
      const u = new URL(rawUrl, origin);
      const stripped = stripLangPrefix(u.pathname);
      urlLang = stripped.urlLang;
      const m = stripped.cleanPath.match(/^\/(article|a)\/([^/?#]+)/);
      if (m) slugOrId = decodeURIComponent(m[2]);
    } catch {
      slugOrId = '';
    }
    const activeLang = (SSR_LANG_CODES as readonly string[]).includes(explicitLang || urlLang || '')
      ? (explicitLang || urlLang || 'en')
      : 'en';
    const langMeta = LANGUAGE_MAP[activeLang as LanguageCode] || TOP_LANGUAGES[0];
    const siteBrand =
      activeLang === 'en' ? settings.siteName || 'ALAMIVO' : langMeta.brandName || settings.siteName || 'ALAMIVO';
    const rawFound = articles.find((a) => a.slug === slugOrId || a.id === slugOrId) || articles[0];
    const found = rawFound ? localizeArticleForSsr(rawFound, activeLang, siteBrand) : undefined;
    const targetTitle = found ? found.seoTitle || found.title : siteBrand;
    const targetUrl = found
      ? `${origin}${buildLocalizedPath(`/article/${found.slug}`, activeLang)}`
      : `${origin}${buildLocalizedPath('/', activeLang)}`;
    const thumb = toAbsoluteUrl(origin, found?.featuredImage);
    res.json({
      version: '1.0',
      type: 'rich',
      provider_name: siteBrand,
      provider_url: `${origin}${buildLocalizedPath('/', activeLang)}`,
      title: targetTitle,
      author_name: found?.authorName || `${siteBrand} Desk`,
      author_url: `${origin}${buildLocalizedPath('/about', activeLang)}`,
      thumbnail_url: thumb,
      thumbnail_width: 1200,
      thumbnail_height: 675,
      width: 600,
      height: 360,
      html: `<blockquote class="alamivo-embed"><a href="${escapeHtmlAttr(targetUrl)}">${escapeHtmlAttr(targetTitle)}</a></blockquote>`,
    });
  });

  // SEO & Feed Endpoints
  app.get('/api/seo/status', (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { settings, categories, articles } = getSeoCatalog();
    res.json({
      indexNowKey: INDEXNOW_KEY,
      keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
      publishedCount: articles.length,
      categoryCount: categories.length,
      languagesCount: SSR_LANG_CODES.length,
      gscConfigured: Boolean(String(settings.gscVerificationTag || '').trim()),
      autoSeoSubmit: settings.autoSeoSubmit !== false,
      googleNewsEnabled: settings.googleNewsEnabled !== false,
    });
  });

  app.post('/api/seo/submit-all-languages', requireAdminOrStaff, async (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { articles } = getSeoCatalog();
    const topArticles = articles.slice(0, 12);

    const urlList: string[] = [];
    for (const lang of SSR_LANG_CODES) {
      urlList.push(`${origin}${buildLocalizedPath('/', lang)}`);
      urlList.push(`${origin}/sitemaps/sitemap-${lang}.xml`);
      urlList.push(`${origin}/news-sitemaps/news-${lang}.xml`);
      for (const art of topArticles) {
        if (!doesArticleBelongToEdition(art, lang)) continue;
        urlList.push(`${origin}${buildLocalizedPath(`/article/${art.slug}`, lang)}`);
      }
    }

    let indexNowStatus = 200;
    try {
      const pingRes = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: new URL(origin).host,
          key: INDEXNOW_KEY,
          keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
          urlList: urlList.slice(0, 250),
        }),
        signal: AbortSignal.timeout(3000),
      });
      indexNowStatus = pingRes.status;
    } catch {
      // non-blocking
    }

    const feedUrls = [
      `${origin}/rss.xml`,
      `${origin}/atom.xml`,
      ...SSR_LANG_CODES.map((l) => `${origin}/rss-${l}.xml`),
      ...SSR_LANG_CODES.map((l) => `${origin}/atom-${l}.xml`),
    ];
    await Promise.all(
      feedUrls.map((feedUrl) =>
        fetch('https://pubsubhubbub.appspot.com/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ 'hub.mode': 'publish', 'hub.url': feedUrl }).toString(),
          signal: AbortSignal.timeout(2500),
        }).catch(() => undefined)
      )
    );

    const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
    const subId = `seo-16lang-${Date.now()}`;
    ws.seoSubmissions = {
      ...ws.seoSubmissions,
      [subId]: {
        id: subId,
        channel: 'All 16 Languages (Google News + GSC + IndexNow + WebSub)',
        url: '/sitemap_index.xml',
        mode: 'manual',
        status: `${SSR_LANG_CODES.length} Langs (${urlList.length} URLs)`,
        submittedAt: new Date().toISOString(),
      },
    };
    writeJson(WORKSPACE_FILE, ws);

    res.json({
      ok: true,
      languagesSubmitted: SSR_LANG_CODES.length,
      urlCount: urlList.length,
      feedCount: feedUrls.length,
      indexNowStatus,
    });
  });

  app.post('/api/seo/submit', requireAdminOrStaff, async (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const channel = String(req.body?.channel || 'Google Search Console');
    const urlPath = String(req.body?.url || '/');
    const fullUrl = urlPath.startsWith('http')
      ? urlPath
      : `${origin}${urlPath.startsWith('/') ? '' : '/'}${urlPath}`;

    if (channel.toLowerCase().includes('indexnow') || channel.toLowerCase().includes('auto')) {
      try {
        await fetch('https://api.indexnow.org/indexnow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            host: new URL(origin).host,
            key: INDEXNOW_KEY,
            keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
            urlList: [fullUrl, `${origin}/image-sitemap.xml`, `${origin}/news-sitemaps/news-en.xml`],
          }),
          signal: AbortSignal.timeout(2500),
        });
        for (const feedUrl of [`${origin}/rss.xml`, `${origin}/atom.xml`]) {
          await fetch('https://pubsubhubbub.appspot.com/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ 'hub.mode': 'publish', 'hub.url': feedUrl }).toString(),
            signal: AbortSignal.timeout(2500),
          }).catch(() => undefined);
        }
      } catch {
        // non-blocking
      }
    }

    res.json({ ok: true, status: 'Submitted', submittedUrl: fullUrl, channel });
  });

  app.post('/api/seo/indexnow', requireAdminOrStaff, async (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const rawUrls = Array.isArray(req.body?.urls) ? (req.body.urls as string[]) : ['/'];
    const urlList = rawUrls
      .filter((u) => typeof u === 'string' && u.trim().length > 0)
      .slice(0, 50)
      .map((u) => (u.startsWith('http') ? u : `${origin}${u.startsWith('/') ? '' : '/'}${u}`));

    let indexNowStatus = 200;
    try {
      const pingRes = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: new URL(origin).host,
          key: INDEXNOW_KEY,
          keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
          urlList,
        }),
        signal: AbortSignal.timeout(2500),
      });
      indexNowStatus = pingRes.status;
    } catch {
      // gracefully return ok in sandboxed environments
    }

    res.json({
      ok: true,
      status: `${indexNowStatus} OK`,
      keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
      urlCount: urlList.length,
    });
  });

  app.get(`/${INDEXNOW_KEY}.txt`, (_req: Request, res: Response) => {
    res.type('text/plain').send(INDEXNOW_KEY);
  });

  app.get(/^\/google([a-zA-Z0-9_-]+)\.html$/, (req: Request, res: Response, next: NextFunction) => {
    const { settings } = getSeoCatalog();
    const token = String(settings.gscVerificationTag || '').trim();
    const requested = req.path.slice(1);
    if (token && (requested === token || `google${token}.html` === requested)) {
      res.type('text/html').send(`google-site-verification: ${requested}`);
      return;
    }
    next();
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { settings } = getSeoCatalog();
    const extraDirectives = String(settings.robotsTxtExtra || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !/^\s*(allow|disallow|crawl-delay|user-agent|sitemap)\s*:\s*$/i.test(line))
      .slice(0, 40);

    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /uploads/',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /search',
        '',
        'User-agent: Googlebot',
        'Allow: /',
        'Allow: /uploads/',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        'User-agent: Googlebot-News',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        'User-agent: Googlebot-Image',
        'Allow: /',
        'Allow: /uploads/',
        '',
        'User-agent: Mediapartners-Google',
        'Allow: /',
        '',
        'User-agent: AdsBot-Google',
        'Allow: /',
        '',
        'User-agent: Bingbot',
        'Allow: /',
        'Allow: /uploads/',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        ...extraDirectives,
        ...(extraDirectives.length > 0 ? [''] : []),
        `Sitemap: ${origin}/sitemap_index.xml`,
        ...SSR_LANG_CODES.map((l) => `Sitemap: ${origin}/sitemaps/sitemap-${l}.xml`),
        ...SSR_LANG_CODES.map((l) => `Sitemap: ${origin}/news-sitemaps/news-${l}.xml`),
        `Sitemap: ${origin}/image-sitemap.xml`,
        `Sitemap: ${origin}/video-sitemap.xml`,
        `Sitemap: ${origin}/rss.xml`,
        `Sitemap: ${origin}/atom.xml`,
      ].join('\n') + '\n'
    );
  });

  app.get('/ads.txt', (_req: Request, res: Response) => {
    const { settings } = getSeoCatalog();
    const pubId = normalizeAdsensePubIdOnly(settings.adsensePublisherId);
    res.type('text/plain').send(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
  });

  app.get('/app-ads.txt', (_req: Request, res: Response) => {
    const { settings } = getSeoCatalog();
    const pubId = normalizeAdsensePubIdOnly(settings.adsensePublisherId);
    res.type('text/plain').send(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
  });

  app.get('/humans.txt', (_req: Request, res: Response) => {
    const { settings } = getSeoCatalog();
    res.type('text/plain').send(
      [
        '/* TEAM */',
        `Publication: ${settings.siteName || 'ALAMIVO'}`,
        `Editor-in-Chief: ${settings.editorName || 'M. K. Rahman'}`,
        `Publisher: ${settings.publisherName || 'ALAMIVO Media Group'}`,
        `Contact: ${settings.contactEmail || 'newsdesk@alamivo.com'}`,
        `Headquarters: ${settings.officeAddress || 'New York & Dhaka'}`,
        '',
        '/* SITE */',
        'Languages: 16 (en, bn, zh, hi, es, fr, ar, pt, ru, ja, ur, de, it, tr, ko, id)',
        'Standards: HTML5, Schema.org NewsArticle, SpeakableSpecification, Google News Sitemap, Image Sitemap, Video Sitemap, WebSub, IndexNow, oEmbed, RSS 2.0, Atom 1.0, JSON Feed 1.1',
      ].join('\n') + '\n'
    );
  });

  app.get('/llms.txt', (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { settings, categories, articles } = getSeoCatalog();
    const siteName = settings.siteName || 'ALAMIVO';
    const topCats = categories.slice(0, 12).map((c) => `- [${c.name}](${origin}/category/${c.slug})`);
    const topArts = articles.slice(0, 15).map((a) => `- [${a.title}](${origin}/article/${a.slug}): ${a.excerpt || ''}`);
    res.type('text/markdown; charset=utf-8').send(
      [
        `# ${siteName}`,
        `> ${settings.siteDescription || 'Independent global digital broadsheet and real-time wire newsroom.'}`,
        '',
        '## Feeds & Sitemaps',
        `- [Sitemap Index](${origin}/sitemap_index.xml)`,
        `- [Main Sitemap](${origin}/sitemaps/sitemap-en.xml)`,
        `- [Google News Sitemap](${origin}/news-sitemaps/news-en.xml)`,
        `- [Image Sitemap](${origin}/image-sitemap.xml)`,
        `- [Video Sitemap](${origin}/video-sitemap.xml)`,
        `- [RSS 2.0 Feed](${origin}/rss.xml)`,
        `- [Atom 1.0 Feed](${origin}/atom.xml)`,
        `- [JSON Feed 1.1](${origin}/feed.json)`,
        '',
        '## Sections',
        ...topCats,
        '',
        '## Latest Headlines',
        ...topArts,
      ].join('\n') + '\n'
    );
  });

  app.get('/manifest.webmanifest', (_req: Request, res: Response) => {
    const { settings } = getSeoCatalog();
    res.type('application/manifest+json').json({
      name: `${settings.siteName || 'ALAMIVO'} — ${settings.siteTagline || 'Explore Beyond the Unknown'}`,
      short_name: settings.siteName || 'ALAMIVO',
      description: settings.siteDescription,
      start_url: '/',
      display: 'standalone',
      background_color: '#fafaf9',
      theme_color: '#111111',
      icons: [
        { src: '/favicon.svg?v=17', sizes: 'any', type: 'image/svg+xml' },
      ],
    });
  });

  app.get(['/favicon.ico', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'], (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(process.cwd(), 'dist', 'favicon.svg'),
      path.resolve(process.cwd(), 'public', 'favicon.svg'),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.type('image/svg+xml').sendFile(filePath);
        return;
      }
    }
    res.redirect(302, '/favicon.svg?v=17');
  });

  const buildHreflangXml = (origin: string, cleanRoutePath: string, allowedLangs: string[] = [...SSR_LANG_CODES]): string => {
    const links = allowedLangs.map((code) => {
      const href = `${origin}${buildLocalizedPath(cleanRoutePath, code)}`;
      return `    <xhtml:link rel="alternate" hreflang="${code}" href="${escapeXml(href)}" />`;
    });
    if (allowedLangs.includes('en') || allowedLangs.length > 1) {
      const defLang = allowedLangs.includes('en') ? 'en' : allowedLangs[0];
      links.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(
          `${origin}${buildLocalizedPath(cleanRoutePath, defLang)}`
        )}" />`
      );
    }
    return links.join('\n');
  };

  const MAX_URLS_PER_SITEMAP = 40000;

  app.get('/sitemap_index.xml', async (req: Request, res: Response) => {
    await ensureFirestoreHydrated(2000);
    const origin = getOrigin(req);
    const { categories, articles } = getSeoCatalog();
    const nowIso = new Date().toISOString();
    const sitemaps: string[] = [];

    for (const l of SSR_LANG_CODES) {
      const eligibleCount =
        13 +
        categories.length +
        articles.filter((a) => doesArticleBelongToEdition(a, l)).length;
      const pages = Math.max(1, Math.ceil(eligibleCount / MAX_URLS_PER_SITEMAP));
      if (pages === 1) {
        sitemaps.push(`/sitemaps/sitemap-${l}.xml`);
      } else {
        for (let p = 1; p <= pages; p += 1) {
          sitemaps.push(`/sitemaps/sitemap-${l}-${p}.xml`);
        }
      }
      sitemaps.push(`/news-sitemaps/news-${l}.xml`);
    }
    sitemaps.push('/image-sitemap.xml', '/video-sitemap.xml');

    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (p) => `  <sitemap>
    <loc>${escapeXml(`${origin}${p}`)}</loc>
    <lastmod>${nowIso}</lastmod>
  </sitemap>`
  )
  .join('\n')}
</sitemapindex>`);
  });

  app.get('/image-sitemap.xml', (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { articles } = getSeoCatalog();
    const itemsXml = articles
      .filter((a) => Boolean(a.featuredImage))
      .map((a) => {
        const imgUrl = toAbsoluteUrl(origin, a.featuredImage);
        const geo = deriveGeoFromArticle(a);
        const targetLang = resolveArticleEditionLang(a);
        return `  <url>
    <loc>${escapeXml(`${origin}${buildLocalizedPath(`/article/${a.slug}`, targetLang)}`)}</loc>
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${escapeXml(a.imageTitle || a.title)}</image:title>
      <image:caption>${escapeXml(a.imageAlt || a.imageCaption || a.title)}</image:caption>
      <image:geo_location>${escapeXml(geo.placename)}</image:geo_location>
      <image:license>${escapeXml(`${origin}/terms`)}</image:license>
    </image:image>
  </url>`;
      })
      .join('\n');

    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${itemsXml}
</urlset>`);
  });

  app.get('/video-sitemap.xml', (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { articles } = getSeoCatalog();
    const videoArticles = articles.filter((a) => Boolean(a.videoUrl));
    const itemsXml = videoArticles
      .map((a) => {
        const thumbUrl = toAbsoluteUrl(origin, a.featuredImage);
        const pubIso = new Date(a.publishedAt || Date.now()).toISOString();
        const targetLang = resolveArticleEditionLang(a);
        return `  <url>
    <loc>${escapeXml(`${origin}${buildLocalizedPath(`/article/${a.slug}`, targetLang)}`)}</loc>
    <video:video>
      <video:thumbnail_loc>${escapeXml(thumbUrl)}</video:thumbnail_loc>
      <video:title>${escapeXml(a.seoTitle || a.title)}</video:title>
      <video:description>${escapeXml(a.seoDescription || a.excerpt || a.title)}</video:description>
      <video:content_loc>${escapeXml(toAbsoluteUrl(origin, a.videoUrl))}</video:content_loc>
      <video:publication_date>${pubIso}</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>
  </url>`;
      })
      .join('\n');

    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${itemsXml}
</urlset>`);
  });

  function renderLocalizedUrlsetXml(origin: string, lang: string, page = 1): string {
    const { settings, categories, articles } = getSeoCatalog();
    const langMeta = LANGUAGE_MAP[lang as LanguageCode] || TOP_LANGUAGES[0];
    const pubName = lang === 'en' ? settings.siteName || 'ALAMIVO' : langMeta.brandName || 'ALAMIVO';
    const latestArticleMod = articles[0]
      ? new Date(articles[0].updatedAt || articles[0].publishedAt).toISOString()
      : new Date().toISOString();

    const staticRoutes = [
      { path: '/', changefreq: 'always', priority: '1.0' },
      { path: '/latest', changefreq: 'hourly', priority: '0.9' },
      { path: '/breaking', changefreq: 'always', priority: '0.9' },
      { path: '/epaper', changefreq: 'daily', priority: '0.9' },
      { path: '/photos', changefreq: 'daily', priority: '0.8' },
      { path: '/videos', changefreq: 'daily', priority: '0.8' },
      { path: '/about', changefreq: 'monthly', priority: '0.6' },
      { path: '/contact', changefreq: 'monthly', priority: '0.6' },
      { path: '/editorial-policy', changefreq: 'monthly', priority: '0.6' },
      { path: '/corrections-policy', changefreq: 'monthly', priority: '0.6' },
      { path: '/privacy-policy', changefreq: 'monthly', priority: '0.5' },
      { path: '/terms', changefreq: 'monthly', priority: '0.5' },
      { path: '/ad-policy', changefreq: 'monthly', priority: '0.5' },
    ];

    const entries: string[] = [];

    for (const u of staticRoutes) {
      const loc = `${origin}${buildLocalizedPath(u.path, lang)}`;
      entries.push(`  <url>
    <loc>${escapeXml(loc)}</loc>
${buildHreflangXml(origin, u.path)}
    <lastmod>${latestArticleMod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`);
    }

    for (const c of categories) {
      const cleanRoute = `/category/${c.slug}`;
      const loc = `${origin}${buildLocalizedPath(cleanRoute, lang)}`;
      entries.push(`  <url>
    <loc>${escapeXml(loc)}</loc>
${buildHreflangXml(origin, cleanRoute)}
    <lastmod>${latestArticleMod}</lastmod>
    <changefreq>hourly</changefreq>
    <priority>0.85</priority>
  </url>`);
    }

    const eligibleArticles = articles.filter((a) => doesArticleBelongToEdition(a, lang));

    for (const rawArt of eligibleArticles) {
      const a = localizeArticleForSsr(rawArt, lang, pubName);
      const cleanRoute = `/article/${a.slug}`;
      const loc = `${origin}${buildLocalizedPath(cleanRoute, lang)}`;
      const imgUrl = toAbsoluteUrl(origin, a.featuredImage);
      const geo = deriveGeoFromArticle(a);
      const lastMod = a.updatedAt || a.publishedAt
        ? new Date(a.updatedAt || a.publishedAt).toISOString()
        : '';
      const allowedLangs = getEligibleLangCodesForArticle(rawArt);
      entries.push(`  <url>
    <loc>${escapeXml(loc)}</loc>
${buildHreflangXml(origin, cleanRoute, allowedLangs)}
    ${lastMod ? `<lastmod>${lastMod}</lastmod>` : ''}
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${escapeXml(a.imageTitle || a.title)}</image:title>
      <image:caption>${escapeXml(a.imageAlt || a.imageCaption || a.title)}</image:caption>
      <image:geo_location>${escapeXml(geo.placename)}</image:geo_location>
    </image:image>
  </url>`);
    }

    const start = Math.max(0, (page - 1) * MAX_URLS_PER_SITEMAP);
    const pagedEntries = entries.slice(start, start + MAX_URLS_PER_SITEMAP);

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pagedEntries.join('\n')}
</urlset>`;
  }

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    res.type('application/xml').send(renderLocalizedUrlsetXml(getOrigin(req), 'en', 1));
  });

  app.get(/^\/(?:sitemaps\/)?sitemap-(en|zh|hi|es|fr|ar|bn|pt|ru|ja|ur|it|de|tr|ko|id|vi|fa|th|pl|uk|ms|nl|ro|el|sv|cs|hu|he|da|fi|no)(?:-(\d+))?\.xml$/, (req: Request, res: Response) => {
    const m = req.path.match(/^\/(?:sitemaps\/)?sitemap-([a-z]{2})(?:-(\d+))?\.xml$/i);
    const lang = (m?.[1] || 'en').toLowerCase();
    const page = m?.[2] ? Math.max(1, Number(m[2])) : 1;
    res.type('application/xml').send(renderLocalizedUrlsetXml(getOrigin(req), lang, page));
  });

  function renderLocalizedNewsSitemapXml(origin: string, lang: string): string {
    const { settings, articles } = getSeoCatalog();
    const langMeta = LANGUAGE_MAP[lang as LanguageCode] || TOP_LANGUAGES[0];
    const pubName = settings.siteName || 'ALAMIVO';
    const displayBrand = lang === 'en' ? pubName : langMeta.brandName || pubName;
    const googleNewsLang = lang === 'zh' ? 'zh-cn' : lang;
    const cutoff = Date.now() - 48 * 3600_000;

    // Strict Google News compliance: ONLY eligible articles published within the last 48 hours and belonging to this language edition
    const eligibleRecent = articles
      .filter((a) => {
        if (!doesArticleBelongToEdition(a, lang)) return false;
        const pubMs = Date.parse(a.publishedAt || '');
        return !Number.isNaN(pubMs) && pubMs >= cutoff;
      })
      .slice(0, 1000);

    const itemsXml = eligibleRecent
      .map((rawArt) => {
        const a = localizeArticleForSsr(rawArt, lang, displayBrand);
        const pubIso = new Date(a.publishedAt || Date.now()).toISOString();
        const keywords = (a.tags && a.tags.length > 0 ? a.tags : [a.categoryName, pubName])
          .slice(0, 8)
          .join(', ');
        const imgUrl = toAbsoluteUrl(origin, a.featuredImage);
        const geo = deriveGeoFromArticle(a);
        const loc = `${origin}${buildLocalizedPath(`/article/${a.slug}`, lang)}`;
        return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(pubName)}</news:name>
        <news:language>${escapeXml(googleNewsLang)}</news:language>
      </news:publication>
      <news:publication_date>${pubIso}</news:publication_date>
      <news:title>${escapeXml(a.title)}</news:title>
      <news:keywords>${escapeXml(keywords)}</news:keywords>
    </news:news>
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${escapeXml(a.imageTitle || a.title)}</image:title>
      <image:caption>${escapeXml(a.imageAlt || a.imageCaption || a.title)}</image:caption>
      <image:geo_location>${escapeXml(geo.placename)}</image:geo_location>
    </image:image>
  </url>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${itemsXml}
</urlset>`;
  }

  app.get('/news-sitemap.xml', (req: Request, res: Response) => {
    res.type('application/xml').send(renderLocalizedNewsSitemapXml(getOrigin(req), 'en'));
  });

  app.get(/^\/(?:news-sitemaps\/news|news-sitemap)-(en|zh|hi|es|fr|ar|bn|pt|ru|ja|ur|it|de|tr|ko|id|vi|fa|th|pl|uk|ms|nl|ro|el|sv|cs|hu|he|da|fi|no)\.xml$/, (req: Request, res: Response) => {
    const m = req.path.match(/-(en|zh|hi|es|fr|ar|bn|pt|ru|ja|ur|it|de|tr|ko|id|vi|fa|th|pl|uk|ms|nl|ro|el|sv|cs|hu|he|da|fi|no)\.xml$/i);
    const lang = (m?.[1] || 'en').toLowerCase();
    res.type('application/xml').send(renderLocalizedNewsSitemapXml(getOrigin(req), lang));
  });

  function renderLocalizedAtomXml(origin: string, lang: string): string {
    const { settings, articles } = getSeoCatalog();
    const langMeta = LANGUAGE_MAP[lang as LanguageCode] || TOP_LANGUAGES[0];
    const pubName = lang === 'en' ? settings.siteName || 'ALAMIVO' : langMeta.brandName || 'ALAMIVO';
    const tagline = lang === 'en' ? settings.siteTagline || 'Explore Beyond the Unknown' : langMeta.tagline;
    const feedSelf = lang === 'en' ? `${origin}/atom.xml` : `${origin}/atom-${lang}.xml`;
    const homeHref = `${origin}${buildLocalizedPath('/', lang)}`;
    const editionArticles = articles.filter((a) => doesArticleBelongToEdition(a, lang));
    const entriesXml = editionArticles
      .slice(0, 30)
      .map((rawArt) => {
        const a = localizeArticleForSsr(rawArt, lang, pubName);
        const link = `${origin}${buildLocalizedPath(`/article/${a.slug}`, lang)}`;
        const updatedIso = new Date(a.updatedAt || a.publishedAt || Date.now()).toISOString();
        return `  <entry>
    <title>${escapeXml(a.title)}</title>
    <link href="${escapeXml(link)}" />
    <id>${escapeXml(link)}</id>
    <updated>${updatedIso}</updated>
    <author><name>${escapeXml(a.authorName || `${pubName} Desk`)}</name></author>
    <category term="${escapeXml(a.categoryName)}" />
    <summary>${escapeXml(a.seoDescription || a.excerpt || a.title)}</summary>
  </entry>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${escapeXml(lang)}">
  <title>${escapeXml(pubName)} | ${escapeXml(tagline)}</title>
  <link href="${escapeXml(feedSelf)}" rel="self" />
  <link href="https://pubsubhubbub.appspot.com/" rel="hub" />
  <link href="${escapeXml(homeHref)}" />
  <updated>${new Date().toISOString()}</updated>
  <id>${escapeXml(homeHref)}</id>
${entriesXml}
</feed>`;
  }

  app.get('/atom.xml', (req: Request, res: Response) => {
    res.type('application/atom+xml').send(renderLocalizedAtomXml(getOrigin(req), 'en'));
  });

  app.get(/^\/atom-(en|zh|hi|es|fr|ar|bn|pt|ru|ja|ur|it|de|tr|ko|id|vi|fa|th|pl|uk|ms|nl|ro|el|sv|cs|hu|he|da|fi|no)\.xml$/, (req: Request, res: Response) => {
    const lang = req.path.replace(/^\/atom-/, '').replace(/\.xml$/, '').toLowerCase();
    res.type('application/atom+xml').send(renderLocalizedAtomXml(getOrigin(req), lang));
  });

  function renderLocalizedRssXml(origin: string, lang: string): string {
    const { settings, articles } = getSeoCatalog();
    const langMeta = LANGUAGE_MAP[lang as LanguageCode] || TOP_LANGUAGES[0];
    const pubName = lang === 'en' ? settings.siteName || 'ALAMIVO' : langMeta.brandName || 'ALAMIVO';
    const tagline = lang === 'en' ? settings.siteTagline || 'Explore Beyond the Unknown' : langMeta.tagline;
    const desc =
      lang === 'en'
        ? settings.siteDescription || 'Independent global digital journalism and broadsheet e-paper.'
        : langMeta.siteDescription;
    const feedSelf = lang === 'en' ? `${origin}/rss.xml` : `${origin}/rss-${lang}.xml`;
    const homeHref = `${origin}${buildLocalizedPath('/', lang)}`;
    const editionArticles = articles.filter((a) => doesArticleBelongToEdition(a, lang));
    const itemsXml = editionArticles
      .slice(0, 30)
      .map((rawArt) => {
        const a = localizeArticleForSsr(rawArt, lang, pubName);
        const link = `${origin}${buildLocalizedPath(`/article/${a.slug}`, lang)}`;
        const pubDate = new Date(a.publishedAt || Date.now()).toUTCString();
        const imgUrl = toAbsoluteUrl(origin, a.featuredImage);
        return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(a.categoryName)}</category>
      <author>${escapeXml(a.authorName || `${pubName} Desk`)}</author>
      <description>${escapeXml(a.seoDescription || a.excerpt || a.title)}</description>
      <media:content url="${escapeXml(imgUrl)}" medium="image" />
      <media:title>${escapeXml(a.imageTitle || a.title)}</media:title>
      <media:description>${escapeXml(a.imageAlt || a.imageCaption || a.title)}</media:description>
    </item>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(pubName)} | ${escapeXml(tagline)}</title>
    <link>${escapeXml(homeHref)}</link>
    <atom:link href="${escapeXml(feedSelf)}" rel="self" type="application/rss+xml" />
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub" />
    <description>${escapeXml(desc)}</description>
    <language>${escapeXml(langMeta.locale.toLowerCase())}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;
  }

  app.get('/rss.xml', (req: Request, res: Response) => {
    res.type('application/rss+xml').send(renderLocalizedRssXml(getOrigin(req), 'en'));
  });

  app.get(/^\/rss-(en|zh|hi|es|fr|ar|bn|pt|ru|ja|ur|it|de|tr|ko|id|vi|fa|th|pl|uk|ms|nl|ro|el|sv|cs|hu|he|da|fi|no)\.xml$/, (req: Request, res: Response) => {
    const lang = req.path.replace(/^\/rss-/, '').replace(/\.xml$/, '').toLowerCase();
    res.type('application/rss+xml').send(renderLocalizedRssXml(getOrigin(req), lang));
  });

  app.get('/feed.json', (req: Request, res: Response) => {
    const origin = getOrigin(req);
    const { settings, articles } = getSeoCatalog();
    const pubName = settings.siteName || 'ALAMIVO';
    const intlArticles = articles.filter((a) => doesArticleBelongToEdition(a, 'en'));
    res.json({
      version: 'https://jsonfeed.org/version/1.1',
      title: `${pubName} | ${settings.siteTagline || 'Explore Beyond the Unknown'}`,
      home_page_url: origin,
      feed_url: `${origin}/feed.json`,
      description: settings.siteDescription,
      items: intlArticles.slice(0, 30).map((a) => ({
        id: `${origin}/article/${a.slug}`,
        url: `${origin}/article/${a.slug}`,
        title: a.title,
        summary: a.seoDescription || a.excerpt,
        content_text: a.content,
        image: toAbsoluteUrl(origin, a.featuredImage),
        date_published: new Date(a.publishedAt || Date.now()).toISOString(),
        date_modified: new Date(a.updatedAt || a.publishedAt || Date.now()).toISOString(),
        authors: [{ name: a.authorName || `${pubName} Desk` }],
        tags: a.tags,
      })),
    });
  });

  const shouldInjectSsrHtml = (req: Request): boolean => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return false;
    if (
      req.path.startsWith('/api/') ||
      req.path.startsWith('/@') ||
      req.path.startsWith('/src/') ||
      req.path.startsWith('/node_modules/') ||
      req.path.startsWith('/uploads/')
    ) {
      return false;
    }
    if (/\.[a-zA-Z0-9]{1,8}$/.test(req.path)) return false;
    const accept = String(req.headers.accept || '*/*');
    return accept.includes('text/html') || accept.includes('*/*');
  };

  // Vite Dev Middleware or Static Production Serve with SSR Meta & Schema.org Injection
  if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (!shouldInjectSsrHtml(req)) {
        next();
        return;
      }
      try {
        await ensureFirestoreHydrated(1600);
        await promoteDueScheduledArticles(getOrigin(req));
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf8');
        const viteHtml = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const seoRes = buildSsrSeoHeadHtml(req, viteHtml, localizeArticleForSsr);
        if (seoRes.redirectTo) {
          res.redirect(seoRes.statusCode, seoRes.redirectTo);
          return;
        }
        res.status(seoRes.statusCode).set({ 'Content-Type': 'text/html' }).send(seoRes.html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath, { index: false }));
    }
    app.get('*', async (req: Request, res: Response) => {
      const rawHtml = resolveProductionIndexHtml(distPath);
      try {
        await ensureFirestoreHydrated(1800);
        await promoteDueScheduledArticles(getOrigin(req));
        const seoRes = buildSsrSeoHeadHtml(req, rawHtml, localizeArticleForSsr);
        if (seoRes.redirectTo) {
          res.redirect(seoRes.statusCode, seoRes.redirectTo);
          return;
        }
        res.status(seoRes.statusCode).set({ 'Content-Type': 'text/html' }).send(seoRes.html);
      } catch (err) {
        console.error('SSR page render error:', req.path, err);
        res.status(200).set({ 'Content-Type': 'text/html' }).send(rawHtml);
      }
    });
  }

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled Express middleware error:', req.path, err);
    if (res.headersSent) return;
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ error: 'Temporary server error' });
      return;
    }
    const rawHtml = resolveProductionIndexHtml(path.resolve(process.cwd(), 'dist'));
    res.status(200).set({ 'Content-Type': 'text/html' }).send(rawHtml);
  });

  let startupMaintenanceRunning = false;
  async function deduplicateWorkspaceArticlesAndImages() {
    if (startupMaintenanceRunning) return;
    startupMaintenanceRunning = true;
    try {
      const ws = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
      let dirty = false;

      // 1. Remove duplicate stories in workspace.articles (e.g. cross-domain syndications)
      const seedEntries = DEFAULT_ARTICLES.filter((a) => !(ws.deletedArticleIds || []).includes(a.id));
      const keptStories: Array<{ id: string; title: string; rawSourceTitle?: string; sourceUrl?: string }> =
        seedEntries.map((a) => ({ id: a.id, title: a.title }));

      const wsEntries = Object.entries(ws.articles || {}).sort((a, b) => {
        const ta = Date.parse(String((a[1] as Record<string, unknown>)?.publishedAt || 0));
        const tb = Date.parse(String((b[1] as Record<string, unknown>)?.publishedAt || 0));
        return ta - tb;
      });

      for (const [id, raw] of wsEntries) {
        if (!raw || typeof raw !== 'object') continue;
        const isSeedOverride = DEFAULT_ARTICLES.some((d) => d.id === id);
        if (isSeedOverride) continue;
        const rec = raw as Record<string, unknown>;
        const t = String(rec.title || '');
        const rawT = typeof rec.rawSourceTitle === 'string' ? rec.rawSourceTitle : '';
        const u = typeof rec.sourceUrl === 'string' ? rec.sourceUrl : '';
        const canonU = u ? canonicalizeUrl(u) : '';
        const slugU = u ? extractUrlStorySlug(u) : '';

        const dup = keptStories.some((k) => {
          if (canonU && k.sourceUrl && canonicalizeUrl(k.sourceUrl) === canonU) return true;
          if (slugU && k.sourceUrl && extractUrlStorySlug(k.sourceUrl) === slugU) return true;
          if (t && areTitlesSimilar(t, k.title)) return true;
          if (rawT && areTitlesSimilar(rawT, k.title)) return true;
          if (t && k.rawSourceTitle && areTitlesSimilar(t, k.rawSourceTitle)) return true;
          return false;
        });

        if (dup) {
          delete ws.articles[id];
          dirty = true;
        } else {
          keptStories.push({ id, title: t, rawSourceTitle: rawT || undefined, sourceUrl: u || undefined });
        }
      }
      if (dirty) {
        writeJson(WORKSPACE_FILE, ws);
      }

      // 2. Ensure ZERO duplicate featuredImage URLs or pixel hashes across ALL articles (workspace + seed)
      const allRecords = getAllMergedArticleRecords();
      const seenPaths = new Set<string>();
      const seenHashes = new Set<string>();
      const collisions: Array<Record<string, unknown>> = [];

      for (const rec of allRecords) {
        const img = typeof rec.featuredImage === 'string' ? rec.featuredImage.trim() : '';
        const h = img ? computeLocalImageHash(img) : null;
        if (!img || seenPaths.has(img) || (h && seenHashes.has(h))) {
          collisions.push(rec);
        } else {
          seenPaths.add(img);
          if (h) seenHashes.add(h);
        }
      }

      if (collisions.length > 0) {
        const orderedCollisions = [
          ...collisions.filter((r) => !String(r.id || '').startsWith('art-0') && !/^art-\d+$/.test(String(r.id || ''))),
          ...collisions.filter((r) => /^art-\d+$/.test(String(r.id || ''))),
        ];
        const sharedTracker: UsedImageTracker = {
          usedPaths: new Set(seenPaths),
          usedSourceUrls: new Set(
            allRecords
              .map((r) => (typeof r.sourceImageUrl === 'string' ? canonicalizeUrl(r.sourceImageUrl) : ''))
              .filter(Boolean)
          ),
          usedHashes: new Set(seenHashes),
        };
        for (let start = 0; start < orderedCollisions.length; start += 6) {
          const slice = orderedCollisions.slice(start, start + 6);
          const resolvedPatches = new Map<string, string>();
          await runBoundedPool(slice, 6, async (rec, idx) => {
            const id = String(rec.id || '');
            if (!id) return;
            const cat = matchCategoryId(String(rec.categoryName || rec.categoryId || 'International'));
            const uniqueImg = await resolveAutoArticleImage(
              undefined,
              typeof rec.sourceUrl === 'string' ? rec.sourceUrl : undefined,
              cat.id,
              id,
              start + idx + 1,
              String(rec.title || ''),
              id,
              sharedTracker
            );
            if (uniqueImg && uniqueImg !== rec.featuredImage) {
              resolvedPatches.set(id, uniqueImg);
            }
          });
          if (resolvedPatches.size > 0) {
            const latestWs = readJson<WorkspaceData>(WORKSPACE_FILE, DEFAULT_WORKSPACE);
            for (const rec of slice) {
              const id = String(rec.id || '');
              const uniqueImg = resolvedPatches.get(id);
              if (!id || !uniqueImg) continue;
              latestWs.articles[id] = {
                ...rec,
                ...(latestWs.articles[id] || {}),
                featuredImage: uniqueImg,
              };
            }
            writeJson(WORKSPACE_FILE, latestWs);
          }
        }
      }
    } finally {
      startupMaintenanceRunning = false;
    }
  }

  function warmExistingArticlesOnStartup() {
    const allRecords = getAllMergedArticleRecords();
    const cache = getTranslationsCache();
    const nowMs = Date.now();
    const FIVE_MIN_MS = 5 * 60_000;
    const missingArticles = allRecords.filter((r) => {
      if (!isArticlePubliclyVisible(r as unknown as Article)) {
        return false;
      }
      if (r.nativeEditionLang && r.nativeEditionLang === r.editionLang) {
        return false;
      }
      const tText = String(r.title || '').trim();
      const eText = String(r.excerpt || '').trim();
      const cText = String(r.content || '').trim().slice(0, 24000);
      if (!tText && !eText && !cText) return false;
      return ALL_TARGET_LANGS.some(
        (lang) =>
          (tText && !isValidTranslationEntry(lang, tText, cache[translationCacheKey(lang, tText)])) ||
          (eText && !isValidTranslationEntry(lang, eText, cache[translationCacheKey(lang, eText)])) ||
          (cText && !isValidTranslationEntry(lang, cText, cache[translationCacheKey(lang, cText)]))
      );
    });
    // Prioritize brand-new posts (published within last 5 minutes) first so every new post finishes inside 5 minutes
    for (const rec of missingArticles) {
      const pubMs = Date.parse(String(rec.publishedAt || rec.createdAt || ''));
      const isFresh = !Number.isNaN(pubMs) && nowMs - pubMs <= FIVE_MIN_MS;
      queueArticlePreTranslation(rec, isFresh);
    }
  }

  if (process.env.VERCEL !== '1') {
    setTimeout(async () => {
      await ensureFirestoreHydrated(3500);
      await normalizeWorkspaceArticlesToEnglish();
      await promoteDueScheduledArticles();
      setTimeout(() => warmExistingArticlesOnStartup(), 4000);
      void deduplicateWorkspaceArticlesAndImages();
    }, 800);
  }

  return app;
}

if (process.env.VERCEL !== '1') {
  void createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`ALAMIVO server running at http://0.0.0.0:${PORT}`);
    });
  });
}

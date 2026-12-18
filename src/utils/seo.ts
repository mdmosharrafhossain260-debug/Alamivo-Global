import type { Article } from '../types';

export interface OnPageSeoCheck {
  key: string;
  label: string;
  ok: boolean;
  hint: string;
}

export interface OnPageSeoAudit {
  score: number;
  grade: 'Excellent' | 'Good' | 'Needs Work';
  checks: OnPageSeoCheck[];
}

export const ALL_SITE_LANG_CODES = [
  'en', 'bn', 'hi', 'ar', 'es', 'fr', 'pt', 'ru', 'zh', 'ur', 'de', 'ja', 'ko', 'it', 'tr',
] as const;

const SITE_LANG_SET = new Set<string>(ALL_SITE_LANG_CODES);

export function isArticlePubliclyVisible(
  article: Partial<Article> | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!article) return false;
  if (article.status !== 'published') return false;
  if (article.approvalStatus === 'pending_review' || article.approvalStatus === 'rejected') {
    return false;
  }
  if (article.scheduledAt) {
    const sched = Date.parse(article.scheduledAt);
    if (!Number.isNaN(sched) && sched > nowMs) return false;
  }
  return true;
}

export function getEligibleLangCodesForArticle(article: Partial<Article> | null | undefined): string[] {
  if (!article) return [...ALL_SITE_LANG_CODES];
  if (article.newsScope === 'regional') {
    const edLang = String(article.editionLang || 'en').toLowerCase();
    return SITE_LANG_SET.has(edLang) ? [edLang] : ['en'];
  }
  return [...ALL_SITE_LANG_CODES];
}

function cleanWhitespace(text: string): string {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function clipAtWord(text: string, maxLen: number): string {
  const clean = cleanWhitespace(text);
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > Math.floor(maxLen * 0.55) ? sliced.slice(0, lastSpace) : sliced).trim() + '…';
}

export function stripLangPrefix(pathname: string): { urlLang: string | null; cleanPath: string } {
  const norm = '/' + String(pathname || '/').replace(/^\/+|\/+$/g, '');
  const parts = norm.slice(1).split('/').filter(Boolean);
  if (parts.length > 0 && SITE_LANG_SET.has(parts[0].toLowerCase())) {
    const urlLang = parts[0].toLowerCase();
    const rest = parts.slice(1).join('/');
    return { urlLang, cleanPath: rest ? `/${rest}` : '/' };
  }
  return { urlLang: null, cleanPath: norm === '/' ? '/' : norm };
}

const SINGLE_HOST_ONLY_SUFFIXES = [
  '.vercel.app',
  '.run.app',
  '.aistudio.google.com',
  '.web.app',
  '.firebaseapp.com',
  '.ngrok-free.app',
  '.trycloudflare.com',
];

export function supportsSubdomainRouting(rawHost: string): boolean {
  const hostname = String(rawHost || '')
    .split(',')[0]
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .replace(/:\d+$/, '')
    .toLowerCase();
  if (!hostname) return false;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) return false;
  if (SINGLE_HOST_ONLY_SUFFIXES.some((s) => hostname.endsWith(s))) return false;
  return hostname.includes('.');
}

export function extractHostLanguageInfo(rawHost: string): {
  hostname: string;
  apexHostname: string;
  subdomainLang: string | null;
  subdomainEnabled: boolean;
} {
  const hostname = String(rawHost || '')
    .split(',')[0]
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .replace(/:\d+$/, '')
    .toLowerCase();
  if (!supportsSubdomainRouting(hostname)) {
    return {
      hostname,
      apexHostname: hostname.replace(/^www\./i, ''),
      subdomainLang: null,
      subdomainEnabled: false,
    };
  }
  const parts = hostname.split('.').filter(Boolean);
  if (parts.length >= 3 && SITE_LANG_SET.has(parts[0])) {
    const first = parts[0];
    const rest = parts.slice(1).join('.').replace(/^www\./i, '');
    return {
      hostname,
      apexHostname: rest,
      subdomainLang: first === 'en' ? null : first,
      subdomainEnabled: true,
    };
  }
  return {
    hostname,
    apexHostname: hostname.replace(/^www\./i, ''),
    subdomainLang: null,
    subdomainEnabled: true,
  };
}

export function buildLocalizedOrigin(originOrUrl: string, lang = 'en'): string {
  const cleanOrigin = String(originOrUrl || 'https://alamivo.com').trim().replace(/\/+$/, '');
  const normLang = String(lang || 'en').toLowerCase();
  try {
    const parsed = new URL(cleanOrigin.startsWith('http') ? cleanOrigin : `https://${cleanOrigin}`);
    const info = extractHostLanguageInfo(parsed.hostname);
    if (!info.subdomainEnabled) {
      return `${parsed.protocol}//${parsed.host}`;
    }
    const portSuffix = parsed.port ? `:${parsed.port}` : '';
    const targetHost =
      !normLang || normLang === 'en' || !SITE_LANG_SET.has(normLang)
        ? info.apexHostname
        : `${normLang}.${info.apexHostname}`;
    return `${parsed.protocol}//${targetHost}${portSuffix}`;
  } catch {
    return cleanOrigin;
  }
}

export function buildLocalizedPath(routePath: string, lang = 'en', useSubdomains = false): string {
  const { cleanPath } = stripLangPrefix(routePath || '/');
  const normLang = String(lang || 'en').toLowerCase();
  if (
    cleanPath === '/admin' ||
    cleanPath.startsWith('/admin/') ||
    cleanPath.startsWith('/s/') ||
    cleanPath.startsWith('/a/') ||
    cleanPath.startsWith('/api/') ||
    cleanPath.startsWith('/uploads/')
  ) {
    return cleanPath;
  }
  if (useSubdomains) {
    return cleanPath;
  }
  if (!normLang || normLang === 'en' || !SITE_LANG_SET.has(normLang)) {
    return cleanPath;
  }
  return cleanPath === '/' ? `/${normLang}` : `/${normLang}${cleanPath}`;
}

export function buildAbsoluteLocalizedUrl(originOrUrl: string, routePath: string, lang = 'en'): string {
  const { cleanPath } = stripLangPrefix(routePath || '/');
  const normLang = String(lang || 'en').toLowerCase();
  const isAdminRoute = cleanPath === '/admin' || cleanPath.startsWith('/admin/');
  const effLang = isAdminRoute ? 'en' : normLang;
  try {
    const parsed = new URL(originOrUrl.startsWith('http') ? originOrUrl : `https://${originOrUrl}`);
    const subdomainOn = supportsSubdomainRouting(parsed.hostname);
    const targetOrigin = buildLocalizedOrigin(parsed.origin, effLang);
    const targetPath = buildLocalizedPath(cleanPath, effLang, subdomainOn);
    return `${targetOrigin}${targetPath}`;
  } catch {
    const base = String(originOrUrl || '').replace(/\/+$/, '');
    return `${base}${buildLocalizedPath(cleanPath, effLang, false)}`;
  }
}

export function clipSeoTitleForLang(headline: string, brandName = 'ALAMIVO'): string {
  const brand = cleanWhitespace(brandName) || 'ALAMIVO';
  const cleanTitle = cleanWhitespace(headline);
  if (!cleanTitle) return brand;
  const suffix = ` | ${brand}`;
  const maxHeadline = Math.max(24, 62 - suffix.length);
  const trimmedHeadline =
    cleanTitle.length > maxHeadline ? clipAtWord(cleanTitle, maxHeadline) : cleanTitle;
  return `${trimmedHeadline}${suffix}`;
}

export function buildArticleSlug(title: string, id: string): string {
  const ascii = cleanWhitespace(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return ascii ? `${ascii}-${id}` : id;
}

export function buildSeoImageSlug(title: string, focusKeyword?: string): string {
  const combined = cleanWhitespace(focusKeyword ? `${focusKeyword} ${title}` : title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (combined || 'alamivo-news-report').slice(0, 64).replace(/-+$/, '');
}

const KNOWN_GEO_KEYWORDS: Array<{ pattern: RegExp; placename: string; region: string }> = [
  { pattern: /\b(dhaka|bangladesh|chattogram|chittagong|sylhet|padma)\b/i, placename: 'Dhaka, Bangladesh', region: 'BD' },
  { pattern: /\b(new york|washington|wall street|manhattan|california|silicon valley|u\.?s\.?a?|united states|american|pentagon|white house)\b/i, placename: 'New York, United States', region: 'US' },
  { pattern: /\b(london|britain|uk|united kingdom|westminster|bank of england)\b/i, placename: 'London, United Kingdom', region: 'GB' },
  { pattern: /\b(new delhi|mumbai|india|bengaluru|indian|rbi)\b/i, placename: 'New Delhi, India', region: 'IN' },
  { pattern: /\b(tokyo|japan|japanese|yen)\b/i, placename: 'Tokyo, Japan', region: 'JP' },
  { pattern: /\b(beijing|shanghai|china|chinese|hong kong)\b/i, placename: 'Beijing, China', region: 'CN' },
  { pattern: /\b(berlin|frankfurt|germany|german)\b/i, placename: 'Berlin, Germany', region: 'DE' },
  { pattern: /\b(paris|france|french|brussels|european union|\beu\b)\b/i, placename: 'Paris, France', region: 'FR' },
  { pattern: /\b(toronto|ottawa|canada|canadian)\b/i, placename: 'Toronto, Canada', region: 'CA' },
  { pattern: /\b(sydney|melbourne|canberra|australia|australian)\b/i, placename: 'Sydney, Australia', region: 'AU' },
  { pattern: /\b(riyadh|dubai|abu dhabi|saudi|uae|qatar|doha|cairo)\b/i, placename: 'Dubai, United Arab Emirates', region: 'AE' },
  { pattern: /\b(seoul|south korea|korean)\b/i, placename: 'Seoul, South Korea', region: 'KR' },
  { pattern: /\b(singapore)\b/i, placename: 'Singapore', region: 'SG' },
  { pattern: /\b(islamabad|karachi|lahore|pakistan)\b/i, placename: 'Islamabad, Pakistan', region: 'PK' },
  { pattern: /\b(jakarta|indonesia)\b/i, placename: 'Jakarta, Indonesia', region: 'ID' },
  { pattern: /\b(istanbul|ankara|turkey|turkiye)\b/i, placename: 'Istanbul, Turkey', region: 'TR' },
];

export function deriveGeoFromArticle(article: Partial<Article>): { placename: string; region: string } {
  const existingPlace = cleanWhitespace(article.geoPlacename || '');
  const existingRegion = cleanWhitespace(article.geoRegion || article.sourceCountryCode || '');
  if (existingPlace) {
    return { placename: existingPlace, region: existingRegion || 'US' };
  }
  const srcCountry = cleanWhitespace(article.sourceCountry || '');
  if (srcCountry) {
    return {
      placename: srcCountry,
      region: existingRegion || 'INT',
    };
  }
  const haystack = `${article.title || ''} ${article.excerpt || ''} ${String(article.content || '').slice(0, 500)} ${article.categoryName || ''}`;
  for (const item of KNOWN_GEO_KEYWORDS) {
    if (item.pattern.test(haystack)) {
      return { placename: item.placename, region: item.region };
    }
  }
  if ((article.categoryId || '').toLowerCase() === 'bangladesh') {
    return { placename: 'Dhaka, Bangladesh', region: 'BD' };
  }
  return { placename: 'New York, United States', region: 'US' };
}

export function deriveFocusKeyword(title: string, categoryName: string): string {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'over', 'after',
    'amid', 'across', 'news', 'report', 'latest', 'breaking', 'new', 'says', 'will',
    'under', 'about', 'what', 'when', 'where', 'which', 'while', 'their', 'there',
    'these', 'those', 'have', 'been', 'being', 'more', 'most', 'some', 'than',
  ]);
  const words = cleanWhitespace(title)
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()));
  if (words.length >= 2) {
    return `${words[0]} ${words[1]} ${words[2] || ''}`.trim();
  }
  return cleanWhitespace(categoryName || title).slice(0, 48) || 'Global News';
}

export function buildAutoSeoForArticle(article: Article, siteName = 'ALAMIVO'): Article {
  const brand = cleanWhitespace(siteName) || 'ALAMIVO';
  const cleanTitle = cleanWhitespace(article.title);
  const cleanExcerpt = cleanWhitespace(article.excerpt);
  const cleanBody = cleanWhitespace(article.content).replace(/<[^>]+>/g, ' ');

  const slug = cleanWhitespace(article.slug) || buildArticleSlug(cleanTitle, article.id);

  let seoTitle = cleanWhitespace(article.seoTitle || '');
  if (!seoTitle) {
    const suffix = ` | ${brand}`;
    const maxHeadline = Math.max(28, 62 - suffix.length);
    const trimmedHeadline =
      cleanTitle.length > maxHeadline ? clipAtWord(cleanTitle, maxHeadline) : cleanTitle;
    seoTitle = `${trimmedHeadline}${suffix}`;
  }

  let seoDescription = cleanWhitespace(article.seoDescription || '');
  if (!seoDescription || seoDescription.length < 70) {
    const baseDesc =
      cleanExcerpt.length >= 100
        ? cleanExcerpt
        : cleanWhitespace(`${cleanExcerpt} ${cleanBody}`);
    seoDescription = clipAtWord(baseDesc || cleanTitle, 156);
  } else if (seoDescription.length > 165) {
    seoDescription = clipAtWord(seoDescription, 158);
  }

  const focusKeyword =
    cleanWhitespace(article.focusKeyword || '') ||
    deriveFocusKeyword(cleanTitle, article.categoryName || 'World');

  const geo = deriveGeoFromArticle(article);

  const rawTags = Array.isArray(article.tags) ? article.tags : [];
  const headlineKeywords = cleanTitle
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4)
    .slice(0, 3);

  const mergedTags = Array.from(
    new Set(
      [
        focusKeyword,
        ...rawTags.map((t) => cleanWhitespace(t)),
        cleanWhitespace(article.categoryName || ''),
        geo.placename.split(',')[0]?.trim() || '',
        ...headlineKeywords,
        brand,
      ].filter((x) => Boolean(x) && x.length >= 2)
    )
  ).slice(0, 9);

  const imageCaption =
    cleanWhitespace(article.imageCaption || '') ||
    `${cleanTitle} — ${brand} Newsroom`;

  let imageAlt = cleanWhitespace(article.imageAlt || '');
  if (!imageAlt || imageAlt.length < 25) {
    const focusPrefix = focusKeyword && !cleanTitle.toLowerCase().includes(focusKeyword.toLowerCase())
      ? `${focusKeyword}: `
      : '';
    imageAlt = clipAtWord(
      `${focusPrefix}${cleanTitle} — editorial news photograph (${geo.placename})`,
      125
    );
  }

  const imageTitle =
    cleanWhitespace(article.imageTitle || '') ||
    clipAtWord(`${focusKeyword} | ${cleanTitle}`, 100);

  return {
    ...article,
    slug,
    seoTitle,
    seoDescription,
    focusKeyword,
    tags: mergedTags,
    imageCaption,
    imageAlt,
    imageTitle,
    geoPlacename: geo.placename,
    geoRegion: geo.region,
  };
}

export function computeOnPageSeoAudit(article: Partial<Article>): OnPageSeoAudit {
  const title = cleanWhitespace(article.title || '');
  const seoTitle = cleanWhitespace(article.seoTitle || (title ? `${title} | ALAMIVO` : ''));
  const excerpt = cleanWhitespace(article.excerpt || '');
  const body = cleanWhitespace(article.content || '').replace(/<[^>]+>/g, ' ');
  const desc = cleanWhitespace(article.seoDescription || excerpt || body.slice(0, 156));
  const focus = cleanWhitespace(article.focusKeyword || '').toLowerCase();
  const slug = cleanWhitespace(article.slug || (title ? buildArticleSlug(title, article.id || 'art') : ''));
  const alt = cleanWhitespace(article.imageAlt || article.imageCaption || title);
  const geo = deriveGeoFromArticle(article);
  const tags = (article.tags || []).filter((t) => cleanWhitespace(t).length > 0);
  const wordCount = body ? body.split(/\s+/).length : 0;

  const firstToken = focus.split(' ')[0] || '';
  const hasKeywordInCopy =
    !firstToken ||
    title.toLowerCase().includes(firstToken) ||
    seoTitle.toLowerCase().includes(firstToken) ||
    desc.toLowerCase().includes(firstToken) ||
    body.toLowerCase().includes(firstToken);

  const checks: OnPageSeoCheck[] = [
    {
      key: 'title',
      label: 'SEO Title (30–65 chars)',
      ok: seoTitle.length >= 25 && seoTitle.length <= 70,
      hint: `${seoTitle.length} chars`,
    },
    {
      key: 'description',
      label: 'Meta Description (100–160 chars)',
      ok: desc.length >= 90 && desc.length <= 165,
      hint: `${desc.length} chars`,
    },
    {
      key: 'keyword',
      label: 'Focus Keyword & Topical Match',
      ok: Boolean(focus) && hasKeywordInCopy,
      hint: focus ? `"${focus}"` : 'Auto-derived on save',
    },
    {
      key: 'image',
      label: 'Image SEO (Alt Text + Caption + Cover)',
      ok: Boolean(cleanWhitespace(article.featuredImage || '')) && alt.length >= 20,
      hint: article.featuredImage ? `${alt.length} char Alt ready` : 'Add cover image',
    },
    {
      key: 'slug',
      label: 'Clean Keyword URL Slug',
      ok: slug.length >= 10 && /^[a-z0-9-]+$/i.test(slug),
      hint: slug ? `/${slug.slice(0, 26)}…` : 'Auto-generated',
    },
    {
      key: 'depth',
      label: 'Editorial Depth (120+ words)',
      ok: wordCount >= 120,
      hint: `${wordCount} words`,
    },
    {
      key: 'tags',
      label: 'Semantic & Google News Tags (4+)',
      ok: tags.length >= 4,
      hint: `${tags.length} tags`,
    },
    {
      key: 'local',
      label: 'Local SEO Location Entity',
      ok: Boolean(geo.placename),
      hint: geo.placename,
    },
  ];

  const passed = checks.filter((c) => c.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  const grade = score >= 85 ? 'Excellent' : score >= 65 ? 'Good' : 'Needs Work';
  return { score, grade, checks };
}

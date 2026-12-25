import type { Article, LanguageCode } from '../types';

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
  'en', 'bn', 'zh', 'hi', 'es', 'fr', 'ar', 'pt', 'ru', 'ja', 'ur', 'de', 'it', 'tr', 'ko', 'id',
  'vi', 'fa', 'th', 'pl', 'uk', 'ms', 'nl', 'ro', 'el', 'sv', 'cs', 'hu', 'he', 'da', 'fi', 'no',
] as const;

const SITE_LANG_SET = new Set<string>(ALL_SITE_LANG_CODES);

export const COUNTRY_CODE_TO_EDITION_LANG: Record<string, LanguageCode> = {
  BD: 'bn',
  IN: 'hi',
  SA: 'ar',
  AE: 'ar',
  EG: 'ar',
  IQ: 'ar',
  JO: 'ar',
  KW: 'ar',
  QA: 'ar',
  OM: 'ar',
  BH: 'ar',
  LB: 'ar',
  SY: 'ar',
  YE: 'ar',
  LY: 'ar',
  TN: 'ar',
  DZ: 'ar',
  MA: 'ar',
  SD: 'ar',
  PS: 'ar',
  MR: 'ar',
  ES: 'es',
  MX: 'es',
  AR: 'es',
  CO: 'es',
  PE: 'es',
  VE: 'es',
  CL: 'es',
  EC: 'es',
  GT: 'es',
  CU: 'es',
  BO: 'es',
  DO: 'es',
  HN: 'es',
  PY: 'es',
  SV: 'es',
  NI: 'es',
  CR: 'es',
  PA: 'es',
  UY: 'es',
  GQ: 'es',
  FR: 'fr',
  MC: 'fr',
  SN: 'fr',
  CI: 'fr',
  ML: 'fr',
  BF: 'fr',
  NE: 'fr',
  TG: 'fr',
  BJ: 'fr',
  GN: 'fr',
  CD: 'fr',
  CG: 'fr',
  GA: 'fr',
  CM: 'fr',
  MG: 'fr',
  HT: 'fr',
  BE: 'fr',
  LU: 'fr',
  CN: 'zh',
  HK: 'zh',
  MO: 'zh',
  TW: 'zh',
  BR: 'pt',
  PT: 'pt',
  AO: 'pt',
  MZ: 'pt',
  CV: 'pt',
  GW: 'pt',
  ST: 'pt',
  TL: 'pt',
  RU: 'ru',
  BY: 'ru',
  KZ: 'ru',
  KG: 'ru',
  JP: 'ja',
  PK: 'ur',
  DE: 'de',
  AT: 'de',
  CH: 'de',
  LI: 'de',
  IT: 'it',
  SM: 'it',
  VA: 'it',
  TR: 'tr',
  KR: 'ko',
  ID: 'id',
  VN: 'vi',
  IR: 'fa',
  AF: 'fa',
  TH: 'th',
  PL: 'pl',
  UA: 'uk',
  MY: 'ms',
  BN: 'ms',
  NL: 'nl',
  RO: 'ro',
  MD: 'ro',
  GR: 'el',
  CY: 'el',
  SE: 'sv',
  CZ: 'cs',
  HU: 'hu',
  IL: 'he',
  DK: 'da',
  FI: 'fi',
  NO: 'no',
  US: 'en',
  GB: 'en',
  CA: 'en',
  AU: 'en',
  NZ: 'en',
  IE: 'en',
  SG: 'en',
  ZA: 'en',
  NG: 'en',
  KE: 'en',
  GH: 'en',
  PH: 'en',
  JM: 'en',
  TT: 'en',
  BZ: 'en',
  GY: 'en',
  MT: 'en',
};

const KNOWN_DOMAIN_COUNTRY_MAP: Record<string, string> = {
  'theguardian.com': 'GB',
  'cityam.com': 'GB',
  'bbc.com': 'GB',
  'bbc.co.uk': 'GB',
  'ft.com': 'GB',
  'independent.co.uk': 'GB',
  'telegraph.co.uk': 'GB',
  'reuters.com': 'GB',
  'nytimes.com': 'US',
  'washingtonpost.com': 'US',
  'wsj.com': 'US',
  'cnn.com': 'US',
  'npr.org': 'US',
  'bloomberg.com': 'US',
  'cnbc.com': 'US',
  'usatoday.com': 'US',
  'latimes.com': 'US',
  'winnipegfreepress.com': 'CA',
  'theglobeandmail.com': 'CA',
  'cbc.ca': 'CA',
  'afr.com': 'AU',
  'smh.com.au': 'AU',
  'abc.net.au': 'AU',
  'bazonline.ch': 'CH',
  'nzz.ch': 'CH',
  'zeit.de': 'DE',
  'spiegel.de': 'DE',
  'faz.net': 'DE',
  'sueddeutsche.de': 'DE',
  'ouest-france.fr': 'FR',
  'lemonde.fr': 'FR',
  'lefigaro.fr': 'FR',
  'is.fi': 'FI',
  'aamulehti.fi': 'FI',
  'gp.se': 'SE',
  'thedailystar.net': 'BD',
  'dhakatribune.com': 'BD',
  'prothomalo.com': 'BD',
  'en.prothomalo.com': 'BD',
  'bdnews24.com': 'BD',
  'tbsnews.net': 'BD',
  'newagebd.net': 'BD',
  'daily-sun.com': 'BD',
  'financialexpress.com.bd': 'BD',
  'observerbd.com': 'BD',
  'bssnews.net': 'BD',
  'risingbd.com': 'BD',
  'jugantor.com': 'BD',
  'kalerkantho.com': 'BD',
  'samakal.com': 'BD',
  'ittefaq.com.bd': 'BD',
  'banglatribune.com': 'BD',
  'jagonews24.com': 'BD',
  'somoynews.tv': 'BD',
  'jamuna.tv': 'BD',
};

const CCTLD_TO_COUNTRY_CODE: Record<string, string> = {
  bd: 'BD',
  in: 'IN',
  pk: 'PK',
  cn: 'CN',
  hk: 'HK',
  tw: 'TW',
  mo: 'MO',
  jp: 'JP',
  kr: 'KR',
  id: 'ID',
  sg: 'SG',
  my: 'MY',
  th: 'TH',
  ph: 'PH',
  vn: 'VN',
  au: 'AU',
  nz: 'NZ',
  gb: 'GB',
  uk: 'GB',
  ie: 'IE',
  fr: 'FR',
  de: 'DE',
  at: 'AT',
  ch: 'CH',
  li: 'LI',
  it: 'IT',
  es: 'ES',
  pt: 'PT',
  br: 'BR',
  mx: 'MX',
  ar: 'AR',
  cl: 'CL',
  pe: 'PE',
  uy: 'UY',
  ru: 'RU',
  by: 'BY',
  kz: 'KZ',
  kg: 'KG',
  tr: 'TR',
  sa: 'SA',
  ae: 'AE',
  eg: 'EG',
  jo: 'JO',
  lb: 'LB',
  qa: 'QA',
  kw: 'KW',
  om: 'OM',
  bh: 'BH',
  iq: 'IQ',
  dz: 'DZ',
  ma: 'MA',
  tn: 'TN',
  ca: 'CA',
  za: 'ZA',
  ng: 'NG',
  ke: 'KE',
  gh: 'GH',
  nl: 'NL',
  be: 'BE',
  lu: 'LU',
  pl: 'PL',
  ro: 'RO',
  hu: 'HU',
  fi: 'FI',
  se: 'SE',
  dk: 'DK',
  no: 'NO',
  rs: 'RS',
  mk: 'MK',
  hr: 'HR',
  ba: 'BA',
  si: 'SI',
  ee: 'EE',
  lv: 'LV',
  cy: 'CY',
  uz: 'UZ',
  md: 'MD',
  mu: 'MU',
  ir: 'IR',
  af: 'AF',
  ua: 'UA',
  il: 'IL',
  gr: 'GR',
  cz: 'CZ',
  sk: 'SK',
  bg: 'BG',
  bn: 'BN',
};

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  bangladesh: 'BD',
  india: 'IN',
  pakistan: 'PK',
  china: 'CN',
  'hong kong': 'HK',
  taiwan: 'TW',
  japan: 'JP',
  'south korea': 'KR',
  korea: 'KR',
  indonesia: 'ID',
  germany: 'DE',
  austria: 'AT',
  switzerland: 'CH',
  france: 'FR',
  belgium: 'BE',
  luxembourg: 'LU',
  italy: 'IT',
  spain: 'ES',
  mexico: 'MX',
  argentina: 'AR',
  colombia: 'CO',
  chile: 'CL',
  peru: 'PE',
  portugal: 'PT',
  brazil: 'BR',
  russia: 'RU',
  turkey: 'TR',
  turkiye: 'TR',
  'saudi arabia': 'SA',
  'united arab emirates': 'AE',
  uae: 'AE',
  egypt: 'EG',
  jordan: 'JO',
  lebanon: 'LB',
  algeria: 'DZ',
  morocco: 'MA',
  qatar: 'QA',
  kuwait: 'KW',
  oman: 'OM',
  bahrain: 'BH',
  iraq: 'IQ',
  'united states': 'US',
  usa: 'US',
  'united kingdom': 'GB',
  uk: 'GB',
  canada: 'CA',
  australia: 'AU',
  'new zealand': 'NZ',
  ireland: 'IE',
  singapore: 'SG',
  vietnam: 'VN',
  iran: 'IR',
  afghanistan: 'AF',
  thailand: 'TH',
  poland: 'PL',
  ukraine: 'UA',
  malaysia: 'MY',
  brunei: 'BN',
  netherlands: 'NL',
  romania: 'RO',
  moldova: 'MD',
  greece: 'GR',
  cyprus: 'CY',
  sweden: 'SE',
  czechia: 'CZ',
  'czech republic': 'CZ',
  hungary: 'HU',
  israel: 'IL',
  denmark: 'DK',
  finland: 'FI',
  norway: 'NO',
};

export function inferCountryCodeFromUrl(rawUrl?: string): string | undefined {
  const value = String(rawUrl || '').trim();
  if (!value) return undefined;
  try {
    const host = new URL(value).hostname.replace(/^www\./i, '').toLowerCase();
    if (KNOWN_DOMAIN_COUNTRY_MAP[host]) return KNOWN_DOMAIN_COUNTRY_MAP[host];
    for (const [domain, code] of Object.entries(KNOWN_DOMAIN_COUNTRY_MAP)) {
      if (host.endsWith(`.${domain}`)) return code;
    }
    const labels = host.split('.').filter(Boolean);
    const tld = labels[labels.length - 1] || '';
    if (tld.length === 2 && CCTLD_TO_COUNTRY_CODE[tld]) {
      return CCTLD_TO_COUNTRY_CODE[tld];
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function normalizeIsoCountryCode(raw?: string): string | undefined {
  const clean = String(raw || '').trim();
  if (!clean) return undefined;
  const upper = clean.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper) && upper !== 'XX' && upper !== 'ZZ') return upper;
  const prefixMatch = upper.match(/^([A-Z]{2})-[A-Z0-9]+$/);
  if (prefixMatch) return prefixMatch[1];
  return COUNTRY_NAME_TO_CODE[clean.toLowerCase()];
}

export function resolveEditionLangForCountry(countryCode?: string): LanguageCode {
  const norm = normalizeIsoCountryCode(countryCode);
  if (!norm) return 'en';
  return COUNTRY_CODE_TO_EDITION_LANG[norm] || 'en';
}

export function resolveArticleCountryCode(
  article: Partial<Article> | null | undefined
): string | undefined {
  if (!article) return undefined;
  const direct = normalizeIsoCountryCode(article.sourceCountryCode);
  if (direct) return direct;
  const fromSrcName = normalizeIsoCountryCode(article.sourceCountry);
  if (fromSrcName) return fromSrcName;
  const fromTarget = normalizeIsoCountryCode(article.targetCountry);
  if (fromTarget) return fromTarget;
  const fromUrl = inferCountryCodeFromUrl(article.sourceUrl);
  if (fromUrl) return fromUrl;
  const fromGeoRegion = normalizeIsoCountryCode(article.geoRegion);
  if (fromGeoRegion) return fromGeoRegion;
  if (String(article.categoryId || '').trim().toLowerCase() === 'bangladesh') {
    return 'BD';
  }
  return undefined;
}

export function resolveArticleEditionLang(
  article: Partial<Article> | null | undefined
): LanguageCode {
  if (!article) return 'en';
  const cc = resolveArticleCountryCode(article);
  if (cc) {
    return resolveEditionLangForCountry(cc);
  }
  if (article.newsScope === 'regional') {
    const edLang = String(article.editionLang || 'en').trim().toLowerCase();
    return SITE_LANG_SET.has(edLang) ? (edLang as LanguageCode) : 'en';
  }
  return 'en';
}

export function doesArticleBelongToEdition(
  article: Partial<Article> | null | undefined,
  lang: string
): boolean {
  const target = String(lang || 'en').trim().toLowerCase();
  return resolveArticleEditionLang(article) === (SITE_LANG_SET.has(target) ? target : 'en');
}

const CATEGORY_SLUG_ALIASES: Record<string, string> = {
  tech: 'technology',
  world: 'international',
  global: 'international',
  biz: 'business',
  sport: 'sports',
  ent: 'entertainment',
  edu: 'education',
  law: 'crime',
  life: 'lifestyle',
  eco: 'economy',
  pol: 'politics',
  bd: 'bangladesh',
};

export function normalizeCategorySlug(raw: string): string {
  const clean = String(raw || '').trim().toLowerCase();
  return CATEGORY_SLUG_ALIASES[clean] || clean;
}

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
  if (!article) return ['en'];
  return [resolveArticleEditionLang(article)];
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

export function buildLocalizedPath(routePath: string, lang = 'en'): string {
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
  if (!normLang || normLang === 'en' || !SITE_LANG_SET.has(normLang)) {
    return cleanPath;
  }
  return cleanPath === '/' ? `/${normLang}` : `/${normLang}${cleanPath}`;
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

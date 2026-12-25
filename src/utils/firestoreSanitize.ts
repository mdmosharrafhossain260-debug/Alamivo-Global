import type {
  AdSlot,
  AffiliateLink,
  Article,
  BreakingNewsItem,
  Category,
  HomepageSection,
  PortalSettings,
  SeoSubmission,
} from '../types';
import { getRealArticleImage } from '../data/seedData';

export function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'number' && Number.isNaN(v)) continue;
    out[k] = v;
  }
  return out as T;
}

function clipStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function sanitizeId(raw: string, fallbackPrefix = 'doc'): string {
  const clean = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 128);
  return clean || `${fallbackPrefix}-${Date.now()}`;
}

export function sanitizeArticleForFirestore(
  raw: Article & { rawSourceTitle?: string; sourceImageUrl?: string }
): Article {
  const id = sanitizeId(raw.id, 'art');
  const rawTitle = String(raw.title || 'ALAMIVO News Report').trim();
  const safeTitle = (rawTitle.length >= 3 ? rawTitle : `${rawTitle} News`).slice(0, 240);
  const rawSlug = String(raw.slug || id).trim();
  const safeSlug = (rawSlug.length >= 3 ? rawSlug : id).slice(0, 240);
  const safeContent = (String(raw.content || raw.excerpt || safeTitle).trim() || safeTitle).slice(0, 60000);
  const safeCatId = (String(raw.categoryId || 'international').trim() || 'international').slice(0, 64);
  const safeCatName = (String(raw.categoryName || 'International').trim() || 'International').slice(0, 64);
  const safeAuthor = (String(raw.authorName || 'ALAMIVO Desk').trim() || 'ALAMIVO Desk').slice(0, 120);
  const safeStatus: Article['status'] =
    raw.status === 'draft' || raw.status === 'scheduled' ? raw.status : 'published';
  const safePublishedAt = (String(raw.publishedAt || new Date().toISOString()).trim()).slice(0, 64);

  let featuredImg = typeof raw.featuredImage === 'string' ? raw.featuredImage.trim() : '';
  if (!featuredImg || featuredImg.length > 2000) {
    featuredImg = getRealArticleImage(id, safeCatId || safeCatName);
  }

  const safeTags = Array.isArray(raw.tags)
    ? raw.tags
        .map((t) => (typeof t === 'string' ? t.trim() : ''))
        .filter((t) => t.length > 0)
        .slice(0, 15)
    : [];

  const candidate: Record<string, unknown> = {
    id,
    title: safeTitle,
    slug: safeSlug,
    excerpt: clipStr(raw.excerpt, 600),
    content: safeContent,
    categoryId: safeCatId,
    categoryName: safeCatName,
    subCategoryId: clipStr(raw.subCategoryId, 64),
    authorId: clipStr(raw.authorId, 128),
    authorName: safeAuthor,
    authorDesignation: clipStr(raw.authorDesignation, 120),
    featuredImage: featuredImg.slice(0, 2000),
    imageCaption: clipStr(raw.imageCaption, 300),
    imageAlt: clipStr(raw.imageAlt, 300),
    imageTitle: clipStr(raw.imageTitle, 240),
    imagePhotographer: clipStr(raw.imagePhotographer, 120),
    videoUrl: clipStr(raw.videoUrl, 2000),
    status: safeStatus,
    approvalStatus:
      raw.approvalStatus === 'approved' ||
      raw.approvalStatus === 'pending_review' ||
      raw.approvalStatus === 'rejected'
        ? raw.approvalStatus
        : undefined,
    scheduledAt: clipStr(raw.scheduledAt, 64),
    newsScope: raw.newsScope === 'regional' || raw.newsScope === 'international' ? raw.newsScope : undefined,
    editionLang: clipStr(raw.editionLang, 16),
    nativeEditionLang: clipStr(raw.nativeEditionLang, 16),
    targetCountry: clipStr(raw.targetCountry, 100),
    canonicalOverride: clipStr(raw.canonicalOverride, 2000),
    isBreaking: Boolean(raw.isBreaking),
    isFeatured: Boolean(raw.isFeatured),
    isTrending: Boolean(raw.isTrending),
    viewCount: Math.max(0, Math.floor(Number(raw.viewCount || 0))),
    readingTimeMinutes: Math.max(1, Math.floor(Number(raw.readingTimeMinutes || 1))),
    tags: safeTags,
    publishedAt: safePublishedAt,
    updatedAt: clipStr(raw.updatedAt || new Date().toISOString(), 64),
    seoTitle: clipStr(raw.seoTitle, 260),
    seoDescription: clipStr(raw.seoDescription, 400),
    focusKeyword: clipStr(raw.focusKeyword, 120),
    geoPlacename: clipStr(raw.geoPlacename, 120),
    geoRegion: clipStr(raw.geoRegion, 64),
    sourceName: clipStr(raw.sourceName, 120),
    sourceUrl: clipStr(raw.sourceUrl, 2000),
    sourceCountry: clipStr(raw.sourceCountry, 100),
    sourceCountryCode: clipStr(raw.sourceCountryCode, 16),
    rawSourceTitle: clipStr(raw.rawSourceTitle, 240),
    sourceImageUrl: clipStr(raw.sourceImageUrl, 2000),
    affiliateId: clipStr(raw.affiliateId, 128),
  };

  return stripUndefined(candidate) as unknown as Article;
}

export function sanitizeBreakingForFirestore(item: BreakingNewsItem): BreakingNewsItem {
  const id = sanitizeId(item.id, 'brk');
  const title = (String(item.title || 'Breaking Alert').trim() || 'Breaking Alert').slice(0, 240);
  return stripUndefined({
    id,
    title: title.length >= 3 ? title : `${title} News`,
    articleId: clipStr(item.articleId, 128),
    articleSlug: clipStr(item.articleSlug, 240),
    priority: Number(item.priority || 1),
    isActive: Boolean(item.isActive),
    isPinned: typeof item.isPinned === 'boolean' ? item.isPinned : undefined,
    startTime: clipStr(item.startTime, 64),
    createdAt: (String(item.createdAt || new Date().toISOString())).slice(0, 64),
    expiresAt: clipStr(item.expiresAt, 64),
  } as Record<string, unknown>) as unknown as BreakingNewsItem;
}

export function sanitizeCategoryForFirestore(cat: Category): Category {
  return stripUndefined({
    id: sanitizeId(cat.id, 'cat').slice(0, 64),
    name: (String(cat.name || 'News').trim() || 'News').slice(0, 80),
    slug: (String(cat.slug || cat.id || 'news').trim() || 'news').slice(0, 80),
    order: Number(cat.order || 1),
    color: clipStr(cat.color, 32) || '#881337',
    isActive: Boolean(cat.isActive),
    description: clipStr(cat.description, 400) || '',
    subCategories: Array.isArray(cat.subCategories) ? cat.subCategories.slice(0, 20) : [],
  } as Record<string, unknown>) as unknown as Category;
}

export function sanitizeAdSlotForFirestore(slot: AdSlot): AdSlot {
  return stripUndefined({
    id: sanitizeId(slot.id, 'ad').slice(0, 64),
    name: (String(slot.name || 'Ad Slot').trim() || 'Ad Slot').slice(0, 160),
    position: (String(slot.position || 'sidebar').trim() || 'sidebar').slice(0, 80),
    isEnabled: Boolean(slot.isEnabled),
    adType: slot.adType === 'video' || slot.adType === 'notification' ? slot.adType : 'banner',
    priority: Number(slot.priority || 1),
    adText: clipStr(slot.adText, 400),
    imageUrl: clipStr(slot.imageUrl, 1000),
    videoUrl: clipStr(slot.videoUrl, 1000),
    targetUrl: clipStr(slot.targetUrl, 1000),
    targetLanguages: Array.isArray(slot.targetLanguages)
      ? Array.from(
          new Set(
            slot.targetLanguages
              .map((l) => String(l || '').trim().toLowerCase())
              .filter((l) => VALID_TARGET_LANGS.has(l) || l === 'en')
          )
        ).slice(0, 32)
      : undefined,
    targetCountries: Array.isArray(slot.targetCountries)
      ? Array.from(
          new Set(
            slot.targetCountries
              .map((c) => String(c || '').trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))
              .filter((c) => c.length === 2)
          )
        ).slice(0, 60)
      : undefined,
  } as Record<string, unknown>) as unknown as AdSlot;
}

export function sanitizeSectionForFirestore(sec: HomepageSection): HomepageSection {
  return stripUndefined({
    id: sanitizeId(sec.id, 'sec').slice(0, 64),
    title: (String(sec.title || 'Section').trim() || 'Section').slice(0, 120),
    type: (String(sec.type || 'category_grid').trim() || 'category_grid').slice(0, 64),
    categoryId: clipStr(sec.categoryId, 64),
    postCount: Math.max(1, Number(sec.postCount || 4)),
    order: Number(sec.order || 1),
    isEnabled: Boolean(sec.isEnabled),
    adEnabled: typeof sec.adEnabled === 'boolean' ? sec.adEnabled : undefined,
    adSlotId: clipStr(sec.adSlotId, 64),
    adTitle: clipStr(sec.adTitle, 160),
  } as Record<string, unknown>) as unknown as HomepageSection;
}

export function sanitizeAffiliateForFirestore(aff: AffiliateLink): AffiliateLink {
  const title = (String(aff.title || 'Partner Offer').trim() || 'Partner Offer').slice(0, 200);
  return stripUndefined({
    id: sanitizeId(aff.id, 'aff'),
    title: title.length >= 2 ? title : `${title} Offer`,
    platform: clipStr(aff.platform, 80),
    productUrl: (String(aff.productUrl || 'https://alamivo.com').trim() || 'https://alamivo.com').slice(0, 1000),
    imageUrl: clipStr(aff.imageUrl, 1000),
    badgeText: clipStr(aff.badgeText, 64),
    priceText: clipStr(aff.priceText, 64),
    ctaText: clipStr(aff.ctaText, 64),
    customShareTitle: clipStr(aff.customShareTitle, 200),
    customShareBody: clipStr(aff.customShareBody, 600),
    targetCategories: Array.isArray(aff.targetCategories)
      ? aff.targetCategories.filter((x) => typeof x === 'string' && x.trim().length > 0).slice(0, 20)
      : [],
    isActive: Boolean(aff.isActive),
    clicks: Math.max(0, Number(aff.clicks || 0)),
  } as Record<string, unknown>) as unknown as AffiliateLink;
}

export function sanitizeSettingsForFirestore(settings: PortalSettings): PortalSettings {
  const allowedKeys: Array<keyof PortalSettings> = [
    'siteName', 'siteTagline', 'siteDescription', 'primaryColor', 'allAdsEnabled', 'showAffiliates',
    'epaperPrice', 'epaperEdition', 'epaperVolume', 'epaperIssue', 'headerNoticeText',
    'contactEmail', 'contactPhone', 'officeAddress', 'editorName', 'publisherName',
    'autoSeoSubmit', 'googleNewsEnabled', 'gscVerificationTag', 'bingVerificationTag', 'yandexVerificationTag',
    'adsensePublisherId', 'adsenseAutoAds', 'sitemapUrl', 'robotsTxtExtra',
    'aiAutoPublishEnabled', 'aiApprovalRequired',
    'facebookUrl', 'xUrl', 'instagramUrl', 'youtubeUrl', 'tiktokUrl', 'linkedinUrl',
    'redditUrl', 'threadsUrl', 'blueskyUrl', 'snapchatUrl', 'pinterestUrl',
    'whatsappChannelUrl', 'telegramUrl',
  ];
  const out: Record<string, unknown> = {};
  for (const k of allowedKeys) {
    const val = settings[k];
    if (val === undefined || val === null) continue;
    out[k] = val;
  }
  out.siteName = (String(out.siteName || 'ALAMIVO').trim() || 'ALAMIVO').slice(0, 80);
  if (typeof out.bingVerificationTag === 'string') out.bingVerificationTag = out.bingVerificationTag.slice(0, 200);
  if (typeof out.yandexVerificationTag === 'string') out.yandexVerificationTag = out.yandexVerificationTag.slice(0, 200);
  if (typeof out.adsensePublisherId === 'string') out.adsensePublisherId = out.adsensePublisherId.slice(0, 120);
  if (typeof out.robotsTxtExtra === 'string') out.robotsTxtExtra = out.robotsTxtExtra.slice(0, 4000);
  return out as unknown as PortalSettings;
}

export function sanitizeSeoSubmissionForFirestore(sub: SeoSubmission): SeoSubmission {
  return stripUndefined({
    id: sanitizeId(sub.id, 'seo'),
    channel: (String(sub.channel || 'Search Console').trim() || 'Search Console').slice(0, 80),
    url: (String(sub.url || '/').trim() || '/').slice(0, 1000),
    articleTitle: clipStr(sub.articleTitle, 240),
    mode: sub.mode === 'manual' ? 'manual' : 'auto',
    status: clipStr(sub.status, 64),
    submittedAt: (String(sub.submittedAt || new Date().toISOString())).slice(0, 64),
  } as Record<string, unknown>) as unknown as SeoSubmission;
}

const VALID_TARGET_LANGS = new Set([
  'bn', 'hi', 'es', 'fr', 'ar', 'zh', 'pt', 'ru', 'ja', 'ur', 'it', 'de', 'tr', 'ko', 'id',
  'vi', 'fa', 'th', 'pl', 'uk', 'ms', 'nl', 'ro', 'el', 'sv', 'cs', 'hu', 'he', 'da', 'fi', 'no',
]);

export function sanitizeTranslationBundleForFirestore(
  rawArticleId: string,
  rawLangs: Record<string, Record<string, unknown>>
): { articleId: string; updatedAt: string; langs: Record<string, Record<string, unknown>> } {
  const articleId = sanitizeId(rawArticleId, 'art');
  const langs: Record<string, Record<string, unknown>> = {};
  for (const [langCode, entry] of Object.entries(rawLangs || {})) {
    if (!VALID_TARGET_LANGS.has(langCode) || !entry || typeof entry !== 'object') continue;
    const cleanEntry: Record<string, unknown> = {};
    const strFields: Array<[string, number]> = [
      ['title', 400],
      ['excerpt', 1200],
      ['content', 30000],
      ['imageCaption', 500],
      ['authorDesignation', 200],
      ['authorName', 160],
      ['seoTitle', 320],
      ['seoDescription', 600],
      ['imageAlt', 400],
      ['focusKeyword', 160],
    ];
    for (const [k, maxLen] of strFields) {
      const v = clipStr(entry[k], maxLen);
      if (v) cleanEntry[k] = v;
    }
    if (entry.tagsMap && typeof entry.tagsMap === 'object') {
      const cleanTags: Record<string, string> = {};
      for (const [tk, tv] of Object.entries(entry.tagsMap as Record<string, unknown>).slice(0, 15)) {
        const cleanVal = clipStr(tv, 120);
        if (tk && cleanVal) cleanTags[tk.slice(0, 120)] = cleanVal;
      }
      if (Object.keys(cleanTags).length > 0) cleanEntry.tagsMap = cleanTags;
    }
    if (Object.keys(cleanEntry).length > 0) {
      langs[langCode] = cleanEntry;
    }
  }
  return {
    articleId,
    updatedAt: new Date().toISOString().slice(0, 64),
    langs,
  };
}

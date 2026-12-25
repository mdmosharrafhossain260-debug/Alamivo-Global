export type RouteName =
  | 'home'
  | 'latest'
  | 'breaking'
  | 'category'
  | 'article'
  | 'search'
  | 'epaper'
  | 'photo-gallery'
  | 'video'
  | 'admin'
  | 'about'
  | 'contact'
  | 'editorial-policy'
  | 'corrections-policy'
  | 'privacy-policy'
  | 'terms'
  | 'ad-policy'
  | 'not-found';

export type StaffRoleKey =
  | 'news_editor'
  | 'breaking_editor'
  | 'ad_affiliate_manager'
  | 'seo_manager'
  | 'moderator'
  | 'layout_editor'
  | 'photocard_designer'
  | 'managing_editor';

export type AdminTabId =
  | 'overview'
  | 'articles'
  | 'editor'
  | 'breaking'
  | 'reporters'
  | 'affiliates'
  | 'categories'
  | 'sections'
  | 'ads'
  | 'comments'
  | 'epaper'
  | 'media'
  | 'photocard'
  | 'seo'
  | 'marketing'
  | 'audit'
  | 'settings';

export interface SubCategory {
  id: string;
  name: string;
  slug: string;
  showInMenu: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  order: number;
  color: string;
  isActive: boolean;
  postCount?: number;
  description?: string;
  subCategories?: SubCategory[];
}

export interface AffiliateLink {
  id: string;
  title: string;
  platform: string;
  productUrl: string;
  imageUrl: string;
  badgeText?: string;
  priceText?: string;
  ctaText?: string;
  customShareTitle?: string;
  customShareBody?: string;
  targetCategories: string[];
  isActive: boolean;
  clicks: number;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  categoryId: string;
  categoryName: string;
  subCategoryId?: string;
  authorId?: string;
  authorName: string;
  authorDesignation?: string;
  featuredImage: string;
  imageCaption?: string;
  imageAlt?: string;
  imageTitle?: string;
  imagePhotographer?: string;
  videoUrl?: string;
  status: 'published' | 'draft' | 'scheduled';
  approvalStatus?: 'approved' | 'pending_review' | 'rejected';
  scheduledAt?: string;
  newsScope?: 'international' | 'regional';
  editionLang?: LanguageCode;
  nativeEditionLang?: LanguageCode;
  targetCountry?: string;
  canonicalOverride?: string;
  isBreaking: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  viewCount: number;
  readingTimeMinutes: number;
  tags: string[];
  publishedAt: string;
  updatedAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  focusKeyword?: string;
  geoPlacename?: string;
  geoRegion?: string;
  sourceName?: string;
  sourceUrl?: string;
  sourceImageUrl?: string;
  sourceCountry?: string;
  sourceCountryCode?: string;
  affiliateId?: string;
  affiliateProduct?: AffiliateLink;
}

export interface TranslationFailureLog {
  id: string;
  articleId: string;
  articleTitle: string;
  targetLang?: LanguageCode | string;
  lang?: LanguageCode | string;
  reason: string;
  createdAt?: string;
  lastAttemptAt?: string;
  resolved?: boolean;
}

export interface PublishingLogEntry {
  id: string;
  articleId: string;
  title: string;
  sourceName?: string;
  mode?: 'manual' | 'auto_queue' | 'auto_published' | 'scheduled' | 'approved' | string;
  action?: string;
  status: string;
  newsScope?: 'international' | 'regional' | string;
  editionLang?: LanguageCode | string;
  details?: string;
  timestamp?: string;
  createdAt?: string;
}

export interface AiUsageSummary {
  totalCalls?: number;
  totalRequests?: number;
  estimatedPromptTokens?: number;
  totalInputTokens?: number;
  estimatedOutputTokens?: number;
  totalOutputTokens?: number;
  estimatedCostUsd: number;
  lastCallAt?: string | null;
  updatedAt?: string;
  byOperation?: Record<string, unknown>;
}

export interface BreakingNewsItem {
  id: string;
  title: string;
  articleId?: string;
  articleSlug?: string;
  priority: number;
  isActive: boolean;
  isPinned?: boolean;
  startTime?: string;
  createdAt: string;
  expiresAt?: string;
}

export interface AdSlot {
  id: string;
  name: string;
  position: string;
  isEnabled: boolean;
  adType: 'banner' | 'video' | 'notification';
  priority: number;
  adText?: string;
  imageUrl?: string;
  videoUrl?: string;
  targetUrl?: string;
  targetLanguages?: LanguageCode[];
  targetCountries?: string[];
}

export type SectionLayoutType =
  | 'hero'
  | 'category_grid'
  | 'category_split'
  | 'two_column_cards'
  | 'trending'
  | 'opinion'
  | 'photo_gallery'
  | 'video';

export interface HomepageSection {
  id: string;
  title: string;
  type: SectionLayoutType;
  categoryId?: string;
  postCount: number;
  order: number;
  isEnabled: boolean;
  adEnabled?: boolean;
  adSlotId?: string;
  adTitle?: string;
}

export interface Reporter {
  id: string;
  name: string;
  designation: string;
  beat?: string;
  email?: string;
  photoUrl?: string;
  bio?: string;
  username?: string;
  role?: StaffRoleKey;
  hasPassword?: boolean;
  isActive: boolean;
  updatedAt?: string;
}

export interface StaffSessionUser {
  id: string;
  name: string;
  username: string;
  role: StaffRoleKey;
  designation: string;
  photoUrl?: string;
}

export interface CommentItem {
  id: string;
  articleId: string;
  articleTitle?: string;
  authorUid: string;
  authorName: string;
  content: string;
  status: 'approved' | 'pending' | 'rejected';
  createdAt: string;
}

export interface SeoSubmission {
  id: string;
  channel: string;
  url: string;
  articleTitle?: string;
  mode: 'auto' | 'manual';
  status: string;
  submittedAt: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  target: string;
  details?: string;
  actor: string;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  alt?: string;
  type?: 'image' | 'video';
  uploadedAt?: string;
}

export interface TrafficCampaign {
  id: string;
  name: string;
  channel: string;
  targetUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  dailyBudget: number;
  status: 'active' | 'paused';
  createdAt: string;
}

export interface PortalSettings {
  siteName: string;
  siteTagline: string;
  siteDescription: string;
  primaryColor: string;
  allAdsEnabled: boolean;
  showAffiliates?: boolean;
  epaperPrice: string;
  epaperEdition: string;
  epaperVolume: string;
  epaperIssue: string;
  headerNoticeText: string;
  contactEmail: string;
  contactPhone: string;
  officeAddress: string;
  editorName: string;
  publisherName: string;
  autoSeoSubmit: boolean;
  googleNewsEnabled: boolean;
  gscVerificationTag: string;
  bingVerificationTag?: string;
  yandexVerificationTag?: string;
  adsensePublisherId?: string;
  adsenseAutoAds?: boolean;
  sitemapUrl: string;
  robotsTxtExtra?: string;
  aiAutoPublishEnabled?: boolean;
  aiApprovalRequired?: boolean;
  facebookUrl: string;
  xUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  linkedinUrl: string;
  redditUrl: string;
  threadsUrl: string;
  blueskyUrl: string;
  snapchatUrl: string;
  pinterestUrl: string;
  whatsappChannelUrl: string;
  telegramUrl: string;
}

export interface AnalyticsTimeframeMetrics {
  views: number;
  visitors: number;
  adImpressions: number;
  adClicks: number;
  countries: Array<{ code: string; name: string; visitors: number; share: number }>;
}

export interface AnalyticsSummary {
  totalViews: number;
  totalVisitors?: number;
  adImpressions: number;
  adClicks: number;
  devices: { mobile: number; desktop: number; tablet: number };
  deviceCounts?: { mobile: number; desktop: number; tablet: number };
  countries: Array<{ code: string; name: string; visitors: number; share: number }>;
  referrers: Array<{ source: string; detail: string; share: number; visits: number }>;
  timeframeStats?: {
    today: AnalyticsTimeframeMetrics;
    week: AnalyticsTimeframeMetrics;
    month: AnalyticsTimeframeMetrics;
    year: AnalyticsTimeframeMetrics;
    total: AnalyticsTimeframeMetrics;
  };
}

export type LanguageCode =
  | 'en'
  | 'zh'
  | 'hi'
  | 'es'
  | 'fr'
  | 'ar'
  | 'bn'
  | 'pt'
  | 'ru'
  | 'ja'
  | 'ur'
  | 'it'
  | 'de'
  | 'tr'
  | 'ko'
  | 'id'
  | 'vi'
  | 'fa'
  | 'th'
  | 'pl'
  | 'uk'
  | 'ms'
  | 'nl'
  | 'ro'
  | 'el'
  | 'sv'
  | 'cs'
  | 'hu'
  | 'he'
  | 'da'
  | 'fi'
  | 'no';

export interface LanguageMeta {
  code: LanguageCode;
  shortCode: string;
  englishName: string;
  nativeName: string;
  locale: string;
  dir: 'ltr' | 'rtl';
  brandName: string;
  tagline: string;
  publisherName: string;
  siteDescription: string;
  headerNoticeText: string;
}


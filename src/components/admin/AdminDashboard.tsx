import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileEdit,
  FileText,
  FolderTree,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useNews } from '../../context/NewsContext';
import { BrandMark } from '../BrandMark';
import { STAFF_ROLES } from '../../data/seedData';
import { HIGH_CPM_COUNTRY_GROUPS, TOP_20_HIGH_CPM_PORTALS, type HighCpmPortal } from '../../data/highCpmPortals';
import { TOP_LANGUAGES } from '../../data/translations';
import type { AdminTabId, Article, LanguageCode, RouteName } from '../../types';
import { getAuthHeaders } from '../../utils/authHeaders';
import {
  ALL_SITE_LANG_CODES,
  buildAbsoluteLocalizedUrl,
  buildArticleSlug,
  buildAutoSeoForArticle,
  computeOnPageSeoAudit,
  getEligibleLangCodesForArticle,
} from '../../utils/seo';
import { sanitizeArticleForFirestore } from '../../utils/firestoreSanitize';
import {
  AdminAuditPanel,
  AdminMarketingPanel,
  AdminOverviewPanel,
  AdminSeoPanel,
  AdminSettingsPanel,
} from './AdminGrowthPanels';
import {
  AdminAdsPanel,
  AdminAffiliatesPanel,
  AdminBreakingPanel,
  AdminCategoriesPanel,
  AdminCommentsPanel,
  AdminEPaperPanel,
  AdminMediaPanel,
  AdminPhotocardStudioPanel,
  AdminReportersPanel,
  AdminSectionsPanel,
} from './AdminOperationsPanels';
import { ResilientImage } from '../ResilientImage';

interface WireItem {
  id: string;
  title: string;
  sourceName: string;
  sourceDomain?: string;
  countryCode?: string;
  link: string;
  category: string;
  summary: string;
  imageUrl?: string;
  publishedAt: string;
  minutesAgo?: number;
  alreadyPublished?: boolean;
}

interface AutoNewsStatus {
  autoSearchEnabled: boolean;
  intervalMinutes: number;
  lastAutoScanAt: string | null;
  nextAutoScanAt: string | null;
  lastScanFoundCount: number;
  isAutoScanning: boolean;
  processing: boolean;
  currentTitle: string | null;
  queueRemaining: number;
  batchTotal: number;
  batchCompleted: number;
  batchFailed: number;
  totalAutoPublished: number;
  serverlessMode?: boolean;
  recentPublished: Array<{
    id: string;
    title: string;
    sourceName: string;
    publishedAt: string;
    image: string;
  }>;
}

interface StoredAutoMeta {
  autoSearchEnabled?: boolean;
  nextAutoScanAt?: string | null;
  lastAutoScanAt?: string | null;
  lastScanFoundCount?: number;
  totalAutoPublished?: number;
}

function loadStoredAutoMeta(): StoredAutoMeta {
  try {
    const raw = window.localStorage.getItem('alamivo_auto_search_meta');
    const parsed = raw ? (JSON.parse(raw) as StoredAutoMeta) : {};
    const legacyOn = window.localStorage.getItem('alamivo_auto_search_30m') === '1';
    return {
      ...parsed,
      autoSearchEnabled: typeof parsed.autoSearchEnabled === 'boolean' ? parsed.autoSearchEnabled : legacyOn,
    };
  } catch {
    return {};
  }
}

function saveStoredAutoMeta(meta: StoredAutoMeta) {
  try {
    const prev = loadStoredAutoMeta();
    const merged = { ...prev, ...meta };
    window.localStorage.setItem('alamivo_auto_search_meta', JSON.stringify(merged));
    if (typeof merged.autoSearchEnabled === 'boolean') {
      window.localStorage.setItem('alamivo_auto_search_30m', merged.autoSearchEnabled ? '1' : '0');
    }
  } catch {
    // ignore storage errors
  }
}

function formatCountdown(targetIso: string | null, nowMs: number): string | null {
  if (!targetIso) return null;
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) return null;
  const remSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const mins = Math.floor(remSec / 60);
  const secs = remSec % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

const ALL_TABS: Array<{ id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: BarChart3 },
  { id: 'articles', label: 'All Articles', icon: FileText },
  { id: 'editor', label: 'Write Article', icon: FileEdit },
  { id: 'breaking', label: 'News Alerts', icon: Radio },
  { id: 'reporters', label: 'Reporters & Staff', icon: Users },
  { id: 'affiliates', label: 'Affiliate Links', icon: Link2 },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'sections', label: 'Homepage Layout', icon: LayoutGrid },
  { id: 'ads', label: 'Ad Manager', icon: Megaphone },
  { id: 'comments', label: 'Comments', icon: MessageSquare },
  { id: 'epaper', label: 'E-Paper Edition', icon: BookOpen },
  { id: 'media', label: 'Media Library', icon: ImageIcon },
  { id: 'photocard', label: 'Photocard Studio', icon: Camera },
  { id: 'seo', label: 'GSC & SEO', icon: Globe },
  { id: 'marketing', label: 'Marketing & Traffic', icon: Sparkles },
  { id: 'audit', label: 'Audit Log', icon: Activity },
  { id: 'settings', label: 'Site Settings', icon: Settings },
];

export function AdminDashboard({
  onNavigate,
  onOpenNewsCardGenerator,
}: {
  onNavigate: (r: RouteName, p?: string) => void;
  onOpenNewsCardGenerator: (art: Article) => void;
}) {
  const {
    isAdmin,
    authReady,
    user,
    staffUser,
    staffToken,
    signOutUser,
    staffLogout,
    hasStaffTabAccess,
    darkMode,
    toggleDarkMode,
    allArticles,
    categories,
    reporters,
    affiliateLinks,
    analytics,
    settings,
    saveArticle,
    persistArticleTranslationBundle,
    saveSettings,
    deleteArticle,
    refreshWorkspace,
    showToast,
  } = useNews();

  const totalVisitors = analytics.totalVisitors ?? 0;

  const hasAccess = isAdmin || Boolean(staffUser && staffToken);

  const allowedTabs = useMemo(
    () => ALL_TABS.filter((t) => hasStaffTabAccess(t.id)),
    [hasStaffTabAccess]
  );

  const [activeTab, setActiveTab] = useState<AdminTabId>(() => allowedTabs[0]?.id || 'overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Articles Filter State
  const [artSearch, setArtSearch] = useState('');
  const [artStatusFilter, setArtStatusFilter] = useState<
    'all' | 'published' | 'draft' | 'pending_review' | 'scheduled' | 'breaking' | 'featured'
  >('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // Editor State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'bangladesh');
  const [authorName, setAuthorName] = useState(reporters[0]?.name || 'ALAMIVO Desk');
  const [authorDesignation, setAuthorDesignation] = useState(
    reporters[0]?.designation || 'Senior Correspondent'
  );
  const [featuredImage, setFeaturedImage] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [imagePhotographer, setImagePhotographer] = useState('ALAMIVO Photo Archive');
  const [videoUrl, setVideoUrl] = useState('');
  const [tagsText, setTagsText] = useState('ALAMIVO, World, Latest');
  const [status, setStatus] = useState<'published' | 'draft' | 'scheduled'>('published');
  const [scheduledAtLocal, setScheduledAtLocal] = useState('');
  const [newsScope, setNewsScope] = useState<'international' | 'regional'>('international');
  const [editionLang, setEditionLang] = useState<LanguageCode>('en');
  const [targetCountry, setTargetCountry] = useState('');
  const [canonicalOverride, setCanonicalOverride] = useState('');
  const [isBreaking, setIsBreaking] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(true);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [focusKeyword, setFocusKeyword] = useState('');
  const [geoPlacename, setGeoPlacename] = useState('');
  const [geoRegion, setGeoRegion] = useState('');
  const [optimizingSeo, setOptimizingSeo] = useState(false);
  const [affiliateId, setAffiliateId] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceImageUrl, setSourceImageUrl] = useState('');
  const [sourceCountry, setSourceCountry] = useState('');
  const [sourceCountryCode, setSourceCountryCode] = useState('');
  const [rewrittenTranslations, setRewrittenTranslations] = useState<
    Record<string, Record<string, unknown>> | undefined
  >(undefined);
  const [savingArticle, setSavingArticle] = useState(false);

  // Portal Scanner, 30m Wire Discovery & Background Auto-Publish State
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(
    HIGH_CPM_COUNTRY_GROUPS[0]?.countryCode || 'US'
  );
  const [countryFilter, setCountryFilter] = useState<'all' | 'languages15' | 'top20'>('all');
  const [countrySearch, setCountrySearch] = useState('');
  const [portalSearch, setPortalSearch] = useState('');
  const [portalUrlInput, setPortalUrlInput] = useState('');
  const [wireItems, setWireItems] = useState<WireItem[]>([]);
  const [scanSummaryLabel, setScanSummaryLabel] = useState<string | null>(null);
  const [scanningPortal, setScanningPortal] = useState(false);
  const [scanningAllPortals, setScanningAllPortals] = useState(false);
  const [queuingBatch, setQueuingBatch] = useState(false);
  const [togglingAutoSearch, setTogglingAutoSearch] = useState(false);
  const [autoStatus, setAutoStatus] = useState<AutoNewsStatus>(() => {
    const saved = loadStoredAutoMeta();
    return {
      autoSearchEnabled: Boolean(saved.autoSearchEnabled),
      intervalMinutes: 30,
      lastAutoScanAt: saved.lastAutoScanAt ?? null,
      nextAutoScanAt:
        saved.autoSearchEnabled && !saved.nextAutoScanAt
          ? new Date(Date.now() + 30 * 60_000).toISOString()
          : (saved.nextAutoScanAt ?? null),
      lastScanFoundCount: saved.lastScanFoundCount ?? 0,
      isAutoScanning: false,
      processing: false,
      currentTitle: null,
      queueRemaining: 0,
      batchTotal: 0,
      batchCompleted: 0,
      batchFailed: 0,
      totalAutoPublished: saved.totalAutoPublished ?? 0,
      serverlessMode: false,
      recentPublished: [],
    };
  });
  const [adminClockMs, setAdminClockMs] = useState(() => Date.now());
  const autoCycleBusyRef = useRef(false);
  const [rewritingId, setRewritingId] = useState<string | null>(null);
  const [generatingCover, setGeneratingCover] = useState(false);

  const effectiveTab = allowedTabs.some((t) => t.id === activeTab)
    ? activeTab
    : allowedTabs[0]?.id || 'overview';

  const liveSeoAudit = useMemo(() => {
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    return computeOnPageSeoAudit({
      title,
      excerpt,
      content,
      featuredImage,
      imageCaption,
      imageAlt,
      seoTitle,
      seoDescription,
      focusKeyword,
      geoPlacename,
      geoRegion,
      sourceCountry,
      sourceCountryCode,
      categoryName: cat?.name || 'World',
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
  }, [
    categories,
    categoryId,
    title,
    excerpt,
    content,
    featuredImage,
    imageCaption,
    imageAlt,
    seoTitle,
    seoDescription,
    focusKeyword,
    geoPlacename,
    geoRegion,
    sourceCountry,
    sourceCountryCode,
    tagsText,
  ]);

  const handleAutoOptimizeSeo = async () => {
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const currentTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    setOptimizingSeo(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/seo/optimize-article', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title || 'Global News Dispatch',
          excerpt,
          content,
          categoryName: cat?.name || 'World',
          tags: currentTags,
          siteName: settings.siteName || 'ALAMIVO',
          sourceCountry,
          sourceCountryCode,
        }),
      });
      if (res.ok) {
        const aiSeo = (await res.json()) as {
          seoTitle?: string;
          seoDescription?: string;
          focusKeyword?: string;
          imageAlt?: string;
          imageCaption?: string;
          tags?: string[];
          geoPlacename?: string;
          geoRegion?: string;
        };
        if (aiSeo.seoTitle) setSeoTitle(aiSeo.seoTitle);
        if (aiSeo.seoDescription) setSeoDescription(aiSeo.seoDescription);
        if (aiSeo.focusKeyword) setFocusKeyword(aiSeo.focusKeyword);
        if (aiSeo.imageAlt) setImageAlt(aiSeo.imageAlt);
        if (aiSeo.imageCaption) setImageCaption(aiSeo.imageCaption);
        if (Array.isArray(aiSeo.tags) && aiSeo.tags.length) {
          setTagsText(aiSeo.tags.join(', '));
        }
        if (aiSeo.geoPlacename) setGeoPlacename(aiSeo.geoPlacename);
        if (aiSeo.geoRegion) setGeoRegion(aiSeo.geoRegion);
        showToast('AI Post SEO, Image Alt & Local Geo metadata optimized');
        return;
      }
    } catch {
      // fallback to deterministic optimizer below
    } finally {
      setOptimizingSeo(false);
    }

    const enriched = buildAutoSeoForArticle(
      {
        id: editingId || `art-${Date.now()}`,
        title: title || 'Global News Dispatch',
        slug: '',
        excerpt,
        content,
        categoryId: cat?.id || 'world',
        categoryName: cat?.name || 'World',
        authorName,
        featuredImage,
        imageCaption,
        imageAlt,
        geoPlacename,
        geoRegion,
        sourceCountry,
        sourceCountryCode,
        status,
        isBreaking,
        isFeatured,
        isTrending,
        viewCount: 0,
        readingTimeMinutes: 3,
        tags: currentTags,
        publishedAt: new Date().toISOString(),
        seoTitle,
        seoDescription,
        focusKeyword,
      },
      settings.siteName || 'ALAMIVO'
    );
    setSeoTitle(enriched.seoTitle || '');
    setSeoDescription(enriched.seoDescription || '');
    setFocusKeyword(enriched.focusKeyword || '');
    setImageCaption(enriched.imageCaption || '');
    setImageAlt(enriched.imageAlt || '');
    setGeoPlacename(enriched.geoPlacename || '');
    setGeoRegion(enriched.geoRegion || '');
    setTagsText(enriched.tags.join(', '));
    showToast('On-page, Image & Local SEO metadata auto-generated');
  };

  const toLocalDateTimeInput = (iso?: string): string => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const loadArticleIntoEditor = (art: Article) => {
    setEditingId(art.id);
    setTitle(art.title);
    setExcerpt(art.excerpt);
    setContent(art.content);
    setCategoryId(art.categoryId);
    setAuthorName(art.authorName);
    setAuthorDesignation(art.authorDesignation || '');
    setFeaturedImage(art.featuredImage);
    setImageCaption(art.imageCaption || '');
    setImageAlt(art.imageAlt || '');
    setImagePhotographer(art.imagePhotographer || 'ALAMIVO Photo Archive');
    setVideoUrl(art.videoUrl || '');
    setTagsText(art.tags.join(', '));
    setStatus(art.status);
    setScheduledAtLocal(toLocalDateTimeInput(art.scheduledAt));
    setNewsScope(art.newsScope === 'regional' ? 'regional' : 'international');
    setEditionLang(art.editionLang || 'en');
    setTargetCountry(art.targetCountry || '');
    setCanonicalOverride(art.canonicalOverride || '');
    setIsBreaking(art.isBreaking);
    setIsFeatured(art.isFeatured);
    setIsTrending(art.isTrending);
    setSeoTitle(art.seoTitle || '');
    setSeoDescription(art.seoDescription || '');
    setFocusKeyword(art.focusKeyword || '');
    setGeoPlacename(art.geoPlacename || '');
    setGeoRegion(art.geoRegion || '');
    setAffiliateId(art.affiliateId || '');
    setSourceName(art.sourceName || '');
    setSourceUrl(art.sourceUrl || '');
    setSourceImageUrl(art.sourceImageUrl || '');
    setSourceCountry(art.sourceCountry || '');
    setSourceCountryCode(art.sourceCountryCode || '');
    setRewrittenTranslations(undefined);
    setActiveTab('editor');
  };

  const resetEditor = () => {
    setEditingId(null);
    setTitle('');
    setExcerpt('');
    setContent('');
    setCategoryId(categories[0]?.id || 'bangladesh');
    setAuthorName(reporters[0]?.name || 'ALAMIVO Desk');
    setAuthorDesignation(reporters[0]?.designation || 'Senior Correspondent');
    setFeaturedImage('');
    setImageCaption('');
    setImageAlt('');
    setImagePhotographer('ALAMIVO Photo Archive');
    setVideoUrl('');
    setTagsText('ALAMIVO, World, Latest');
    setStatus('published');
    setScheduledAtLocal('');
    setNewsScope('international');
    setEditionLang('en');
    setTargetCountry('');
    setCanonicalOverride('');
    setIsBreaking(false);
    setIsFeatured(false);
    setIsTrending(true);
    setSeoTitle('');
    setSeoDescription('');
    setFocusKeyword('');
    setGeoPlacename('');
    setGeoRegion('');
    setAffiliateId('');
    setSourceName('');
    setSourceUrl('');
    setSourceImageUrl('');
    setSourceCountry('');
    setSourceCountryCode('');
    setRewrittenTranslations(undefined);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Headline and article body are required');
      return;
    }
    if (status === 'scheduled' && !scheduledAtLocal) {
      showToast('Select a scheduled publish date and time');
      return;
    }
    const parsedScheduleIso =
      status === 'scheduled' && scheduledAtLocal ? new Date(scheduledAtLocal).toISOString() : undefined;
    if (status === 'scheduled' && (!parsedScheduleIso || Number.isNaN(Date.parse(parsedScheduleIso)))) {
      showToast('Invalid scheduled date/time');
      return;
    }
    setSavingArticle(true);
    try {
      const cat = categories.find((c) => c.id === categoryId) || categories[0];
      const id = editingId || `art-${Date.now()}`;
      const slug = buildArticleSlug(title.trim(), id);
      const words = content.trim().split(/\s+/).length;
      const existingArt = editingId ? allArticles.find((a) => a.id === editingId) : undefined;
      const cleanCanonical = canonicalOverride.trim();
      const art: Article = {
        id,
        title: title.trim(),
        slug: existingArt?.slug || slug,
        excerpt: excerpt.trim() || content.trim().slice(0, 220),
        content: content.trim(),
        categoryId: cat.id,
        categoryName: cat.name,
        authorName: authorName.trim() || 'ALAMIVO Desk',
        authorDesignation: authorDesignation.trim(),
        featuredImage: featuredImage.trim(),
        imageCaption: imageCaption.trim(),
        imageAlt: imageAlt.trim() || undefined,
        imageTitle: title.trim() || undefined,
        imagePhotographer: imagePhotographer.trim(),
        videoUrl: videoUrl.trim(),
        status,
        approvalStatus: status === 'published' ? 'approved' : existingArt?.approvalStatus,
        scheduledAt: parsedScheduleIso,
        newsScope,
        editionLang: newsScope === 'regional' ? editionLang : 'en',
        targetCountry: newsScope === 'regional' ? targetCountry.trim() || undefined : undefined,
        canonicalOverride: /^https?:\/\//i.test(cleanCanonical) ? cleanCanonical : undefined,
        isBreaking,
        isFeatured,
        isTrending,
        viewCount: existingArt?.viewCount || 0,
        readingTimeMinutes: Math.max(1, Math.ceil(words / 200)),
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        publishedAt: existingArt?.publishedAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        seoTitle: seoTitle.trim() || `${title.trim()} | ALAMIVO`,
        seoDescription: seoDescription.trim() || excerpt.trim().slice(0, 160),
        focusKeyword: focusKeyword.trim(),
        geoPlacename: geoPlacename.trim() || undefined,
        geoRegion: geoRegion.trim() || undefined,
        sourceName: sourceName.trim() || undefined,
        sourceUrl: sourceUrl.trim() || undefined,
        sourceImageUrl: sourceImageUrl.trim() || undefined,
        sourceCountry: sourceCountry.trim() || undefined,
        sourceCountryCode: sourceCountryCode.trim() || undefined,
        affiliateId: affiliateId || undefined,
      };
      await saveArticle(art, rewrittenTranslations);
      resetEditor();
      setActiveTab('articles');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleApproveAction = async (
    art: Article,
    action: 'approve' | 'reject' | 'schedule',
    scheduledAt?: string
  ) => {
    setApprovingId(art.id);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/approve', {
        method: 'POST',
        headers,
        body: JSON.stringify({ articleId: art.id, action, scheduledAt }),
      });
      if (res.ok) {
        const d = (await res.json()) as {
          article?: Article;
          translationsByLang?: Record<string, Record<string, unknown>>;
        };
        if (isAdmin && d.article) {
          const cleanCloud = sanitizeArticleForFirestore(d.article);
          await setDoc(doc(db, 'articles', cleanCloud.id), cleanCloud).catch((err) => {
            console.warn('Firestore approve sync:', err);
          });
        }
        if (d.translationsByLang && (d.article?.id || art.id)) {
          await persistArticleTranslationBundle(d.article?.id || art.id, d.translationsByLang);
        }
        await refreshWorkspace();
        showToast(
          action === 'approve'
            ? 'Article approved, translated & published live'
            : action === 'reject'
            ? 'Article rejected and kept in drafts'
            : 'Article scheduled for publication'
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || 'Editorial action failed');
      }
    } catch {
      showToast('Failed to contact editorial server');
    } finally {
      setApprovingId(null);
    }
  };

  const fetchAutoStatus = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/news/auto-status', { headers });
      if (res.ok) {
        const d = (await res.json()) as AutoNewsStatus;
        setAutoStatus((prev) => {
          const saved = loadStoredAutoMeta();
          const effectiveAutoEnabled = d.serverlessMode
            ? Boolean(d.autoSearchEnabled || saved.autoSearchEnabled || prev.autoSearchEnabled)
            : d.autoSearchEnabled;
          if (d.totalAutoPublished > prev.totalAutoPublished || (prev.processing && !d.processing)) {
            void refreshWorkspace();
          }
          if (d.serverlessMode) {
            const bestNextAt =
              d.nextAutoScanAt ||
              prev.nextAutoScanAt ||
              saved.nextAutoScanAt ||
              (effectiveAutoEnabled ? new Date(Date.now() + 30 * 60_000).toISOString() : null);
            const bestLastAt = d.lastAutoScanAt || prev.lastAutoScanAt || saved.lastAutoScanAt || null;
            const bestTotal = Math.max(d.totalAutoPublished || 0, prev.totalAutoPublished || 0, saved.totalAutoPublished || 0);
            const bestRecent = d.recentPublished?.length ? d.recentPublished : prev.recentPublished;
            if (prev.processing || autoCycleBusyRef.current) {
              return {
                ...prev,
                serverlessMode: true,
                autoSearchEnabled: effectiveAutoEnabled,
                nextAutoScanAt: bestNextAt,
              };
            }
            return {
              ...d,
              autoSearchEnabled: effectiveAutoEnabled,
              nextAutoScanAt: effectiveAutoEnabled ? bestNextAt : null,
              lastAutoScanAt: bestLastAt,
              lastScanFoundCount: d.lastAutoScanAt ? d.lastScanFoundCount : (prev.lastScanFoundCount || saved.lastScanFoundCount || 0),
              totalAutoPublished: bestTotal,
              recentPublished: bestRecent,
            };
          }
          return {
            ...d,
            autoSearchEnabled: effectiveAutoEnabled,
          };
        });
      }
    } catch {
      // ignore transient network errors
    }
  }, [refreshWorkspace]);

  const runServerlessBatchPublish = useCallback(
    async (targets: WireItem[], forceDirectPublish = false) => {
      if (targets.length === 0) return;
      const directAutoPublish = forceDirectPublish || settings.aiAutoPublishEnabled !== false;
      const batchUsedImages = new Set<string>(
        allArticles.map((a) => (a.featuredImage || '').trim()).filter(Boolean)
      );
      setAutoStatus((prev) => ({
        ...prev,
        processing: true,
        batchTotal: targets.length,
        batchCompleted: 0,
        batchFailed: 0,
        queueRemaining: targets.length,
        currentTitle: targets[0]?.title || null,
      }));
      let completed = 0;
      let skipped = 0;
      let failed = 0;
      let lastErrorMsg = '';
      for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        setAutoStatus((prev) => ({
          ...prev,
          currentTitle: `[1/2 Rewriting] ${item.title}`,
          queueRemaining: targets.length - i,
        }));
        try {
          const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
          const res = await fetch('/api/news/rewrite-and-publish', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              title: item.title,
              summary: item.summary,
              sourceName: item.sourceName,
              sourceUrl: item.link,
              countryCode: item.countryCode,
              imageUrl: item.imageUrl,
              category: item.category,
              excludeImages: Array.from(batchUsedImages).slice(0, 120),
            }),
          });
          if (!res.ok) {
            const errJson = (await res.json().catch(() => ({}))) as { error?: string };
            lastErrorMsg = errJson.error || `HTTP ${res.status}`;
            failed += 1;
            setAutoStatus((prev) => ({ ...prev, batchFailed: failed }));
            continue;
          }
          const d = await res.json();
          if (typeof d.featuredImage === 'string' && d.featuredImage.trim()) {
            batchUsedImages.add(d.featuredImage.trim());
          }
          const matchedCat =
            categories.find(
              (c) =>
                c.id === d.categoryId ||
                c.name.toLowerCase() === String(item.category || '').toLowerCase()
            ) || categories[0];
          const artId = `art-auto-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          const artTitle = String(d.title || item.title).trim();
          const artBody = String(d.content || item.summary || artTitle).trim();
          const words = artBody.split(/\s+/).length;
          const nowIso = new Date().toISOString();
          const newArt: Article = {
            id: artId,
            title: artTitle,
            slug: buildArticleSlug(artTitle, artId),
            excerpt: String(d.excerpt || item.summary || artTitle).trim().slice(0, 580),
            content: artBody,
            categoryId: matchedCat.id,
            categoryName: matchedCat.name,
            authorName: 'ALAMIVO Global Desk',
            authorDesignation: d.sourceCountryCode ? `${d.sourceCountryCode} Wire Bureau` : 'Global Wire Bureau',
            featuredImage: String(d.featuredImage || item.imageUrl || ''),
            imageCaption: d.imageCaption || artTitle,
            imageAlt: d.imageAlt || artTitle,
            imagePhotographer: item.sourceName ? `${item.sourceName} / ALAMIVO Archive` : 'ALAMIVO Photo Archive',
            status: directAutoPublish ? 'published' : 'draft',
            approvalStatus: directAutoPublish ? 'approved' : 'pending_review',
            newsScope: 'international',
            editionLang: 'en',
            isBreaking: directAutoPublish,
            isFeatured: false,
            isTrending: directAutoPublish,
            viewCount: 0,
            readingTimeMinutes: Math.max(2, Math.ceil(words / 200)),
            tags: Array.from(
              new Set([
                ...(Array.isArray(d.tags) ? d.tags : []),
                'ALAMIVO',
                matchedCat.name,
                item.sourceName,
                d.sourceCountryCode || 'Global',
              ].filter(Boolean))
            ).slice(0, 9),
            publishedAt: nowIso,
            updatedAt: nowIso,
            seoTitle: d.seoTitle || `${artTitle} | ALAMIVO`,
            seoDescription: d.seoDescription || String(d.excerpt || item.summary || artTitle).slice(0, 160),
            focusKeyword: d.focusKeyword || matchedCat.name,
            geoPlacename: d.geoPlacename || d.sourceCountry,
            geoRegion: d.geoRegion || d.sourceCountryCode,
            sourceName: d.sourceName || item.sourceName,
            sourceUrl: d.sourceUrl || item.link,
            sourceImageUrl: d.sourceImageUrl || item.imageUrl || undefined,
            sourceCountry: d.sourceCountry,
            sourceCountryCode: d.sourceCountryCode,
          };

          // Ensure all 14 non-English languages (+ English = 15 sites) are complete BEFORE saving/advancing
          const bundle: Record<string, Record<string, unknown>> = {
            ...(d.translationsByLang && typeof d.translationsByLang === 'object'
              ? d.translationsByLang
              : {}),
          };
          const targetLangs = ALL_SITE_LANG_CODES.filter((l) => l !== 'en');
          let missingLangs = targetLangs.filter(
            (l) => !bundle[l] || typeof bundle[l]?.title !== 'string'
          );
          if (missingLangs.length > 0) {
            setAutoStatus((prev) => ({
              ...prev,
              currentTitle: `[2/2 Translating 15/15 sites] ${artTitle}`,
            }));
            for (let pass = 0; pass < 2 && missingLangs.length > 0; pass += 1) {
              try {
                const trRes = await fetch('/api/news/translate-bundle', {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({ article: newArt, targetLangs: missingLangs }),
                });
                if (trRes.ok) {
                  const trData = (await trRes.json()) as {
                    translationsByLang?: Record<string, Record<string, unknown>>;
                  };
                  if (trData?.translationsByLang) {
                    for (const [langCode, entry] of Object.entries(trData.translationsByLang)) {
                      if (entry && typeof entry === 'object') {
                        bundle[langCode] = entry;
                      }
                    }
                  }
                }
              } catch {
                // continue loop cleanly
              }
              missingLangs = targetLangs.filter(
                (l) => !bundle[l] || typeof bundle[l]?.title !== 'string'
              );
            }
          }

          setAutoStatus((prev) => ({
            ...prev,
            currentTitle: `[Publishing to 15 sites] ${artTitle}`,
          }));
          const saveResult = await saveArticle(newArt, bundle);
          if (!saveResult.ok) {
            if (saveResult.reason === 'duplicate') {
              skipped += 1;
              setWireItems((prev) =>
                prev.map((w) => (w.id === item.id ? { ...w, alreadyPublished: true } : w))
              );
            } else {
              failed += 1;
              if (saveResult.error) lastErrorMsg = saveResult.error;
              setAutoStatus((prev) => ({ ...prev, batchFailed: failed }));
            }
            continue;
          }
          completed += 1;
          setWireItems((prev) =>
            prev.map((w) => (w.id === item.id ? { ...w, alreadyPublished: true } : w))
          );
          setAutoStatus((prev) => {
            const nextTotal = prev.totalAutoPublished + (directAutoPublish ? 1 : 0);
            saveStoredAutoMeta({ totalAutoPublished: nextTotal });
            return {
              ...prev,
              batchCompleted: completed,
              totalAutoPublished: nextTotal,
              recentPublished: [
                {
                  id: newArt.id,
                  title: newArt.title,
                  sourceName: newArt.sourceName || item.sourceName,
                  publishedAt: nowIso,
                  image: newArt.featuredImage,
                },
                ...prev.recentPublished,
              ].slice(0, 15),
            };
          });
        } catch (err) {
          failed += 1;
          lastErrorMsg = err instanceof Error ? err.message : String(err);
          setAutoStatus((prev) => ({ ...prev, batchFailed: failed }));
        }
      }
      setAutoStatus((prev) => ({
        ...prev,
        processing: false,
        currentTitle: null,
        queueRemaining: 0,
        batchCompleted: completed,
        batchFailed: failed,
      }));
      if (completed > 0) {
        showToast(
          directAutoPublish
            ? `Published ${completed} post(s) simultaneously across all 15 language editions${skipped > 0 ? ` (${skipped} duplicates skipped)` : ''}`
            : `Saved ${completed} rewritten post(s) to Approval Queue`
        );
      } else if (failed > 0) {
        showToast(`Failed to publish (${lastErrorMsg || 'check Admin login & Firestore rules'})`);
      } else if (skipped > 0) {
        showToast(`Skipped ${skipped} already-published duplicate story(ies)`);
      }
    },
    [allArticles, categories, saveArticle, settings.aiAutoPublishEnabled, showToast]
  );

  const runServerlessBatchRef = useRef(runServerlessBatchPublish);
  runServerlessBatchRef.current = runServerlessBatchPublish;

  useEffect(() => {
    if (!hasAccess) return;
    const id = window.setInterval(() => setAdminClockMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasAccess]);

  useEffect(() => {
    if (!hasAccess) return;
    void fetchAutoStatus();
    const intervalMs = autoStatus.processing || autoStatus.isAutoScanning ? 2500 : 12000;
    const id = window.setInterval(() => {
      void fetchAutoStatus();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [hasAccess, autoStatus.processing, autoStatus.isAutoScanning, fetchAutoStatus]);

  useEffect(() => {
    if (!hasAccess || !autoStatus.autoSearchEnabled || !autoStatus.serverlessMode) return;
    const checkAndRunCycle = async () => {
      if (autoCycleBusyRef.current) return;
      const saved = loadStoredAutoMeta();
      const targetIso = autoStatus.nextAutoScanAt || saved.nextAutoScanAt;
      const nextMs = targetIso ? Date.parse(targetIso) : 0;
      if (nextMs && Date.now() < nextMs) return;

      autoCycleBusyRef.current = true;
      setAutoStatus((prev) => ({ ...prev, isAutoScanning: true }));
      try {
        const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
        const res = await fetch('/api/news/scan-all', {
          method: 'POST',
          headers,
          body: JSON.stringify({ withinMinutes: 30 }),
        });
        if (!res.ok) return;
        const d = await res.json();
        const fresh: WireItem[] = (d.items || []).filter((w: WireItem) => !w.alreadyPublished);
        const nowIso = new Date().toISOString();
        const nextIso = new Date(Date.now() + 30 * 60_000).toISOString();
        saveStoredAutoMeta({
          autoSearchEnabled: true,
          lastAutoScanAt: nowIso,
          nextAutoScanAt: nextIso,
          lastScanFoundCount: fresh.length,
        });
        setAutoStatus((prev) => ({
          ...prev,
          isAutoScanning: false,
          lastAutoScanAt: nowIso,
          nextAutoScanAt: nextIso,
          lastScanFoundCount: fresh.length,
        }));
        if (fresh.length > 0) {
          setWireItems(fresh.slice(0, 30));
          setScanSummaryLabel(`30m Auto Search found ${fresh.length} fresh post(s)`);
          await runServerlessBatchRef.current(fresh.slice(0, 5), true);
        }
      } catch {
        // ignore transient errors in background 30m cycle
      } finally {
        autoCycleBusyRef.current = false;
        setAutoStatus((prev) => ({ ...prev, isAutoScanning: false }));
      }
    };
    const id = window.setInterval(() => {
      void checkAndRunCycle();
    }, 10_000);
    return () => window.clearInterval(id);
  }, [hasAccess, autoStatus.autoSearchEnabled, autoStatus.serverlessMode, autoStatus.nextAutoScanAt]);

  const handleScanSinglePortal = async (rawUrl?: string, portalMeta?: HighCpmPortal) => {
    const target = (rawUrl ?? portalUrlInput).trim();
    if (!target) {
      showToast('Enter a website link or click any news portal below');
      return;
    }
    if (portalMeta) {
      setPortalUrlInput(portalMeta.domain);
    }
    setScanningPortal(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/scan-portal', {
        method: 'POST',
        headers,
        body: JSON.stringify({ url: portalMeta?.feedUrl || target, withinMinutes: 30 }),
      });
      if (res.ok) {
        const d = await res.json();
        const items: WireItem[] = d.items || [];
        setWireItems(items);
        if (items.length > 0) {
          setScanSummaryLabel(
            `${d.portalName || target}: ${items.length} post${items.length === 1 ? '' : 's'} published in the last 30 minutes`
          );
          showToast(`Found ${items.length} post(s) in the last 30 min from ${d.portalName || target}`);
        } else {
          const latestNote =
            typeof d.latestMinutesAgo === 'number'
              ? ` (latest post was ${d.latestMinutesAgo}m ago)`
              : d.error
              ? ` (${d.error})`
              : '';
          setScanSummaryLabel(
            `${d.portalName || target}: 0 posts in the last 30 minutes${latestNote}`
          );
          showToast(`0 posts found in last 30m on ${d.portalName || target}`);
        }
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `Portal scan failed (${res.status})`);
      }
    } catch {
      showToast('Could not scan target website');
    } finally {
      setScanningPortal(false);
    }
  };

  const handleScanAllPortals = async (countryCode?: string) => {
    setScanningAllPortals(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/scan-all', {
        method: 'POST',
        headers,
        body: JSON.stringify({ withinMinutes: 30, countryCode }),
      });
      if (res.ok) {
        const d = await res.json();
        const items: WireItem[] = d.items || [];
        setWireItems(items);
        const countryObj = countryCode
          ? HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === countryCode)
          : undefined;
        const scopeLabel = countryCode
          ? `${countryObj?.countryName || countryCode} Top ${d.totalPortalsScanned || 20} News Portals`
          : `All ${d.totalPortalsScanned || 2000} Portals across ${d.totalCountries || HIGH_CPM_COUNTRY_GROUPS.length} Countries (20 Portals/Country)`;
        setScanSummaryLabel(
          `${scopeLabel}: ${items.length} post${items.length === 1 ? '' : 's'} published in the last 30 minutes`
        );
        showToast(
          `Scanned ${d.totalPortalsScanned || 2000} portals — found ${items.length} posts from the last 30 minutes`
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `All-portal scan failed (${res.status})`);
      }
    } catch {
      showToast('Could not complete all-portal scan');
    } finally {
      setScanningAllPortals(false);
    }
  };

  const handleOneClickPublishAll = async () => {
    const candidates = wireItems.filter((w) => !w.alreadyPublished);
    const targets = candidates.length > 0 ? candidates : wireItems;
    if (targets.length === 0) {
      showToast('Scan a portal or All News Portals first');
      return;
    }
    setQueuingBatch(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/auto-publish-batch', {
        method: 'POST',
        headers,
        body: JSON.stringify({ items: targets }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.status) setAutoStatus(d.status);
        if (d.serverlessMode) {
          setQueuingBatch(false);
          if (!settings.aiAutoPublishEnabled) {
            void saveSettings({ aiAutoPublishEnabled: true, aiApprovalRequired: false });
          }
          showToast(`Rewriting & publishing ${targets.length} post(s) live to Firestore...`);
          await runServerlessBatchPublish(targets, true);
          return;
        }
        showToast(
          `Queued ${d.queuedCount || targets.length} posts for server auto-rewrite, image & publishing (continues even if you close this page)`
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `Failed to queue batch (${res.status})`);
      }
    } catch {
      showToast('Failed to start background auto-publish queue');
    } finally {
      setQueuingBatch(false);
    }
  };

  const handleToggleAutoSearch = async () => {
    setTogglingAutoSearch(true);
    const nextState = !autoStatus.autoSearchEnabled;
    const optimisticNextIso = nextState ? new Date(Date.now() + 30 * 60_000).toISOString() : null;
    saveStoredAutoMeta({
      autoSearchEnabled: nextState,
      nextAutoScanAt: optimisticNextIso,
    });
    try {
      if (nextState && !settings.aiAutoPublishEnabled) {
        void saveSettings({ aiAutoPublishEnabled: true, aiApprovalRequired: false });
      }
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/auto-search-config', {
        method: 'POST',
        headers,
        body: JSON.stringify({ autoSearchEnabled: nextState }),
      });
      if (res.ok) {
        const d = (await res.json()) as AutoNewsStatus & { scannedItems?: WireItem[] };
        const resolvedNextAt = d.nextAutoScanAt || optimisticNextIso;
        saveStoredAutoMeta({
          autoSearchEnabled: nextState,
          nextAutoScanAt: resolvedNextAt,
          lastAutoScanAt: d.lastAutoScanAt || new Date().toISOString(),
          lastScanFoundCount: d.lastScanFoundCount ?? 0,
        });
        setAutoStatus({ ...d, autoSearchEnabled: nextState, nextAutoScanAt: resolvedNextAt });
        if (d.serverlessMode && nextState && Array.isArray(d.scannedItems)) {
          const fresh = d.scannedItems;
          setWireItems(fresh);
          setScanSummaryLabel(
            `30m Auto Search (Vercel): Found ${fresh.length} fresh post${fresh.length === 1 ? '' : 's'} in the last 30 minutes`
          );
          setTogglingAutoSearch(false);
          showToast(
            fresh.length > 0
              ? `Auto Search ON — found ${fresh.length} post(s), publishing top ${Math.min(5, fresh.length)} live...`
              : 'Auto Search ON — 0 brand-new posts in the last 30m right now'
          );
          if (fresh.length > 0) {
            await runServerlessBatchPublish(fresh.slice(0, 5), true);
          }
          return;
        }
        showToast(
          nextState
            ? '30-Min Auto Search & Auto Publish turned ON (runs every 30 min)'
            : '30-Min Auto Search turned OFF'
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `Could not update auto-search (${res.status})`);
      }
    } catch {
      showToast('Could not update auto-search setting');
    } finally {
      setTogglingAutoSearch(false);
    }
  };

  const handleRewriteWire = async (item: WireItem) => {
    setRewritingId(item.id);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/rewrite-and-publish', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: item.title,
          summary: item.summary,
          sourceName: item.sourceName,
          sourceUrl: item.link,
          countryCode: item.countryCode,
          imageUrl: item.imageUrl,
          category: item.category,
          excludeImages: allArticles.slice(0, 60).map((a) => a.featuredImage).filter(Boolean),
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setTitle(d.title || item.title);
        setExcerpt(d.excerpt || item.summary);
        setContent(d.content || item.summary);
        if (d.categoryId) setCategoryId(d.categoryId);
        setSeoTitle(d.seoTitle || `${item.title} | ALAMIVO`);
        setSeoDescription(d.seoDescription || item.summary);
        setFocusKeyword(d.focusKeyword || item.category);
        if (d.featuredImage) setFeaturedImage(d.featuredImage);
        if (d.imageCaption) setImageCaption(d.imageCaption);
        setSourceName(d.sourceName || item.sourceName || '');
        setSourceUrl(d.sourceUrl || item.link || '');
        setSourceImageUrl(d.sourceImageUrl || item.imageUrl || '');
        const itemCountryCode = (item.countryCode || '').toUpperCase();
        const fallbackGroup = itemCountryCode
          ? HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === itemCountryCode)
          : undefined;
        setSourceCountry(d.sourceCountry || fallbackGroup?.countryName || '');
        setSourceCountryCode(d.sourceCountryCode || fallbackGroup?.countryCode || item.countryCode || '');
        setRewrittenTranslations(
          d.translationsByLang && typeof d.translationsByLang === 'object'
            ? (d.translationsByLang as Record<string, Record<string, unknown>>)
            : undefined
        );
        showToast('Wire dispatch rewritten & translated with original cover photo');
      }
    } catch {
      showToast('Editorial rewrite failed');
    } finally {
      setRewritingId(null);
    }
  };

  const handleGenerateCover = async () => {
    if (!title.trim()) {
      showToast('Enter a headline first to generate a cover');
      return;
    }
    setGeneratingCover(true);
    try {
      const cat = categories.find((c) => c.id === categoryId)?.name || 'International';
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/generate-image', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          category: cat,
          excludeImages: allArticles.slice(0, 60).map((a) => a.featuredImage).filter(Boolean),
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.url) {
          setFeaturedImage(d.url);
          showToast('Original editorial cover generated');
        }
      }
    } finally {
      setGeneratingCover(false);
    }
  };

  const handleUploadAsset = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'video'
  ) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(f);
    });
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/upload-media', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fileName: f.name,
        dataUrl: base64,
        folder: kind === 'video' ? 'videos' : 'articles',
      }),
    });
    if (res.ok) {
      const d = await res.json();
      if (kind === 'video') setVideoUrl(d.url);
      else setFeaturedImage(d.url);
      showToast(kind === 'video' ? 'Video uploaded' : 'Cover image uploaded');
    }
  };

  const portalLookup = useMemo(() => {
    const byHost = new Map<string, HighCpmPortal>();
    const byName = new Map<string, HighCpmPortal>();
    for (const p of TOP_20_HIGH_CPM_PORTALS) {
      const host = p.domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/^www\./i, '').toLowerCase();
      if (host && !byHost.has(host)) byHost.set(host, p);
      byName.set(p.portalName.toLowerCase(), p);
    }
    const byCountryCode = new Map(HIGH_CPM_COUNTRY_GROUPS.map((g) => [g.countryCode, g]));
    return { byHost, byName, byCountryCode };
  }, []);

  const resolveArticleSourceMeta = useCallback(
    (art: Article): { websiteName: string; countryLabel: string } => {
      let host = '';
      if (art.sourceUrl) {
        try {
          host = new URL(art.sourceUrl).hostname.replace(/^www\./i, '').toLowerCase();
        } catch {
          host = '';
        }
      }
      let matchedPortal: HighCpmPortal | undefined = host ? portalLookup.byHost.get(host) : undefined;
      if (!matchedPortal && host) {
        for (const [pHost, portal] of portalLookup.byHost.entries()) {
          if (host.endsWith(`.${pHost}`) || pHost.endsWith(`.${host}`)) {
            matchedPortal = portal;
            break;
          }
        }
      }
      if (!matchedPortal && art.sourceName) {
        matchedPortal = portalLookup.byName.get(art.sourceName.toLowerCase());
      }
      if (!matchedPortal && Array.isArray(art.tags)) {
        for (const tg of art.tags) {
          const found = portalLookup.byName.get(String(tg || '').toLowerCase());
          if (found) {
            matchedPortal = found;
            break;
          }
        }
      }

      const tagPortalName = Array.isArray(art.tags)
        ? art.tags.find(
            (tg) =>
              tg &&
              tg !== 'ALAMIVO' &&
              tg !== art.categoryName &&
              tg !== 'Global' &&
              tg.length > 2
          )
        : undefined;

      const websiteName =
        art.sourceName ||
        matchedPortal?.portalName ||
        (host || undefined) ||
        tagPortalName ||
        'ALAMIVO Original Desk';

      let code = (art.sourceCountryCode || matchedPortal?.countryCode || '').toUpperCase();
      if (!code && art.authorDesignation) {
        const m = art.authorDesignation.match(/\b([A-Z]{2})\s+Wire Bureau\b/);
        if (m) code = m[1];
      }
      if (!code && Array.isArray(art.tags)) {
        const codeTag = art.tags.find((tg) => /^[A-Z]{2}$/.test(tg) && portalLookup.byCountryCode.has(tg));
        if (codeTag) code = codeTag;
      }

      const group = code ? portalLookup.byCountryCode.get(code) : undefined;
      const countryName = art.sourceCountry || matchedPortal?.countryName || group?.countryName;
      const countryLabel = countryName
        ? `${countryName}${code ? ` (${code})` : ''}`
        : code
        ? code
        : 'ALAMIVO Global Network';

      return { websiteName, countryLabel };
    },
    [portalLookup]
  );

  // Wait cleanly while Firebase Auth restores session before evaluating admin access
  if (!authReady && !staffUser) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] dark:bg-[#0f1115] flex items-center justify-center p-6">
        <div className="w-7 h-7 border-2 border-stone-300 dark:border-stone-700 border-t-rose-800 rounded-full animate-spin" />
      </div>
    );
  }

  // Strict Profile-Only Gate: never expose admin/staff sign-in forms to regular visitors or non-admin users
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] dark:bg-[#0f1115] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-8 space-y-5 shadow-xl text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-rose-800 dark:text-rose-400 font-bold">
            HTTP 404
          </p>
          <h1 className="font-serif text-2xl font-extrabold text-stone-950 dark:text-white">
            Page Not Available
          </h1>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            The requested page could not be accessed or does not exist.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-rose-900 hover:bg-rose-800 text-white text-xs font-semibold rounded cursor-pointer"
          >
            ← Return to Home
          </button>
        </div>
      </div>
    );
  }

  const pendingApprovalCount = allArticles.filter((a) => a.approvalStatus === 'pending_review').length;
  const scheduledArticlesCount = allArticles.filter((a) => a.status === 'scheduled').length;

  const filteredArticles = allArticles.filter((a) => {
    if (artStatusFilter === 'published' && a.status !== 'published') return false;
    if (artStatusFilter === 'draft' && a.status !== 'draft') return false;
    if (artStatusFilter === 'pending_review' && a.approvalStatus !== 'pending_review') return false;
    if (artStatusFilter === 'scheduled' && a.status !== 'scheduled') return false;
    if (artStatusFilter === 'breaking' && !a.isBreaking) return false;
    if (artStatusFilter === 'featured' && !a.isFeatured) return false;
    const q = artSearch.trim().toLowerCase();
    if (q) {
      const src = resolveArticleSourceMeta(a);
      return (
        a.title.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q) ||
        a.categoryName.toLowerCase().includes(q) ||
        src.websiteName.toLowerCase().includes(q) ||
        src.countryLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-stone-100 dark:bg-[#0c0e12] text-stone-900 dark:text-stone-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-stone-950 text-stone-200 border-r border-stone-800 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="p-5 border-b border-stone-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BrandMark size={36} variant="dark" className="w-9 h-9 shrink-0" />
              <div>
                <h1 className="font-brand text-2xl font-black text-white leading-none">ALAMIVO</h1>
                <p className="text-[11px] text-rose-400 font-semibold mt-1">Editorial CMS Studio</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-stone-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1 text-xs">
            {allowedTabs.map((t) => {
              const Icon = t.icon;
              const active = effectiveTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-rose-900 text-white font-semibold'
                      : 'text-stone-300 hover:bg-stone-900 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t.label}</span>
                  {t.id === 'articles' && (
                    <span
                      className={`ml-auto px-1.5 py-0.5 rounded font-mono text-[10px] font-bold tabular-nums shrink-0 ${
                        active ? 'bg-rose-950/70 text-white' : 'bg-stone-800 text-stone-200'
                      }`}
                    >
                      {allArticles.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-stone-800 space-y-3 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-white truncate">
              {isAdmin ? user?.displayName || 'Administrator' : staffUser?.name}
            </p>
            <p className="text-stone-400 truncate">
              {isAdmin
                ? 'Full Administrator CMS'
                : staffUser
                ? STAFF_ROLES[staffUser.role]?.label
                : 'Staff Member'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex-1 py-1.5 px-2.5 rounded bg-stone-800 hover:bg-stone-700 text-white font-semibold text-center cursor-pointer"
            >
              Portal
            </button>
            <button
              type="button"
              onClick={() => {
                if (isAdmin) void signOutUser();
                else staffLogout();
              }}
              className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded bg-stone-900 border border-stone-700 hover:bg-stone-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded border border-stone-300 dark:border-stone-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-950 dark:text-white flex items-center gap-2">
                <span>{ALL_TABS.find((t) => t.id === effectiveTab)?.label}</span>
                {effectiveTab === 'articles' && (
                  <span className="px-2 py-0.5 rounded bg-rose-900 text-white text-xs font-mono tabular-nums">
                    {Number(allArticles.length || 0).toLocaleString()}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {isAdmin ? 'Full Administrator CMS' : 'Live Cloud Newsroom CMS'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 text-stone-700 dark:text-stone-200 font-semibold">
              <Users className="w-3.5 h-3.5 text-rose-800 dark:text-rose-400" />
              <span>Visitors:</span>
              <span className="font-mono tabular-nums font-bold text-stone-950 dark:text-white">
                {Number(totalVisitors || 0).toLocaleString()}
              </span>
            </div>
            {hasStaffTabAccess('editor') && (
              <button
                type="button"
                onClick={() => {
                  resetEditor();
                  setActiveTab('editor');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Article</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-stone-300 dark:border-stone-700 rounded font-semibold cursor-pointer"
            >
              <span>View Live Portal</span>
              <ExternalLink className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-1.5 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 flex-1 overflow-y-auto">
          {effectiveTab === 'overview' && (
            <AdminOverviewPanel
              onSwitchTab={setActiveTab}
              onOpenCard={(id) => {
                const art = allArticles.find((a) => a.id === id);
                if (art) onOpenNewsCardGenerator(art);
              }}
            />
          )}

          {effectiveTab === 'articles' && (
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-stone-800">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-serif text-base font-bold text-stone-950 dark:text-white">
                    Total News: {Number(allArticles.length || 0).toLocaleString()}
                  </span>
                  <span className="text-stone-500">
                    ({allArticles.filter((a) => a.status === 'published').length} Published ·{' '}
                    {allArticles.filter((a) => a.status === 'draft').length} Drafts
                    {filteredArticles.length !== allArticles.length
                      ? ` · Showing ${filteredArticles.length}`
                      : ''}
                    )
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-stone-100 dark:bg-stone-800 font-semibold text-stone-800 dark:text-stone-200">
                  <Users className="w-3.5 h-3.5 text-rose-800 dark:text-rose-400" />
                  <span>Total Visitors:</span>
                  <span className="font-mono tabular-nums font-bold">
                    {Number(totalVisitors || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ['all', `All Statuses (${allArticles.length})`],
                      ['pending_review', `Approval Queue (${pendingApprovalCount})`],
                      ['scheduled', `Scheduled (${scheduledArticlesCount})`],
                      ['published', 'Published'],
                      ['draft', 'Drafts'],
                      ['breaking', 'News Alerts'],
                      ['featured', 'Featured'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setArtStatusFilter(k)}
                      className={`px-3 py-1.5 rounded font-semibold cursor-pointer ${
                        artStatusFilter === k
                          ? 'bg-rose-900 text-white'
                          : 'bg-stone-100 dark:bg-stone-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={artSearch}
                    onChange={(e) => setArtSearch(e.target.value)}
                    placeholder="Filter by headline, source site, country..."
                    className="pl-8 pr-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent w-72"
                  />
                </div>
              </div>

              <div className="divide-y divide-stone-200 dark:divide-stone-800">
                {filteredArticles.map((art) => {
                  const srcMeta = resolveArticleSourceMeta(art);
                  return (
                  <div
                    key={art.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-16 h-12 rounded overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                        <ResilientImage
                          src={art.featuredImage}
                          alt={art.title}
                          articleId={art.id}
                          categoryId={art.categoryId}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-sm text-stone-950 dark:text-white truncate">
                            {art.title}
                          </p>
                          {art.approvalStatus === 'pending_review' && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-[10px] font-bold uppercase">
                              Pending Review
                            </span>
                          )}
                          {art.approvalStatus === 'rejected' && (
                            <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300 text-[10px] font-bold uppercase">
                              Rejected
                            </span>
                          )}
                          {art.status === 'scheduled' && (
                            <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300 text-[10px] font-bold">
                              Scheduled
                              {art.scheduledAt && !Number.isNaN(Date.parse(art.scheduledAt))
                                ? ` (${new Date(art.scheduledAt).toLocaleString()})`
                                : ''}
                            </span>
                          )}
                          {art.newsScope === 'regional' && (
                            <span className="px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 text-[10px] font-bold uppercase">
                              Regional ({art.editionLang || 'en'})
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-rose-900 dark:text-rose-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <span>
                            Source Website: <strong>{srcMeta.websiteName}</strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Portal Country: <strong>{srcMeta.countryLabel}</strong>
                          </span>
                        </p>
                        <p className="text-stone-500 mt-0.5">
                          {art.categoryName} · {art.authorName} · {Number(art.viewCount || 0).toLocaleString()} views ·{' '}
                          <span className="uppercase font-mono">{art.status}</span>
                          {art.isBreaking ? ' · News Alert' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {(art.approvalStatus === 'pending_review' || art.approvalStatus === 'rejected') && (
                        <button
                          type="button"
                          disabled={approvingId === art.id}
                          onClick={() => void handleApproveAction(art, 'approve')}
                          className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {approvingId === art.id ? 'Approving...' : 'Approve & Publish'}
                        </button>
                      )}
                      {art.approvalStatus === 'pending_review' && (
                        <button
                          type="button"
                          disabled={approvingId === art.id}
                          onClick={() => void handleApproveAction(art, 'reject')}
                          className="px-2.5 py-1 rounded border border-rose-700 text-rose-700 dark:text-rose-400 font-semibold cursor-pointer disabled:opacity-60"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void saveArticle({ ...art, isBreaking: !art.isBreaking })
                        }
                        className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
                      >
                        {art.isBreaking ? 'Unset Alert' : 'Toggle News Alert'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void saveArticle({
                            ...art,
                            status: art.status === 'published' ? 'draft' : 'published',
                            approvalStatus: art.status === 'published' ? art.approvalStatus : 'approved',
                          })
                        }
                        className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
                      >
                        {art.status === 'published' ? 'Set Draft' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenNewsCardGenerator(art)}
                        className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
                      >
                        Card
                      </button>
                      <button
                        type="button"
                        onClick={() => loadArticleIntoEditor(art)}
                        className="px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      {confirmDeleteId === art.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteArticle(art.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-rose-700 text-white font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(art.id)}
                          className="p-1.5 text-rose-700 cursor-pointer"
                          title="Delete Article"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {effectiveTab === 'editor' && (
            <div className="space-y-6 text-xs">
              {/* Live Portal Search (30m), Top 20 High-CPM Portals, All-Portal Scan & Server Auto-Publisher */}
              <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-stone-950 dark:text-white">
                      Global Portal News Scanner (Last 30 Min) &amp; Background Auto-Publisher
                    </h3>
                    <p className="text-stone-500">
                      Search any website link or browse Top 100 High-CPM &amp; 15-Language Countries (20 portals each · 2,000 total) to scan posts from the last 30 minutes, then auto-rewrite to English, attach images &amp; publish on the server even if you close the dashboard.
                    </p>
                  </div>
                </div>

                {/* Search Input + Search (30m) + All News Portals + Auto Search 30m Toggle */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleScanSinglePortal();
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <div className="relative flex-1 min-w-[240px]">
                    <Globe className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={portalUrlInput}
                      onChange={(e) => setPortalUrlInput(e.target.value)}
                      placeholder="Enter website link (e.g. bbc.com/news, nytimes.com, rss link)..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={scanningPortal || scanningAllPortals}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold rounded cursor-pointer disabled:opacity-60"
                  >
                    <Search className={`w-3.5 h-3.5 ${scanningPortal ? 'animate-pulse' : ''}`} />
                    <span>{scanningPortal ? 'Scanning Link...' : 'Search (30m)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleScanAllPortals()}
                    disabled={scanningAllPortals || scanningPortal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${scanningAllPortals ? 'animate-spin' : ''}`} />
                    <span>{scanningAllPortals ? 'Scanning All Portals...' : 'All News Portals (30m)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleAutoSearch()}
                    disabled={togglingAutoSearch}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded font-semibold border transition-colors cursor-pointer ${
                      autoStatus.autoSearchEnabled
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-300 dark:border-stone-700'
                    }`}
                    title="When ON, the server automatically rotates across all 100 High-CPM & 15-language countries every 30 minutes and auto-publishes new posts"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      Auto Search (30m): {autoStatus.autoSearchEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextDirect = !settings.aiAutoPublishEnabled;
                      void saveSettings({
                        aiAutoPublishEnabled: nextDirect,
                        aiApprovalRequired: !nextDirect,
                      });
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded font-semibold border transition-colors cursor-pointer ${
                      settings.aiAutoPublishEnabled
                        ? 'bg-amber-700 text-white border-amber-700'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-300 dark:border-stone-700'
                    }`}
                    title="Toggle between placing AI wire drafts in the Approval Queue or Direct Auto-Publishing"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      AI Mode: {settings.aiAutoPublishEnabled ? 'Direct Auto-Publish' : 'Approval Queue ON'}
                    </span>
                  </button>
                </form>

                {/* Live 30-Min Scan Results directly below search bar */}
                {(scanSummaryLabel || wireItems.length > 0) && (
                  <div className="p-4 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-stone-950 dark:text-white">
                          {scanSummaryLabel || `${wireItems.length} recent posts found`}
                        </p>
                        {autoStatus.autoSearchEnabled && autoStatus.nextAutoScanAt && (
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                            30-min Auto Search active · Next scan in{' '}
                            {formatCountdown(autoStatus.nextAutoScanAt, adminClockMs) || 'soon'} (at{' '}
                            {new Date(autoStatus.nextAutoScanAt).toLocaleTimeString()})
                          </p>
                        )}
                      </div>

                      {wireItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleOneClickPublishAll()}
                          disabled={queuingBatch}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded shadow-sm cursor-pointer disabled:opacity-60"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {queuingBatch
                              ? 'Queueing...'
                              : `One-Click Rewrite, Generate Images & Publish All (${
                                  wireItems.filter((w) => !w.alreadyPublished).length || wireItems.length
                                })`}
                          </span>
                        </button>
                      )}
                    </div>

                    {wireItems.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                        {wireItems.map((w) => {
                          const parsedPubMs = w.publishedAt ? Date.parse(w.publishedAt) : NaN;
                          const liveMinsAgo = !Number.isNaN(parsedPubMs)
                            ? Math.max(0, Math.floor((adminClockMs - parsedPubMs) / 60000))
                            : w.minutesAgo;
                          return (
                          <div
                            key={w.id}
                            className="p-3 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {w.imageUrl && (
                                <img
                                  src={w.imageUrl}
                                  alt={w.title}
                                  className="w-14 h-11 rounded object-cover shrink-0 bg-stone-100 dark:bg-stone-800"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-stone-950 dark:text-white line-clamp-2">
                                  {w.title}
                                </p>
                                <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                                  {w.countryCode ? `[${w.countryCode}] ` : ''}
                                  {w.sourceName} · {w.category}
                                  {typeof liveMinsAgo === 'number' ? ` · ${liveMinsAgo}m ago` : ''}
                                  {w.alreadyPublished ? ' · Already Published' : ''}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRewriteWire(w)}
                              disabled={rewritingId === w.id}
                              className="px-3 py-1.5 bg-rose-900 text-white font-semibold rounded shrink-0 cursor-pointer"
                            >
                              {rewritingId === w.id ? 'Rewriting...' : 'Rewrite to Draft'}
                            </button>
                          </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Background Server Queue Progress Banner */}
                {(autoStatus.processing || autoStatus.isAutoScanning || autoStatus.recentPublished.length > 0) && (
                  <div className="p-3.5 rounded border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/20 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
                        <Zap className={`w-4 h-4 ${autoStatus.processing ? 'animate-pulse' : ''}`} />
                        <span>
                          {autoStatus.processing
                            ? `Server Auto-Publishing: ${autoStatus.batchCompleted}/${autoStatus.batchTotal} done (${autoStatus.queueRemaining} remaining)`
                            : autoStatus.isAutoScanning
                            ? 'Server Auto-Search scanning global news portals...'
                            : `Background Auto-Publisher Idle · ${autoStatus.totalAutoPublished} stories published automatically`}
                        </span>
                      </div>
                      <span className="text-[11px] text-emerald-800 dark:text-emerald-400 font-medium">
                        Runs persistently on server — safe to close dashboard
                      </span>
                    </div>
                    {autoStatus.processing && autoStatus.batchTotal > 0 && (
                      <>
                        <div className="w-full h-1.5 rounded bg-emerald-200 dark:bg-emerald-900 overflow-hidden">
                          <div
                            className="h-full bg-emerald-600 transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round((autoStatus.batchCompleted / Math.max(1, autoStatus.batchTotal)) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                        {autoStatus.currentTitle && (
                          <p className="text-[11px] text-emerald-900 dark:text-emerald-300 truncate">
                            Currently rewriting &amp; generating image: {autoStatus.currentTitle}
                          </p>
                        )}
                      </>
                    )}
                    {autoStatus.recentPublished.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {autoStatus.recentPublished.slice(0, 4).map((rp) => (
                          <span
                            key={rp.id}
                            className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-white dark:bg-stone-900 border border-emerald-200 dark:border-emerald-900 text-[11px] max-w-[260px]"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span className="truncate font-medium">{rp.title}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Top 100 High-CPM & 15-Language Countries · Top 20 News Portals Per Country (2,000 Portals) */}
                {(() => {
                  const totalPortalsCount = HIGH_CPM_COUNTRY_GROUPS.reduce(
                    (acc, g) => acc + g.portals.length,
                    0
                  );
                  const langLookup = new Map(TOP_LANGUAGES.map((l) => [l.code, l]));
                  const activeGroup =
                    HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === selectedCountryCode) ||
                    HIGH_CPM_COUNTRY_GROUPS[0];
                  const normalizedCountryQ = countrySearch.trim().toLowerCase();
                  const filteredCountries = HIGH_CPM_COUNTRY_GROUPS.filter((g) => {
                    if (countryFilter === 'top20' && g.rank > 20) return false;
                    if (countryFilter === 'languages15' && !g.languageCode) return false;
                    if (!normalizedCountryQ) return true;
                    const langMeta = g.languageCode ? langLookup.get(g.languageCode as any) : undefined;
                    return (
                      g.countryName.toLowerCase().includes(normalizedCountryQ) ||
                      g.countryCode.toLowerCase().includes(normalizedCountryQ) ||
                      `#${g.rank}`.includes(normalizedCountryQ) ||
                      (langMeta?.englishName.toLowerCase().includes(normalizedCountryQ) ?? false) ||
                      (langMeta?.nativeName.toLowerCase().includes(normalizedCountryQ) ?? false)
                    );
                  });
                  const normalizedPortalQ = portalSearch.trim().toLowerCase();
                  const filteredPortals = activeGroup.portals.filter((p) => {
                    if (!normalizedPortalQ) return true;
                    return (
                      p.portalName.toLowerCase().includes(normalizedPortalQ) ||
                      p.domain.toLowerCase().includes(normalizedPortalQ) ||
                      p.defaultCategory.toLowerCase().includes(normalizedPortalQ)
                    );
                  });

                  return (
                    <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300">
                          Top {HIGH_CPM_COUNTRY_GROUPS.length} High-CPM &amp; 15-Language Countries · Select Country for Top 20 News Portals ({Number(totalPortalsCount || 0).toLocaleString()} Portals)
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleScanAllPortals(activeGroup.countryCode)}
                          disabled={scanningPortal || scanningAllPortals}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold text-[11px] cursor-pointer disabled:opacity-60"
                        >
                          <Search className="w-3 h-3" />
                          <span>Scan {activeGroup.countryName} ({activeGroup.portals.length} Portals)</span>
                        </button>
                      </div>

                      {/* Filter Chips + Country Search */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCountryFilter('all')}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                              countryFilter === 'all'
                                ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900'
                                : 'bg-stone-50 dark:bg-stone-950/50 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            All Countries ({HIGH_CPM_COUNTRY_GROUPS.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setCountryFilter('languages15')}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                              countryFilter === 'languages15'
                                ? 'bg-rose-900 text-white border-rose-900'
                                : 'bg-stone-50 dark:bg-stone-950/50 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            15 Language Countries ({HIGH_CPM_COUNTRY_GROUPS.filter((g) => Boolean(g.languageCode)).length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setCountryFilter('top20')}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                              countryFilter === 'top20'
                                ? 'bg-emerald-800 text-white border-emerald-800'
                                : 'bg-stone-50 dark:bg-stone-950/50 border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            Top 20 High-CPM
                          </button>
                        </div>
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={countrySearch}
                            onChange={(e) => setCountrySearch(e.target.value)}
                            placeholder="Filter country or language (e.g. Bangladesh, India, China, US)..."
                            className="w-full pl-8 pr-3 py-1 text-[11px] rounded border border-stone-200 dark:border-stone-700 bg-transparent"
                          />
                        </div>
                      </div>

                      {/* 100 Country Selector Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5 max-h-[260px] overflow-y-auto pr-1">
                        {filteredCountries.map((group) => {
                          const isSelected = group.countryCode === activeGroup.countryCode;
                          const langMeta = group.languageCode
                            ? langLookup.get(group.languageCode as any)
                            : undefined;
                          return (
                            <button
                              key={group.countryCode}
                              type="button"
                              onClick={() => {
                                setSelectedCountryCode(group.countryCode);
                                setPortalSearch('');
                              }}
                              className={`px-2.5 py-2 rounded border text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-rose-900 text-white border-rose-900'
                                  : 'bg-stone-50 dark:bg-stone-950/50 border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                                <span className="truncate">
                                  #{group.rank} {group.countryCode}
                                  {langMeta ? ` · ${langMeta.shortCode}` : ''}
                                </span>
                                <span
                                  className={
                                    isSelected
                                      ? 'text-amber-200 font-mono shrink-0'
                                      : 'text-emerald-700 dark:text-emerald-400 font-mono shrink-0'
                                  }
                                >
                                  {group.cpmTier}
                                </span>
                              </div>
                              <p className="font-bold truncate text-[11px] mt-0.5">{group.countryName}</p>
                            </button>
                          );
                        })}
                        {filteredCountries.length === 0 && (
                          <div className="col-span-full py-4 text-center text-[11px] text-stone-500">
                            No matching country found.
                          </div>
                        )}
                      </div>

                      {/* Top 50 Portals for the Selected Country */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">
                            {activeGroup.countryName} ({activeGroup.countryCode}) — Top {activeGroup.portals.length} News Portals (Click any portal to scan last 30 min):
                          </p>
                          <div className="relative w-full sm:w-56">
                            <Search className="w-3 h-3 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={portalSearch}
                              onChange={(e) => setPortalSearch(e.target.value)}
                              placeholder={`Filter ${activeGroup.countryCode} portals...`}
                              className="w-full pl-7 pr-2.5 py-1 text-[11px] rounded border border-stone-200 dark:border-stone-700 bg-transparent"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
                          {filteredPortals.map((portal) => (
                            <button
                              key={portal.id}
                              type="button"
                              onClick={() => void handleScanSinglePortal(portal.feedUrl, portal)}
                              disabled={scanningPortal || scanningAllPortals}
                              className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                                portalUrlInput === portal.domain
                                  ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/30'
                                  : 'border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600 bg-white dark:bg-stone-950/40'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider">
                                <span className="text-rose-800 dark:text-rose-400">
                                  #{portal.rank}
                                </span>
                                <span className="text-stone-400 uppercase">{portal.defaultCategory}</span>
                              </div>
                              <p className="font-bold text-stone-950 dark:text-white truncate mt-0.5">
                                {portal.portalName}
                              </p>
                              <p className="text-[10px] text-stone-500 truncate">{portal.domain.replace(/^https?:\/\//, '')}</p>
                            </button>
                          ))}
                          {filteredPortals.length === 0 && (
                            <div className="col-span-full py-4 text-center text-[11px] text-stone-500">
                              No portals match "{portalSearch}".
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Article Editor Form */}
              <form
                onSubmit={handleSaveArticle}
                className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
                  <h3 className="font-serif text-lg font-bold">
                    {editingId ? 'Edit Article' : 'Compose New Article'}
                  </h3>
                  <button
                    type="submit"
                    disabled={savingArticle}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {savingArticle
                        ? 'Saving...'
                        : status === 'draft'
                        ? 'Save Draft'
                        : status === 'scheduled'
                        ? 'Schedule Article'
                        : 'Publish Article'}
                    </span>
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Article Headline..."
                  className="w-full px-3.5 py-2.5 text-base font-serif font-bold rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />

                <textarea
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Deck / Executive Summary..."
                  className="w-full px-3.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />

                <textarea
                  rows={10}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Full article body prose (separate paragraphs with blank lines)..."
                  className="w-full px-3.5 py-2.5 text-sm rounded border border-stone-300 dark:border-stone-700 bg-transparent leading-relaxed"
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Author / Reporter Name"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={authorDesignation}
                    onChange={(e) => setAuthorDesignation(e.target.value)}
                    placeholder="Designation"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={featuredImage}
                      onChange={(e) => setFeaturedImage(e.target.value)}
                      placeholder="Cover Image URL..."
                      className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleUploadAsset(e, 'image')}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleGenerateCover()}
                      disabled={generatingCover}
                      className="px-3 py-2 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer shrink-0"
                    >
                      {generatingCover ? 'Generating...' : 'Generate Cover'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="Optional Video URL (YouTube / MP4)..."
                      className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                    />
                    <label className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold">
                      Upload Video
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => void handleUploadAsset(e, 'video')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    placeholder="Image Caption"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={imageAlt}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder="SEO Image Alt Text (Auto-filled if blank)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={imagePhotographer}
                    onChange={(e) => setImagePhotographer(e.target.value)}
                    placeholder="Photographer Credit"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <select
                    value={affiliateId}
                    onChange={(e) => setAffiliateId(e.target.value)}
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                  >
                    <option value="">Auto-Match Affiliate Offer</option>
                    {affiliateLinks.map((af) => (
                      <option key={af.id} value={af.id}>
                        {af.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="Tags (comma-separated)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="SEO Title (Auto-optimized on save if empty)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={focusKeyword}
                    onChange={(e) => setFocusKeyword(e.target.value)}
                    placeholder="Focus Keyword (Auto-derived on save)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={geoPlacename}
                    onChange={(e) => setGeoPlacename(e.target.value)}
                    placeholder="Local SEO Location (e.g. Dhaka, Bangladesh)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                </div>

                <textarea
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="SEO Meta Description (120–160 chars, auto-generated from story on save if blank)..."
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />

                <div className="p-3.5 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs uppercase tracking-wider text-stone-700 dark:text-stone-200">
                        Automatic On-Page, Image & Local SEO Score: {liveSeoAudit.score}% ({liveSeoAudit.grade})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={optimizingSeo}
                      onClick={() => void handleAutoOptimizeSeo()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className={`w-3 h-3 ${optimizingSeo ? 'animate-spin' : ''}`} />
                      <span>{optimizingSeo ? 'Optimizing SEO...' : 'Auto-Fill Optimal SEO (AI)'}</span>
                    </button>
                  </div>
                  <div className="w-full h-1.5 rounded bg-stone-200 dark:bg-stone-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        liveSeoAudit.score >= 85
                          ? 'bg-emerald-600'
                          : liveSeoAudit.score >= 65
                            ? 'bg-amber-500'
                            : 'bg-rose-600'
                      }`}
                      style={{ width: `${liveSeoAudit.score}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                    {liveSeoAudit.checks.map((chk) => (
                      <div key={chk.key} className="flex items-center gap-1.5 text-stone-600 dark:text-stone-300">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            chk.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-400'
                          }`}
                        />
                        <span className="truncate">
                          {chk.label} ({chk.hint})
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Canonical & Hreflang Inspector */}
                  {(() => {
                    const previewId = editingId || 'new-article';
                    const previewSlug =
                      (editingId && allArticles.find((a) => a.id === editingId)?.slug) ||
                      buildArticleSlug(title.trim() || 'preview-headline', previewId);
                    const previewArticle: Partial<Article> = {
                      newsScope,
                      editionLang: newsScope === 'regional' ? editionLang : 'en',
                    };
                    const eligibleLangs = getEligibleLangCodesForArticle(previewArticle);
                    const primaryLang = eligibleLangs[0] || 'en';
                    const originNow =
                      typeof window !== 'undefined' ? window.location.origin : 'https://alamivo.com';
                    const canonicalPath = buildAbsoluteLocalizedUrl(
                      originNow,
                      `/article/${previewSlug}`,
                      primaryLang
                    );
                    const cleanCustom = canonicalOverride.trim();
                    const canonicalPreview = /^https?:\/\//i.test(cleanCustom)
                      ? cleanCustom
                      : canonicalPath;
                    return (
                      <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-1.5 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-stone-700 dark:text-stone-200">
                            Canonical &amp; Hreflang Inspector ({newsScope === 'regional' ? `Regional: ${editionLang.toUpperCase()}` : 'International: All 15 Languages'})
                          </span>
                          <span className="text-stone-500 font-mono truncate max-w-full">
                            Canonical: {canonicalPreview}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {eligibleLangs.map((code) => (
                            <span
                              key={code}
                              className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 font-mono text-[10px]"
                            >
                              hreflang={code} → {buildAbsoluteLocalizedUrl(originNow, `/article/${previewSlug}`, code)}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Editorial Distribution Scope, Language Edition & Canonical Control */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  <select
                    value={newsScope}
                    onChange={(e) => setNewsScope(e.target.value as 'international' | 'regional')}
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                  >
                    <option value="international">Scope: International (All 15 Languages)</option>
                    <option value="regional">Scope: Regional (Single Language Edition)</option>
                  </select>
                  {newsScope === 'regional' && (
                    <>
                      <select
                        value={editionLang}
                        onChange={(e) => setEditionLang(e.target.value as LanguageCode)}
                        className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                      >
                        {TOP_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            Edition: {l.englishName} ({l.code})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={targetCountry}
                        onChange={(e) => setTargetCountry(e.target.value)}
                        placeholder="Target Country (e.g. Italy, Brazil)"
                        className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                      />
                    </>
                  )}
                  <input
                    type="url"
                    value={canonicalOverride}
                    onChange={(e) => setCanonicalOverride(e.target.value)}
                    placeholder="Optional Custom Canonical URL (https://...)"
                    className={`px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent ${
                      newsScope === 'international' ? 'lg:col-span-3' : ''
                    }`}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'published' | 'draft' | 'scheduled')}
                    className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
                  >
                    <option value="published">Status: Published</option>
                    <option value="draft">Status: Draft</option>
                    <option value="scheduled">Status: Scheduled</option>
                  </select>
                  {status === 'scheduled' && (
                    <input
                      type="datetime-local"
                      value={scheduledAtLocal}
                      onChange={(e) => setScheduledAtLocal(e.target.value)}
                      required
                      className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-xs"
                    />
                  )}
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={isBreaking}
                      onChange={(e) => setIsBreaking(e.target.checked)}
                      className="accent-rose-800"
                    />
                    <span>Breaking Ticker Alert</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="accent-rose-800"
                    />
                    <span>Featured Lead</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={isTrending}
                      onChange={(e) => setIsTrending(e.target.checked)}
                      className="accent-rose-800"
                    />
                    <span>Trending</span>
                  </label>
                </div>
              </form>
            </div>
          )}

          {effectiveTab === 'breaking' && <AdminBreakingPanel />}
          {effectiveTab === 'reporters' && (
            <AdminReportersPanel
              onUseByline={(rep) => {
                setAuthorName(rep.name);
                setAuthorDesignation(rep.designation);
                setActiveTab('editor');
                showToast(`Selected ${rep.name} as byline`);
              }}
            />
          )}
          {effectiveTab === 'affiliates' && <AdminAffiliatesPanel />}
          {effectiveTab === 'categories' && <AdminCategoriesPanel />}
          {effectiveTab === 'sections' && <AdminSectionsPanel />}
          {effectiveTab === 'ads' && <AdminAdsPanel />}
          {effectiveTab === 'comments' && <AdminCommentsPanel />}
          {effectiveTab === 'epaper' && (
            <AdminEPaperPanel onEditArticle={loadArticleIntoEditor} />
          )}
          {effectiveTab === 'media' && (
            <AdminMediaPanel
              onUseImage={(url) => {
                setFeaturedImage(url);
                setActiveTab('editor');
                showToast('Selected image in Article Editor');
              }}
            />
          )}
          {effectiveTab === 'photocard' && (
            <AdminPhotocardStudioPanel onLaunchCard={onOpenNewsCardGenerator} />
          )}
          {effectiveTab === 'seo' && <AdminSeoPanel />}
          {effectiveTab === 'marketing' && <AdminMarketingPanel />}
          {effectiveTab === 'audit' && <AdminAuditPanel />}
          {effectiveTab === 'settings' && <AdminSettingsPanel />}
        </main>
      </div>
    </div>
  );
}

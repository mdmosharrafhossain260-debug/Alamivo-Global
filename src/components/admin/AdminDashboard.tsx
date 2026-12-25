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
  buildArticleSlug,
  buildAutoSeoForArticle,
  buildLocalizedPath,
  computeOnPageSeoAudit,
  getEligibleLangCodesForArticle,
  inferCountryCodeFromUrl,
  resolveEditionLangForCountry,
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
  STAFF_ROLE_LABELS_BN,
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
  { id: 'overview', label: 'ড্যাশবোর্ড সারসংক্ষেপ', icon: BarChart3 },
  { id: 'articles', label: 'সব সংবাদ', icon: FileText },
  { id: 'editor', label: 'সংবাদ লিখুন', icon: FileEdit },
  { id: 'breaking', label: 'সংবাদ অ্যালার্ট', icon: Radio },
  { id: 'reporters', label: 'প্রতিবেদক ও স্টাফ', icon: Users },
  { id: 'affiliates', label: 'অ্যাফিলিয়েট লিংক', icon: Link2 },
  { id: 'categories', label: 'বিভাগসমূহ', icon: FolderTree },
  { id: 'sections', label: 'হোমপেজ লেআউট', icon: LayoutGrid },
  { id: 'ads', label: 'বিজ্ঞাপন ব্যবস্থাপনা', icon: Megaphone },
  { id: 'comments', label: 'মন্তব্যসমূহ', icon: MessageSquare },
  { id: 'epaper', label: 'ই-পেপার সংস্করণ', icon: BookOpen },
  { id: 'media', label: 'মিডিয়া লাইব্রেরি', icon: ImageIcon },
  { id: 'photocard', label: 'ফটোকার্ড স্টুডিও', icon: Camera },
  { id: 'seo', label: 'জিএসসি ও এসইও', icon: Globe },
  { id: 'marketing', label: 'মার্কেটিং ও ট্রাফিক', icon: Sparkles },
  { id: 'audit', label: 'অডিট লগ', icon: Activity },
  { id: 'settings', label: 'সাইট সেটিংস', icon: Settings },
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
  const [portalSearch, setPortalSearch] = useState('');
  const [showAllPortals, setShowAllPortals] = useState(false);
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
        showToast('এআই পোস্ট এসইও, ছবির Alt ও লোকেশন তথ্য অপ্টিমাইজ হয়েছে');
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
    showToast('অন-পেজ, ইমেজ ও লোকাল এসইও তথ্য স্বয়ংক্রিয়ভাবে তৈরি হয়েছে');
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
      showToast('শিরোনাম ও সংবাদের মূল অংশ অবশ্যই দিতে হবে');
      return;
    }
    if (status === 'scheduled' && !scheduledAtLocal) {
      showToast('প্রকাশের নির্ধারিত তারিখ ও সময় নির্বাচন করুন');
      return;
    }
    const parsedScheduleIso =
      status === 'scheduled' && scheduledAtLocal ? new Date(scheduledAtLocal).toISOString() : undefined;
    if (status === 'scheduled' && (!parsedScheduleIso || Number.isNaN(Date.parse(parsedScheduleIso)))) {
      showToast('নির্ধারিত তারিখ বা সময় সঠিক নয়');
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
        newsScope: 'regional',
        editionLang: (() => {
          const cc = sourceCountryCode.trim() || inferCountryCodeFromUrl(sourceUrl.trim());
          return cc ? resolveEditionLangForCountry(cc) : newsScope === 'regional' ? editionLang : 'en';
        })(),
        targetCountry:
          targetCountry.trim() ||
          sourceCountry.trim() ||
          sourceCountryCode.trim() ||
          inferCountryCodeFromUrl(sourceUrl.trim()) ||
          undefined,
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
            ? 'সংবাদটি অনুমোদিত ও লাইভ প্রকাশিত হয়েছে'
            : action === 'reject'
            ? 'সংবাদটি বাতিল করে খসড়ায় রাখা হয়েছে'
            : 'সংবাদটি প্রকাশের জন্য নির্ধারিত হয়েছে'
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || 'সম্পাদনা কার্যক্রম ব্যর্থ হয়েছে');
      }
    } catch {
      showToast('সার্ভারের সাথে যোগাযোগ করা যায়নি');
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
          currentTitle: item.title,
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
              skipBlockingTranslation: true,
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
            newsScope: 'regional',
            editionLang:
              (d.editionLang as LanguageCode | undefined) ||
              resolveEditionLangForCountry(
                d.sourceCountryCode || item.countryCode || inferCountryCodeFromUrl(d.sourceUrl || item.link)
              ),
            nativeEditionLang: (d.nativeEditionLang as LanguageCode | undefined) || undefined,
            targetCountry:
              d.targetCountry ||
              d.sourceCountry ||
              d.sourceCountryCode ||
              item.countryCode ||
              inferCountryCodeFromUrl(d.sourceUrl || item.link) ||
              undefined,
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
          const saveResult = await saveArticle(newArt, d.translationsByLang);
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
            ? `${completed}টি নতুন সংবাদ লাইভ প্রকাশিত হয়েছে${skipped > 0 ? ` (${skipped}টি ডুপ্লিকেট বাদ)` : ''}`
            : `${completed}টি সংবাদ অনুমোদন তালিকায় সংরক্ষিত হয়েছে`
        );
      } else if (failed > 0) {
        showToast(`প্রকাশ ব্যর্থ হয়েছে (${lastErrorMsg || 'অ্যাডমিন লগইন ও নিয়ম যাচাই করুন'})`);
      } else if (skipped > 0) {
        showToast(`${skipped}টি আগে প্রকাশিত সংবাদ বাদ দেওয়া হয়েছে`);
      }
    },
    [categories, saveArticle, settings.aiAutoPublishEnabled, showToast]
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
        let res = await fetch('/api/news/scan-all', {
          method: 'POST',
          headers,
          body: JSON.stringify({ withinMinutes: 30 }),
        });
        if (!res.ok) return;
        let d = await res.json();
        let fresh: WireItem[] = (d.items || []).filter((w: WireItem) => !w.alreadyPublished);
        let usedWindow = 30;
        if (fresh.length === 0) {
          res = await fetch('/api/news/scan-all', {
            method: 'POST',
            headers,
            body: JSON.stringify({ withinMinutes: 180 }),
          });
          if (res.ok) {
            d = await res.json();
            fresh = (d.items || []).filter((w: WireItem) => !w.alreadyPublished);
            usedWindow = 180;
          }
        }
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
          setScanSummaryLabel(
            `${usedWindow} মিনিটের অটো সার্চে ${fresh.length}টি নতুন সংবাদ পাওয়া গেছে`
          );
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
      showToast('একটি ওয়েবসাইট লিংক লিখুন অথবা নিচের যেকোনো নিউজ পোর্টালে ক্লিক করুন');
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
            `${d.portalName || target}: গত ৩০ মিনিটে প্রকাশিত ${items.length}টি সংবাদ`
          );
          showToast(`${d.portalName || target} থেকে গত ৩০ মিনিটের ${items.length}টি সংবাদ পাওয়া গেছে`);
        } else {
          const latestNote =
            typeof d.latestMinutesAgo === 'number'
              ? ` (সর্বশেষ সংবাদ ছিল ${d.latestMinutesAgo} মিনিট আগে)`
              : d.error
              ? ` (${d.error})`
              : '';
          setScanSummaryLabel(
            `${d.portalName || target}: গত ৩০ মিনিটে ০টি সংবাদ${latestNote}`
          );
          showToast(`${d.portalName || target}-এ গত ৩০ মিনিটে কোনো সংবাদ পাওয়া যায়নি`);
        }
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `পোর্টাল স্ক্যান ব্যর্থ হয়েছে (${res.status})`);
      }
    } catch {
      showToast('লক্ষ্য ওয়েবসাইট স্ক্যান করা যায়নি');
    } finally {
      setScanningPortal(false);
    }
  };

  const handleScanAllPortals = async (countryCode?: string) => {
    setScanningAllPortals(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      let res = await fetch('/api/news/scan-all', {
        method: 'POST',
        headers,
        body: JSON.stringify({ withinMinutes: 30, countryCode }),
      });
      if (res.ok) {
        let d = await res.json();
        let items: WireItem[] = d.items || [];
        let windowUsed = 30;
        if (items.length === 0) {
          const retryRes = await fetch('/api/news/scan-all', {
            method: 'POST',
            headers,
            body: JSON.stringify({ withinMinutes: 180, countryCode }),
          });
          if (retryRes.ok) {
            const retryData = await retryRes.json();
            if ((retryData.items || []).length > 0) {
              d = retryData;
              items = retryData.items || [];
              windowUsed = 180;
            }
          }
        }
        setWireItems(items);
        const countryObj = countryCode
          ? HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === countryCode)
          : undefined;
        const scopeLabel = countryCode
          ? `${countryObj?.countryName || countryCode} শীর্ষ ${d.totalPortalsScanned || 20} নিউজ পোর্টাল`
          : `সব ${d.totalPortalsScanned || 2000} পোর্টাল (${d.totalCountries || HIGH_CPM_COUNTRY_GROUPS.length} দেশ)`;
        setScanSummaryLabel(
          `${scopeLabel}: গত ${windowUsed} মিনিটে প্রকাশিত ${items.length}টি সংবাদ`
        );
        showToast(
          `${d.totalPortalsScanned || 2000}টি পোর্টাল স্ক্যান করে গত ${windowUsed} মিনিটের ${items.length}টি সংবাদ পাওয়া গেছে`
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `সব পোর্টাল স্ক্যান ব্যর্থ হয়েছে (${res.status})`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      showToast(msg ? `স্ক্যান সম্পন্ন হয়নি: ${msg}` : 'সব পোর্টাল স্ক্যান সম্পন্ন করা যায়নি');
    } finally {
      setScanningAllPortals(false);
    }
  };

  const handleOneClickPublishAll = async () => {
    const candidates = wireItems.filter((w) => !w.alreadyPublished);
    const targets = candidates.length > 0 ? candidates : wireItems;
    if (targets.length === 0) {
      showToast('প্রথমে একটি পোর্টাল অথবা সব নিউজ পোর্টাল স্ক্যান করুন');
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
          showToast(`${targets.length}টি সংবাদ পুনর্লিখন ও লাইভ প্রকাশ হচ্ছে...`);
          await runServerlessBatchPublish(targets, true);
          return;
        }
        showToast(
          `${d.queuedCount || targets.length}টি সংবাদ সার্ভারে স্বয়ংক্রিয় পুনর্লিখন, ছবি ও প্রকাশের জন্য সারিতে যুক্ত হয়েছে`
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `ব্যাচ যুক্ত করতে ব্যর্থ (${res.status})`);
      }
    } catch {
      showToast('ব্যাকগ্রাউন্ড অটো-পাবলিশ চালু করা যায়নি');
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
            `৩০ মিনিটের অটো সার্চ: গত ৩০ মিনিটে ${fresh.length}টি নতুন সংবাদ পাওয়া গেছে`
          );
          setTogglingAutoSearch(false);
          showToast(
            fresh.length > 0
              ? `অটো সার্চ চালু — ${fresh.length}টি সংবাদ পাওয়া গেছে, শীর্ষ ${Math.min(5, fresh.length)}টি প্রকাশ হচ্ছে...`
              : 'অটো সার্চ চালু — এই মুহূর্তে গত ৩০ মিনিটে নতুন কোনো সংবাদ নেই'
          );
          if (fresh.length > 0) {
            await runServerlessBatchPublish(fresh.slice(0, 5), true);
          }
          return;
        }
        showToast(
          nextState
            ? '৩০ মিনিটের অটো সার্চ ও অটো পাবলিশ চালু হয়েছে'
            : '৩০ মিনিটের অটো সার্চ বন্ধ হয়েছে'
        );
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || `অটো সার্চ হালনাগাদ ব্যর্থ (${res.status})`);
      }
    } catch {
      showToast('অটো সার্চ সেটিংস হালনাগাদ করা যায়নি');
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
        const itemCountryCode = (
          d.sourceCountryCode ||
          item.countryCode ||
          inferCountryCodeFromUrl(d.sourceUrl || item.link) ||
          ''
        ).toUpperCase();
        const fallbackGroup = itemCountryCode
          ? HIGH_CPM_COUNTRY_GROUPS.find((g) => g.countryCode === itemCountryCode)
          : undefined;
        setSourceCountry(d.sourceCountry || fallbackGroup?.countryName || '');
        setSourceCountryCode(itemCountryCode || fallbackGroup?.countryCode || '');
        setNewsScope('regional');
        setEditionLang(
          (d.editionLang as LanguageCode | undefined) || resolveEditionLangForCountry(itemCountryCode)
        );
        setTargetCountry(d.targetCountry || d.sourceCountry || fallbackGroup?.countryName || itemCountryCode || '');
        setRewrittenTranslations(
          d.translationsByLang && typeof d.translationsByLang === 'object'
            ? (d.translationsByLang as Record<string, Record<string, unknown>>)
            : undefined
        );
        showToast('সংবাদটি সংশ্লিষ্ট দেশের ভাষায় মূল ছবিসহ তৈরি হয়েছে');
      }
    } catch {
      showToast('সংবাদ পুনর্লিখন ব্যর্থ হয়েছে');
    } finally {
      setRewritingId(null);
    }
  };

  const handleGenerateCover = async () => {
    if (!title.trim()) {
      showToast('কভার ছবি তৈরি করতে প্রথমে শিরোনাম লিখুন');
      return;
    }
    setGeneratingCover(true);
    try {
      const cat = categories.find((c) => c.id === categoryId)?.name || 'International';
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/generate-image', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: title.trim(), category: cat }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.url) {
          setFeaturedImage(d.url);
          showToast('নতুন কভার ছবি তৈরি হয়েছে');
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
      showToast(kind === 'video' ? 'ভিডিও আপলোড হয়েছে' : 'কভার ছবি আপলোড হয়েছে');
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
            পৃষ্ঠাটি পাওয়া যায়নি
          </h1>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            অনুরোধকৃত পৃষ্ঠাটি অ্যাক্সেস করা সম্ভব হয়নি অথবা এটি বিদ্যমান নেই।
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-rose-900 hover:bg-rose-800 text-white text-xs font-semibold rounded cursor-pointer"
          >
            ← মূল পাতায় ফিরে যান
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
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-white text-stone-900 border-r border-stone-200 flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white">
          <div className="relative shrink-0 w-full bg-white border-b border-stone-200 px-1 py-1.5">
            <div className="w-full flex items-center gap-1.5">
              <BrandMark size={44} variant="light" className="w-11 h-11 shrink-0" />
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <h1 className="w-full text-[36px] font-black text-stone-950 leading-[1.02] tracking-normal whitespace-nowrap text-center">
                  আলামিভো
                </h1>
                <p className="text-[9.5px] text-rose-700 font-bold leading-none mt-0.5 text-center whitespace-nowrap">
                  সম্পাদনা সিএমএস স্টুডিও
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden absolute top-1 right-1 p-1 rounded bg-white/90 text-stone-600 hover:text-stone-950"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 min-h-0 flex flex-col gap-0.5 overflow-y-auto px-2 py-1.5 bg-white">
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
                  className={`flex-1 min-h-[28px] max-h-[52px] w-full flex items-center gap-2.5 px-2.5 py-0.5 rounded font-extrabold text-[clamp(12px,1.85vh,15.5px)] leading-tight transition-colors cursor-pointer ${
                    active
                      ? 'bg-rose-800 text-white'
                      : 'text-stone-900 hover:bg-stone-100 hover:text-rose-800'
                  }`}
                >
                  <Icon className="w-[17px] h-[17px] shrink-0" />
                  <span className="truncate">{t.label}</span>
                  {t.id === 'articles' && (
                    <span
                      className={`ml-auto px-2 py-0.5 rounded font-mono text-[11px] font-extrabold tabular-nums shrink-0 ${
                        active ? 'bg-rose-950/60 text-white' : 'bg-stone-200 text-stone-900'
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

        <div className="shrink-0 px-2.5 py-2 bg-white border-t border-stone-200 space-y-1.5 text-[11px]">
          <div className="min-w-0">
            <p className="font-bold text-stone-950 truncate leading-tight">
              {isAdmin ? user?.displayName || 'প্রধান অ্যাডমিন' : staffUser?.name}
            </p>
            <p className="text-stone-500 truncate text-[10px] leading-tight">
              {isAdmin
                ? 'পূর্ণ অ্যাডমিন সিএমএস'
                : staffUser
                ? STAFF_ROLE_LABELS_BN[staffUser.role] || STAFF_ROLES[staffUser.role]?.label
                : 'স্টাফ সদস্য'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex-1 py-1 px-2 rounded bg-stone-900 hover:bg-stone-800 text-white font-semibold text-center cursor-pointer"
            >
              পোর্টাল
            </button>
            <button
              type="button"
              onClick={() => {
                if (isAdmin) void signOutUser();
                else staffLogout();
              }}
              className="inline-flex items-center gap-1 py-1 px-2.5 rounded bg-stone-100 border border-stone-300 text-stone-800 hover:bg-stone-200 font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট</span>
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
                {isAdmin ? 'পূর্ণ অ্যাডমিন সিএমএস' : 'লাইভ নিউজরুম সিএমএস'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 text-stone-700 dark:text-stone-200 font-semibold">
              <Users className="w-3.5 h-3.5 text-rose-800 dark:text-rose-400" />
              <span>ভিজিটর:</span>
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
                <span>নতুন সংবাদ</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1 px-3 py-1.5 border border-stone-300 dark:border-stone-700 rounded font-semibold cursor-pointer"
            >
              <span>লাইভ পোর্টাল দেখুন</span>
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
                    মোট সংবাদ: {Number(allArticles.length || 0).toLocaleString()}
                  </span>
                  <span className="text-stone-500">
                    ({allArticles.filter((a) => a.status === 'published').length} প্রকাশিত ·{' '}
                    {allArticles.filter((a) => a.status === 'draft').length} খসড়া
                    {filteredArticles.length !== allArticles.length
                      ? ` · প্রদর্শিত ${filteredArticles.length}`
                      : ''}
                    )
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-stone-100 dark:bg-stone-800 font-semibold text-stone-800 dark:text-stone-200">
                  <Users className="w-3.5 h-3.5 text-rose-800 dark:text-rose-400" />
                  <span>মোট ভিজিটর:</span>
                  <span className="font-mono tabular-nums font-bold">
                    {Number(totalVisitors || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ['all', `সব অবস্থা (${allArticles.length})`],
                      ['pending_review', `অনুমোদনের অপেক্ষায় (${pendingApprovalCount})`],
                      ['scheduled', `নির্ধারিত (${scheduledArticlesCount})`],
                      ['published', 'প্রকাশিত'],
                      ['draft', 'খসড়া'],
                      ['breaking', 'সংবাদ অ্যালার্ট'],
                      ['featured', 'ফিচার্ড'],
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
                    placeholder="শিরোনাম, উৎস সাইট বা দেশ খুঁজুন..."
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
                            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-[10px] font-bold">
                              পর্যালোচনার অপেক্ষায়
                            </span>
                          )}
                          {art.approvalStatus === 'rejected' && (
                            <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-900 dark:text-rose-300 text-[10px] font-bold">
                              বাতিল
                            </span>
                          )}
                          {art.status === 'scheduled' && (
                            <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300 text-[10px] font-bold">
                              নির্ধারিত
                              {art.scheduledAt && !Number.isNaN(Date.parse(art.scheduledAt))
                                ? ` (${new Date(art.scheduledAt).toLocaleString()})`
                                : ''}
                            </span>
                          )}
                          {art.newsScope === 'regional' && (
                            <span className="px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 text-[10px] font-bold">
                              আঞ্চলিক ({art.editionLang || 'en'})
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-rose-900 dark:text-rose-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <span>
                            উৎস ওয়েবসাইট: <strong>{srcMeta.websiteName}</strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            পোর্টালের দেশ: <strong>{srcMeta.countryLabel}</strong>
                          </span>
                        </p>
                        <p className="text-stone-500 mt-0.5">
                          {art.categoryName} · {art.authorName} · {Number(art.viewCount || 0).toLocaleString()} ভিউ ·{' '}
                          <span className="font-mono">
                            {art.status === 'published' ? 'প্রকাশিত' : art.status === 'draft' ? 'খসড়া' : 'নির্ধারিত'}
                          </span>
                          {art.isBreaking ? ' · সংবাদ অ্যালার্ট' : ''}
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
                          {approvingId === art.id ? 'অনুমোদন হচ্ছে...' : 'অনুমোদন ও প্রকাশ'}
                        </button>
                      )}
                      {art.approvalStatus === 'pending_review' && (
                        <button
                          type="button"
                          disabled={approvingId === art.id}
                          onClick={() => void handleApproveAction(art, 'reject')}
                          className="px-2.5 py-1 rounded border border-rose-700 text-rose-700 dark:text-rose-400 font-semibold cursor-pointer disabled:opacity-60"
                        >
                          বাতিল
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void saveArticle({ ...art, isBreaking: !art.isBreaking })
                        }
                        className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 cursor-pointer"
                      >
                        {art.isBreaking ? 'অ্যালার্ট সরান' : 'অ্যালার্ট চালু'}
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
                        {art.status === 'published' ? 'খসড়া করুন' : 'প্রকাশ করুন'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenNewsCardGenerator(art)}
                        className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
                      >
                        কার্ড
                      </button>
                      <button
                        type="button"
                        onClick={() => loadArticleIntoEditor(art)}
                        className="px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer"
                      >
                        সম্পাদনা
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
                          নিশ্চিত মুছুন
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(art.id)}
                          className="p-1.5 text-rose-700 cursor-pointer"
                          title="সংবাদ মুছুন"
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
                      গ্লোবাল পোর্টাল নিউজ স্ক্যানার (গত ৩০ মিনিট) ও অটো-পাবলিশার
                    </h3>
                    <p className="text-stone-500">
                      যেকোনো ওয়েবসাইট লিংক খুঁজুন বা নিচের নিউজ পোর্টাল থেকে গত ৩০ মিনিটের সংবাদ স্ক্যান করে সেই দেশের ভাষাতেই পুনর্লিখন, ছবি যুক্ত ও প্রকাশ করুন।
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
                      placeholder="ওয়েবসাইট লিংক লিখুন (যেমন: bbc.com/news, nytimes.com)..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={scanningPortal || scanningAllPortals}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold rounded cursor-pointer disabled:opacity-60"
                  >
                    <Search className={`w-3.5 h-3.5 ${scanningPortal ? 'animate-pulse' : ''}`} />
                    <span>{scanningPortal ? 'স্ক্যান হচ্ছে...' : 'খুঁজুন (৩০ মি.)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleScanAllPortals()}
                    disabled={scanningAllPortals || scanningPortal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${scanningAllPortals ? 'animate-spin' : ''}`} />
                    <span>{scanningAllPortals ? 'সব পোর্টাল স্ক্যান হচ্ছে...' : 'সব নিউজ পোর্টাল (৩০ মি.)'}</span>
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
                    title="চালু থাকলে প্রতি ৩০ মিনিটে স্বয়ংক্রিয়ভাবে নতুন সংবাদ খুঁজে প্রকাশ হবে"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      অটো সার্চ (৩০ মি.): {autoStatus.autoSearchEnabled ? 'চালু' : 'বন্ধ'}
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
                    title="সরাসরি অটো-পাবলিশ অথবা অনুমোদন কিউ নির্বাচন করুন"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      এআই মোড: {settings.aiAutoPublishEnabled ? 'সরাসরি অটো-পাবলিশ' : 'অনুমোদন কিউ চালু'}
                    </span>
                  </button>
                </form>

                {/* Live 30-Min Scan Results directly below search bar */}
                {(scanSummaryLabel || wireItems.length > 0) && (
                  <div className="p-4 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-stone-950 dark:text-white">
                          {scanSummaryLabel || `${wireItems.length}টি সাম্প্রতিক সংবাদ পাওয়া গেছে`}
                        </p>
                        {autoStatus.autoSearchEnabled && autoStatus.nextAutoScanAt && (
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                            ৩০ মিনিটের অটো সার্চ চালু · পরবর্তী স্ক্যান{' '}
                            {formatCountdown(autoStatus.nextAutoScanAt, adminClockMs) || 'শীঘ্রই'} (সময়:{' '}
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
                              ? 'সারিতে যুক্ত হচ্ছে...'
                              : `এক ক্লিকে সব পুনর্লিখন ও প্রকাশ (${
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
                                  {typeof liveMinsAgo === 'number' ? ` · ${liveMinsAgo} মিনিট আগে` : ''}
                                  {w.alreadyPublished ? ' · আগে প্রকাশিত' : ''}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRewriteWire(w)}
                              disabled={rewritingId === w.id}
                              className="px-3 py-1.5 bg-rose-900 text-white font-semibold rounded shrink-0 cursor-pointer"
                            >
                              {rewritingId === w.id ? 'তৈরি হচ্ছে...' : 'খসড়ায় আনুন'}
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
                            ? `সার্ভার অটো-পাবলিশ হচ্ছে: ${autoStatus.batchCompleted}/${autoStatus.batchTotal} সম্পন্ন (${autoStatus.queueRemaining}টি বাকি)`
                            : autoStatus.isAutoScanning
                            ? 'সার্ভার অটো-সার্চ নিউজ পোর্টাল স্ক্যান করছে...'
                            : `অটো-পাবলিশার প্রস্তুত · মোট ${autoStatus.totalAutoPublished}টি সংবাদ স্বয়ংক্রিয়ভাবে প্রকাশিত`}
                        </span>
                      </div>
                      <span className="text-[11px] text-emerald-800 dark:text-emerald-400 font-medium">
                        সার্ভারে চলমান — ড্যাশবোর্ড বন্ধ করলেও কাজ চলবে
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
                            এখন পুনর্লিখন ও ছবি তৈরি হচ্ছে: {autoStatus.currentTitle}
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

                {/* Flat News Portals List (No Country Selector) */}
                {(() => {
                  const allPortals = HIGH_CPM_COUNTRY_GROUPS.flatMap((g) => g.portals);
                  const normalizedPortalQ = portalSearch.trim().toLowerCase();
                  const filteredPortals = normalizedPortalQ
                    ? allPortals.filter(
                        (p) =>
                          p.portalName.toLowerCase().includes(normalizedPortalQ) ||
                          p.domain.toLowerCase().includes(normalizedPortalQ) ||
                          p.defaultCategory.toLowerCase().includes(normalizedPortalQ)
                      )
                    : allPortals;
                  const visiblePortals =
                    normalizedPortalQ || showAllPortals
                      ? filteredPortals
                      : filteredPortals.slice(0, 120);

                  return (
                    <div className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300">
                          নিউজ পোর্টাল তালিকা ({Number(allPortals.length || 0).toLocaleString()}টি) — গত ৩০ মিনিটের সংবাদ স্ক্যান করতে ক্লিক করুন
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleScanAllPortals()}
                          disabled={scanningPortal || scanningAllPortals}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold text-[11px] cursor-pointer disabled:opacity-60"
                        >
                          <Search className="w-3 h-3" />
                          <span>সব পোর্টাল স্ক্যান করুন</span>
                        </button>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={portalSearch}
                          onChange={(e) => setPortalSearch(e.target.value)}
                          placeholder="নাম, ডোমেইন বা বিভাগ দিয়ে নিউজ পোর্টাল খুঁজুন..."
                          className="w-full pl-8 pr-3 py-1.5 text-[11px] rounded border border-stone-200 dark:border-stone-700 bg-transparent"
                        />
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[420px] overflow-y-auto pr-1">
                        {visiblePortals.map((portal, idx) => (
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
                                #{idx + 1}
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
                            "{portalSearch}" দিয়ে কোনো পোর্টাল পাওয়া যায়নি।
                          </div>
                        )}
                      </div>

                      {!normalizedPortalQ && filteredPortals.length > visiblePortals.length && (
                        <div className="flex justify-center pt-1">
                          <button
                            type="button"
                            onClick={() => setShowAllPortals(true)}
                            className="px-3 py-1 rounded border border-stone-300 dark:border-stone-700 text-[11px] font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                          >
                            সব {Number(filteredPortals.length).toLocaleString()}টি পোর্টাল দেখুন
                          </button>
                        </div>
                      )}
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
                    {editingId ? 'সংবাদ সম্পাদনা করুন' : 'নতুন সংবাদ লিখুন'}
                  </h3>
                  <button
                    type="submit"
                    disabled={savingArticle}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>
                      {savingArticle
                        ? 'সংরক্ষণ হচ্ছে...'
                        : status === 'draft'
                        ? 'খসড়া সংরক্ষণ করুন'
                        : status === 'scheduled'
                        ? 'নির্ধারণ করুন'
                        : 'সংবাদ প্রকাশ করুন'}
                    </span>
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="সংবাদের শিরোনাম..."
                  className="w-full px-3.5 py-2.5 text-base font-serif font-bold rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />

                <textarea
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="সংক্ষিপ্ত সারসংক্ষেপ..."
                  className="w-full px-3.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />

                <textarea
                  rows={10}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="সংবাদের পূর্ণ বিবরণ (অনুচ্ছেদ আলাদা করতে ফাঁকা লাইন দিন)..."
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
                    placeholder="লেখক / প্রতিবেদকের নাম"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={authorDesignation}
                    onChange={(e) => setAuthorDesignation(e.target.value)}
                    placeholder="পদবি"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={featuredImage}
                      onChange={(e) => setFeaturedImage(e.target.value)}
                      placeholder="কভার ছবির লিংক..."
                      className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold">
                      <Upload className="w-3.5 h-3.5" />
                      <span>আপলোড</span>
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
                      {generatingCover ? 'তৈরি হচ্ছে...' : 'কভার তৈরি করুন'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="ঐচ্ছিক ভিডিও লিংক (YouTube / MP4)..."
                      className="flex-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                    />
                    <label className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 cursor-pointer font-semibold">
                      ভিডিও আপলোড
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
                    placeholder="ছবির ক্যাপশন"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={imageAlt}
                    onChange={(e) => setImageAlt(e.target.value)}
                    placeholder="এসইও ইমেজ Alt লেখা"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={imagePhotographer}
                    onChange={(e) => setImagePhotographer(e.target.value)}
                    placeholder="আলোকচিত্রীর নাম"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <select
                    value={affiliateId}
                    onChange={(e) => setAffiliateId(e.target.value)}
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                  >
                    <option value="">স্বয়ংক্রিয় অ্যাফিলিয়েট অফার</option>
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
                    placeholder="ট্যাগ (কমা দিয়ে আলাদা করুন)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="এসইও শিরোনাম (ফাঁকা রাখলে স্বয়ংক্রিয়)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={focusKeyword}
                    onChange={(e) => setFocusKeyword(e.target.value)}
                    placeholder="ফোকাস কিওয়ার্ড"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                  <input
                    type="text"
                    value={geoPlacename}
                    onChange={(e) => setGeoPlacename(e.target.value)}
                    placeholder="লোকাল এসইও স্থান (যেমন: ঢাকা, বাংলাদেশ)"
                    className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                  />
                </div>

                <textarea
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="এসইও মেটা বিবরণ (১২০–১৬০ অক্ষর, ফাঁকা রাখলে স্বয়ংক্রিয় তৈরি হবে)..."
                  className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />

                <div className="p-3.5 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs tracking-wider text-stone-700 dark:text-stone-200">
                        স্বয়ংক্রিয় অন-পেজ, ইমেজ ও লোকাল এসইও স্কোর: {liveSeoAudit.score}% ({liveSeoAudit.grade})
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={optimizingSeo}
                      onClick={() => void handleAutoOptimizeSeo()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className={`w-3 h-3 ${optimizingSeo ? 'animate-spin' : ''}`} />
                      <span>{optimizingSeo ? 'এসইও তৈরি হচ্ছে...' : 'স্বয়ংক্রিয় এসইও পূরণ করুন (এআই)'}</span>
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
                    const canonicalPath = buildLocalizedPath(`/article/${previewSlug}`, primaryLang);
                    const cleanCustom = canonicalOverride.trim();
                    const canonicalPreview = /^https?:\/\//i.test(cleanCustom)
                      ? cleanCustom
                      : `${typeof window !== 'undefined' ? window.location.origin : ''}${canonicalPath}`;
                    return (
                      <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-1.5 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-stone-700 dark:text-stone-200">
                            ক্যানোনিকাল ও Hreflang ({newsScope === 'regional' ? `আঞ্চলিক: ${editionLang.toUpperCase()}` : 'আন্তর্জাতিক: সব ৩২টি ভাষা'})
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
                              hreflang={code} → {buildLocalizedPath(`/article/${previewSlug}`, code)}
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
                    <option value="international">পরিসর: আন্তর্জাতিক (সব ৩২ ভাষা)</option>
                    <option value="regional">পরিসর: আঞ্চলিক (নির্দিষ্ট ভাষা)</option>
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
                            সংস্করণ: {l.nativeName} ({l.code})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={targetCountry}
                        onChange={(e) => setTargetCountry(e.target.value)}
                        placeholder="লক্ষ্য দেশ (যেমন: বাংলাদেশ, ভারত)"
                        className="px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                      />
                    </>
                  )}
                  <input
                    type="url"
                    value={canonicalOverride}
                    onChange={(e) => setCanonicalOverride(e.target.value)}
                    placeholder="ঐচ্ছিক কাস্টম ক্যানোনিকাল লিংক (https://...)"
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
                    <option value="published">অবস্থা: প্রকাশিত</option>
                    <option value="draft">অবস্থা: খসড়া</option>
                    <option value="scheduled">অবস্থা: নির্ধারিত</option>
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
                    <span>ব্রেকিং টিকার অ্যালার্ট</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="accent-rose-800"
                    />
                    <span>ফিচার্ড প্রধান সংবাদ</span>
                  </label>
                  <label className="flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={isTrending}
                      onChange={(e) => setIsTrending(e.target.checked)}
                      className="accent-rose-800"
                    />
                    <span>ট্রেন্ডিং</span>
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
                showToast(`${rep.name}-কে বাইলাইন হিসেবে নির্বাচন করা হয়েছে`);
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
                showToast('সংবাদ এডিটরে ছবিটি নির্বাচন করা হয়েছে');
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

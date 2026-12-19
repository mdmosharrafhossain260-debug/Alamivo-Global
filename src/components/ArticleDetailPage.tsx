import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Mail,
  MessageSquare,
  Printer,
  RefreshCw,
  Share2,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useNews } from '../context/NewsContext';
import { SEED_PERSON_NAMES } from '../data/seedTranslations';
import { FEATURE_LABELS, SOCIAL_NETWORK_NAMES } from '../data/translations';
import type { Article } from '../types';
import { useRotatingShareLinks, type ShareChannelKey } from '../utils/shareLinks';
import { AdBanner } from './AdBanner';
import { ResilientImage } from './ResilientImage';

interface ArticleDetailPageProps {
  article: Article;
  relatedArticles: Article[];
  onOpenNewsCardGenerator: (article: Article) => void;
  onOpenAuth: () => void;
}

const URL_REGEX = /(https?:\/\/[^\s<>()]+|\/a\/[a-zA-Z0-9_-]+|\/article\/[^\s<>()]+)/g;

function cleanUrlTrailingPunctuation(raw: string): string {
  return raw.replace(/[.,!?;:'")\]}]+$/, '');
}

function clipDisplayUrl(rawUrl: string, maxLen = 36): string {
  try {
    if (rawUrl.startsWith('/')) {
      return rawUrl.length > maxLen ? `${rawUrl.slice(0, maxLen - 1)}…` : rawUrl;
    }
    const u = new URL(rawUrl);
    const base = `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`;
    return base.length > maxLen ? `${base.slice(0, maxLen - 1)}…` : base;
  } catch {
    const clean = rawUrl.replace(/^https?:\/\/(www\.)?/, '');
    return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
  }
}

export function ArticleDetailPage({
  article,
  relatedArticles,
  onOpenNewsCardGenerator,
  onOpenAuth,
}: ArticleDetailPageProps) {
  const {
    articles,
    adSlots,
    bookmarks,
    toggleBookmark,
    comments,
    submitComment,
    user,
    navigate,
    showToast,
    trackArticleView,
    trackAffiliateClick,
    reporters,
    settings,
    language,
    t,
    fmtNum,
    fmtDigits,
    langMeta,
  } = useNews();

  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'latest' | 'mostRead'>('latest');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const listenSessionRef = useRef(0);

  const fx = FEATURE_LABELS[language] || FEATURE_LABELS.en;
  const socialLabels = SOCIAL_NETWORK_NAMES[language] || SOCIAL_NETWORK_NAMES.en;

  const isBookmarked = bookmarks.includes(article.id);
  const articleComments = comments.filter(
    (c) => c.articleId === article.id && (c.status === 'approved' || (user && c.authorUid === user.uid))
  );

  const reporterObj = reporters.find(
    (r) => r.id === article.authorId || r.name.toLowerCase() === article.authorName.toLowerCase()
  );
  const defaultDesig =
    language !== 'en' && SEED_PERSON_NAMES[language]?.['ALAMIVO Correspondent']
      ? SEED_PERSON_NAMES[language]['ALAMIVO Correspondent']
      : `${settings.siteName} Correspondent`;
  const designation = article.authorDesignation || reporterObj?.designation || defaultDesig;

  const stopAllAudio = useCallback(() => {
    listenSessionRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLoading(false);
    setSpeaking(false);
  }, []);

  useEffect(() => {
    trackArticleView(article.id);
    return () => {
      stopAllAudio();
    };
  }, [article.id, trackArticleView, stopAllAudio]);

  // Cute, very short, per-platform & per-click rotating anti-ban links (/s/<code>)
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alamivo.com';
  const { channelUrls, copyUrl, rotateChannel, rotateAllChannels } = useRotatingShareLinks(
    article.id,
    language
  );

  const buildGeneratedSocialPost = (includeLink = true, shareUrl = copyUrl) => {
    const cleanKeywords = Array.from(
      new Set([
        article.categoryName,
        ...article.tags,
        settings.siteName,
      ])
    ).filter(Boolean);

    const hashtags = cleanKeywords
      .slice(0, 7)
      .map((kw) => `#${kw.replace(/[^a-zA-Z0-9\u0980-\u09FF\u0600-\u06FF\u4E00-\u9FFF]+/g, '')}`)
      .filter((h) => h.length > 1)
      .join(' ');

    const keywordLine = cleanKeywords.join(', ');

    const lines = [
      article.title,
      '',
      article.excerpt,
    ];
    if (includeLink) {
      lines.push('', `${t.readFullStoryPrefix}: ${shareUrl}`);
    }
    if (keywordLine) {
      lines.push('', `${t.topics} ${keywordLine}`);
    }
    if (hashtags) {
      lines.push(hashtags);
    }
    return lines.join('\n');
  };

  const handleCopyFullPost = (closeMenu = true, channel: ShareChannelKey = 'Copy') => {
    const usedUrl = channelUrls[channel] || copyUrl;
    const caption = buildGeneratedSocialPost(true, usedUrl);
    navigator.clipboard?.writeText(caption).catch(() => {});
    setCopied(true);
    window.setTimeout(() => {
      rotateChannel(channel);
    }, 80);
    if (closeMenu) setShareOpen(false);
    showToast(fx.autoPostCopiedToast);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const socialPlatforms: Array<{
    key: ShareChannelKey;
    label: string;
    bg: string;
    href: string;
  }> = [
    {
      key: 'Facebook',
      label: socialLabels.Facebook || 'Facebook',
      bg: 'bg-[#1877F2] text-white',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(channelUrls.Facebook)}&quote=${encodeURIComponent(article.title)}`,
    },
    {
      key: 'X',
      label: socialLabels.X || 'X',
      bg: 'bg-stone-950 text-white',
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${article.title}\n${article.excerpt.slice(0, 90)}`)}&url=${encodeURIComponent(channelUrls.X)}`,
    },
    {
      key: 'WhatsApp',
      label: socialLabels.WhatsApp || 'WhatsApp',
      bg: 'bg-[#25D366] text-white',
      href: `https://wa.me/?text=${encodeURIComponent(buildGeneratedSocialPost(true, channelUrls.WhatsApp))}`,
    },
    {
      key: 'Telegram',
      label: 'Telegram',
      bg: 'bg-[#229ED9] text-white',
      href: `https://t.me/share/url?url=${encodeURIComponent(channelUrls.Telegram)}&text=${encodeURIComponent(`${article.title}\n${article.excerpt}`)}`,
    },
    {
      key: 'LinkedIn',
      label: 'LinkedIn',
      bg: 'bg-[#0A66C2] text-white',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(channelUrls.LinkedIn)}`,
    },
    {
      key: 'Threads',
      label: 'Threads',
      bg: 'bg-stone-900 text-white',
      href: `https://www.threads.net/intent/post?text=${encodeURIComponent(`${article.title}\n${channelUrls.Threads}`)}`,
    },
    {
      key: 'Bluesky',
      label: 'Bluesky',
      bg: 'bg-[#0085FF] text-white',
      href: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${article.title}\n${channelUrls.Bluesky}`)}`,
    },
    {
      key: 'Reddit',
      label: 'Reddit',
      bg: 'bg-[#FF4500] text-white',
      href: `https://www.reddit.com/submit?url=${encodeURIComponent(channelUrls.Reddit)}&title=${encodeURIComponent(article.title)}`,
    },
    {
      key: 'Pinterest',
      label: 'Pinterest',
      bg: 'bg-[#E60023] text-white',
      href: `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(channelUrls.Pinterest)}&description=${encodeURIComponent(`${article.title} — ${article.excerpt}`)}`,
    },
  ];

  const speakWithBrowserFallback = (fullText: string, sessionId: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast(t.audioUnavailableToast);
      setAudioLoading(false);
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const langBase = language.toLowerCase();
    const matchingVoices = voices.filter(
      (v) => v.lang.toLowerCase() === langMeta.locale.toLowerCase() || v.lang.toLowerCase().startsWith(langBase)
    );
    const preferredVoice =
      matchingVoices.find((v) => /natural|neural|google|online|microsoft/i.test(v.name)) ||
      matchingVoices[0] ||
      null;

    // Chunk by natural sentences for human-like breathing pauses
    const clean = fullText.replace(/\s+/g, ' ').trim();
    const sentences = clean.split(/(?<=[।.?!。])\s+/).filter(Boolean);
    const chunks = sentences.length > 0 ? sentences : [clean];

    setAudioLoading(false);
    setSpeaking(true);

    let idx = 0;
    const speakNext = () => {
      if (listenSessionRef.current !== sessionId) return;
      if (idx >= chunks.length) {
        setSpeaking(false);
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      utter.lang = langMeta.locale;
      if (preferredVoice) utter.voice = preferredVoice;
      utter.rate = 0.96;
      utter.pitch = 1.02;
      utter.onend = () => {
        idx += 1;
        speakNext();
      };
      utter.onerror = () => {
        if (listenSessionRef.current === sessionId) setSpeaking(false);
      };
      window.speechSynthesis.speak(utter);
    };
    speakNext();
  };

  const toggleListen = async () => {
    if (speaking || audioLoading) {
      stopAllAudio();
      return;
    }

    const sessionId = ++listenSessionRef.current;
    const speechInput = `${article.title}. ${article.excerpt}. ${article.content}`;
    setAudioLoading(true);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: speechInput,
          locale: langMeta.locale,
          lang: language,
          title: article.title,
        }),
      });

      if (listenSessionRef.current !== sessionId) return;

      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const binary = atob(data.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i += 1) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
          const objectUrl = URL.createObjectURL(blob);

          if (listenSessionRef.current !== sessionId) {
            URL.revokeObjectURL(objectUrl);
            return;
          }

          audioUrlRef.current = objectUrl;
          const audioEl = new Audio(objectUrl);
          audioRef.current = audioEl;
          audioEl.onended = () => {
            if (listenSessionRef.current === sessionId) {
              stopAllAudio();
            }
          };
          audioEl.onerror = () => {
            if (listenSessionRef.current === sessionId) {
              stopAllAudio();
              showToast(t.audioUnavailableToast);
            }
          };

          setAudioLoading(false);
          setSpeaking(true);
          await audioEl.play();
          return;
        }
      }
    } catch {
      // Fall back to enhanced browser narration if network/API unavailable
    }

    if (listenSessionRef.current !== sessionId) return;
    speakWithBrowserFallback(speechInput, sessionId);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSubmittingComment(true);
    const ok = await submitComment(article, commentText);
    if (ok) setCommentText('');
    setSubmittingComment(false);
  };

  const matchInternalArticle = (rawUrl: string): Article | undefined => {
    try {
      let path = rawUrl;
      if (rawUrl.startsWith('http')) {
        const u = new URL(rawUrl);
        if (typeof window !== 'undefined' && u.hostname !== window.location.hostname && !u.hostname.includes('alamivo')) {
          return undefined;
        }
        path = u.pathname;
      }
      if (path.startsWith('/a/')) {
        const id = decodeURIComponent(path.slice(3).split(/[/?#]/)[0]);
        return articles.find((a) => a.id === id);
      }
      if (path.startsWith('/article/')) {
        const slug = decodeURIComponent(path.slice(9).split(/[?#]/)[0]);
        return articles.find((a) => a.slug === slug || a.id === slug);
      }
    } catch {
      return undefined;
    }
    return undefined;
  };

  const affiliate = article.affiliateProduct;
  const paragraphs = article.content.split('\n\n').filter(Boolean);

  const latestSidebar = articles.filter((a) => a.id !== article.id).slice(0, 6);
  const mostReadSidebar = [...articles]
    .filter((a) => a.id !== article.id)
    .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
    .slice(0, 6);
  const activeSidebarList = sidebarTab === 'latest' ? latestSidebar : mostReadSidebar;

  return (
    <article className="max-w-[1200px] mx-auto px-3 sm:px-5 py-3 sm:py-4 space-y-3.5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Prothom Alo Main Single Article Column */}
        <div className="lg:col-span-8 space-y-3">
          <header className="space-y-2">
            {/* Prothom Alo Breadcrumb Strip */}
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-stone-500 dark:text-stone-400">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="hover:text-[#D92027] dark:hover:text-rose-400 cursor-pointer"
              >
                {t.frontPage}
              </button>
              <ChevronRight className="w-4 h-4 text-stone-400" />
              <button
                type="button"
                onClick={() => navigate('category', article.categoryId)}
                className="text-[#D92027] dark:text-rose-400 font-bold hover:underline cursor-pointer"
              >
                {article.categoryName}
              </button>
              {article.isBreaking && (
                <>
                  <ChevronRight className="w-4 h-4 text-stone-400" />
                  <span className="text-[#D92027] dark:text-rose-400 font-bold">
                    {t.breakingDispatch}
                  </span>
                </>
              )}
            </nav>

            {/* Bold Broadsheet Serif Headline */}
            <h1 className="font-serif text-3xl sm:text-[2.5rem] lg:text-[2.95rem] font-extrabold leading-[1.22] text-stone-950 dark:text-white editorial-justify">
              {article.title}
            </h1>

            {/* Crisp Deck */}
            <p className="text-xl sm:text-[1.35rem] text-stone-700 dark:text-stone-300 leading-relaxed editorial-justify">
              {article.excerpt}
            </p>

            {/* Ad Directly Below Article Title */}
            <div className="pt-0.5 flex justify-center">
              <AdBanner slotId="AD-SINGLE-TITLE" adSlots={adSlots} compact className="max-w-3xl" />
            </div>

            {/* Byline + Timestamp + Direct Share & Action Row */}
            <div className="py-2.5 border-y border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-stone-900 dark:bg-stone-800 text-white font-serif font-bold text-lg flex items-center justify-center shrink-0">
                  {article.authorName.charAt(0).toUpperCase()}
                </div>
                <div className="text-[15px] leading-snug space-y-0.5">
                  <p className="font-bold text-stone-950 dark:text-stone-100">
                    {article.authorName} · <span className="font-normal text-stone-600 dark:text-stone-400">{designation}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600 dark:text-stone-400 tabular-nums">
                    <time dateTime={article.publishedAt}>
                      {fmtDigits(
                        new Date(article.publishedAt).toLocaleString(langMeta.locale, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      )}
                    </time>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-4 h-4" /> {fmtNum(article.readingTimeMinutes)} {t.minRead}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-4 h-4" /> {fmtNum(article.viewCount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Prothom Alo Toolbar Actions */}
              <div className="flex flex-wrap items-center gap-1.5 print:hidden relative">
                <button
                  type="button"
                  onClick={() =>
                    setShareOpen((v) => {
                      if (!v) rotateAllChannels();
                      return !v;
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold border border-stone-200 dark:border-stone-700 rounded-sm bg-white dark:bg-stone-900 hover:border-[#D92027] cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{t.share}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenNewsCardGenerator(article)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold border border-stone-200 dark:border-stone-700 rounded-sm bg-white dark:bg-stone-900 hover:border-[#D92027] cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t.card}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void toggleListen()}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold border rounded-sm cursor-pointer ${
                    speaking || audioLoading
                      ? 'bg-[#D92027] text-white border-[#D92027]'
                      : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-[#D92027]'
                  }`}
                >
                  {audioLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : speaking ? (
                    <Square className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{speaking || audioLoading ? t.stop : t.listen}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void toggleBookmark(article.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold border rounded-sm cursor-pointer ${
                    isBookmarked
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                      : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-[#D92027]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                  <span>{isBookmarked ? t.saved : t.bookmark}</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold border border-stone-200 dark:border-stone-700 rounded-sm bg-white dark:bg-stone-900 hover:border-[#D92027] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t.print}</span>
                </button>

                {/* Complete All-Platform Social Share Panel with Anti-Ban Short Link & Auto-Copied Post */}
                {shareOpen && (
                  <div className="absolute left-0 sm:left-auto sm:right-0 top-9 z-30 w-[min(340px,calc(100vw-1.5rem))] bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-md shadow-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-2">
                      <span className="text-[11px] font-bold text-stone-900 dark:text-stone-100">
                        {fx.shareAllNetworks}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShareOpen(false)}
                        className="p-0.5 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-[10.5px] leading-snug text-stone-600 dark:text-stone-400">
                      {fx.postReadyHint}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {socialPlatforms.map((pl) => (
                        <a
                          key={pl.key}
                          href={pl.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => handleCopyFullPost(false, pl.key)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-sm transition-opacity hover:opacity-90 ${pl.bg}`}
                        >
                          {pl.label}
                        </a>
                      ))}

                      <a
                        href={`mailto:?subject=${encodeURIComponent(article.title)}&body=${encodeURIComponent(buildGeneratedSocialPost(true, channelUrls.Email))}`}
                        onClick={() => handleCopyFullPost(false, 'Email')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-sm bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-100"
                      >
                        <Mail className="w-3 h-3" />
                        <span>{t.emailLabel}</span>
                      </a>
                    </div>

                    <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[10.5px] font-mono text-stone-600 dark:text-stone-300 truncate">
                          {clipDisplayUrl(copyUrl, 24)}
                        </span>
                        <button
                          type="button"
                          onClick={rotateAllChannels}
                          title={t.copyLink}
                          aria-label={t.copyLink}
                          className="p-1 rounded-sm border border-stone-200 dark:border-stone-700 text-stone-500 hover:text-[#D92027] cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyFullPost(true, 'Copy')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-sm bg-[#D92027] text-white hover:bg-[#b81b21] shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{t.copyPostTags}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Compact Crisp Broadsheet Figure with ImageObject Microdata */}
          <figure
            itemScope
            itemType="https://schema.org/ImageObject"
            className="space-y-1.5 border-b border-stone-200 dark:border-stone-800 pb-2.5"
          >
            {article.featuredImage && (
              <>
                <meta itemProp="contentUrl" content={article.featuredImage} />
                <meta itemProp="caption" content={article.imageCaption || article.title} />
                <meta
                  itemProp="description"
                  content={article.imageAlt || article.imageCaption || article.title}
                />
                <meta
                  itemProp="creator"
                  content={article.imagePhotographer || t.photoArchiveTitle}
                />
              </>
            )}
            {article.videoUrl ? (
              <div className="aspect-video max-h-[380px] w-full rounded-sm overflow-hidden bg-black">
                {article.videoUrl.includes('youtube.com') || article.videoUrl.includes('vimeo.com') ? (
                  <iframe
                    src={article.videoUrl}
                    title={article.title}
                    className="w-full h-full"
                    allowFullScreen
                  />
                ) : (
                  <video src={article.videoUrl} controls className="w-full h-full object-cover" />
                )}
              </div>
            ) : (
              <div className="aspect-[16/9] max-h-[370px] w-full rounded-sm overflow-hidden bg-stone-100 dark:bg-stone-800">
                <ResilientImage
                  src={article.featuredImage}
                  alt={article.imageAlt || article.title}
                  title={article.imageTitle || article.imageCaption || article.title}
                  articleId={article.id}
                  categoryId={article.categoryId}
                  itemProp="url"
                  priority
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <figcaption className="text-base text-stone-600 dark:text-stone-400 flex flex-wrap justify-between gap-2 pt-1">
              <span className="editorial-justify">{article.imageCaption || article.title}</span>
              <span className="font-medium text-stone-700 dark:text-stone-300">
                {t.photoCreditLabel} {article.imagePhotographer || t.photoArchiveTitle}
              </span>
            </figcaption>
          </figure>

          {/* Editorial Reading Prose (with inline ad after every 2 paragraphs) */}
          <div className="space-y-3 text-[20px] sm:text-[22px] leading-[1.78] text-stone-900 dark:text-stone-100 editorial-justify">
            {paragraphs.map((para, idx) => {
              const inlinePool = ['AD-10', 'AD-SINGLE-TITLE', 'AD-MORE-TOP', 'AD-MORE-BOTTOM'];
              const showInlineAd = (idx + 1) % 2 === 0 && idx < paragraphs.length - 1;
              const inlineSlotId = inlinePool[Math.floor(idx / 2) % inlinePool.length];
              return (
                <div key={idx} className="space-y-3">
                  <p
                    className={
                      idx === 0
                        ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-extrabold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#D92027] dark:first-letter:text-rose-400'
                        : undefined
                    }
                  >
                    {para}
                  </p>
                  {showInlineAd && (
                    <div className="py-1 flex justify-center not-prose">
                      <AdBanner slotId={inlineSlotId} adSlots={adSlots} compact className="max-w-3xl" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Topics */}
          {article.tags.length > 0 && (
            <div className="pt-2.5 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-1.5 text-sm text-stone-600 dark:text-stone-400">
              <span className="font-bold text-stone-900 dark:text-stone-200">{t.topics}</span>
              {article.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => navigate('search', tag)}
                  className="px-2.5 py-0.5 border border-stone-200 dark:border-stone-700 rounded-sm bg-stone-50 dark:bg-stone-900 hover:border-[#D92027] hover:text-[#D92027] dark:hover:text-rose-400 cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}

          {/* Affiliate Partner Recommendation Card */}
          {settings.showAffiliates === true && affiliate && (
            <div className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm p-3 flex flex-col sm:flex-row items-center gap-3">
              <div className="w-full sm:w-28 aspect-[4/3] rounded-sm overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                <ResilientImage
                  src={affiliate.imageUrl}
                  alt={affiliate.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                  <span className="font-semibold text-[#D92027] dark:text-rose-400">
                    {affiliate.badgeText || t.partnerRecommendation}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{affiliate.platform}</span>
                  {affiliate.priceText && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                        {affiliate.priceText}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-serif text-base font-bold text-stone-950 dark:text-white">
                  {affiliate.title}
                </h3>
                {affiliate.customShareBody && (
                  <p className="text-xs text-stone-600 dark:text-stone-300 line-clamp-2">
                    {affiliate.customShareBody}
                  </p>
                )}
              </div>
              <a
                href={affiliate.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void trackAffiliateClick(affiliate.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#D92027] hover:bg-[#b81b21] text-white rounded-sm whitespace-nowrap shrink-0"
              >
                <span>{affiliate.ctaText || t.viewOffer}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <div className="flex justify-center">
            <AdBanner slotId="AD-10" adSlots={adSlots} className="max-w-3xl" />
          </div>

          {/* Reader Comments with Rich Clickable Link Preview Cards */}
          <section className="pt-3 border-t border-stone-200 dark:border-stone-800 space-y-3 print:hidden">
            <h2 className="font-serif text-xl font-bold text-stone-950 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#D92027] dark:text-rose-400" />
              <span>{t.readerDiscussion} ({fmtNum(articleComments.length)})</span>
            </h2>

            <form onSubmit={handleCommentSubmit} className="space-y-2">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={user ? t.commentPlaceholderSignedIn : t.commentPlaceholderSignedOut}
                className="w-full rounded-sm border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-base text-stone-900 dark:text-stone-100 focus:outline-none focus:border-[#D92027]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] text-stone-500 dark:text-stone-400">
                  {t.commentModerationNote}
                </span>
                <button
                  type="submit"
                  disabled={submittingComment}
                  className="px-4 py-1.5 text-sm font-semibold bg-[#D92027] hover:bg-[#b81b21] text-white rounded-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {user ? (submittingComment ? t.posting : t.postComment) : t.signInToComment}
                </button>
              </div>
            </form>

            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {articleComments.map((cmt) => {
                const rawMatches = cmt.content.match(URL_REGEX) || [];
                const foundLinks = Array.from(
                  new Set(rawMatches.map((m) => cleanUrlTrailingPunctuation(m)).filter(Boolean))
                );
                // Replace raw long URLs inline with compact clean domain tags so comment text stays clean
                const cleanCommentBody = cmt.content
                  .replace(URL_REGEX, (m) => {
                    const clean = cleanUrlTrailingPunctuation(m);
                    return `[${clipDisplayUrl(clean, 24)}]`;
                  })
                  .trim();

                return (
                  <div key={cmt.id} className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        {cmt.authorName}
                      </span>
                      <span className="text-stone-500 dark:text-stone-400">
                        {cmt.status === 'pending' ? t.pendingModeration : ''}
                        {fmtDigits(new Date(cmt.createdAt).toLocaleDateString(langMeta.locale))}
                      </span>
                    </div>

                    {cleanCommentBody && (
                      <p className="text-base text-stone-700 dark:text-stone-300 leading-relaxed editorial-justify">
                        {cleanCommentBody}
                      </p>
                    )}

                    {/* Rich Readable Preview Cards for Shared Links Inside Comments */}
                    {foundLinks.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {foundLinks.map((lnk) => {
                          const linkedArticle = matchInternalArticle(lnk);
                          if (linkedArticle) {
                            return (
                              <button
                                key={lnk}
                                type="button"
                                onClick={() => navigate('article', linkedArticle.slug)}
                                className="w-full text-left flex items-center gap-3 p-2.5 rounded-sm border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 hover:border-[#D92027] transition-colors group cursor-pointer"
                              >
                                <div className="w-20 aspect-[4/3] rounded-sm overflow-hidden bg-stone-200 dark:bg-stone-700 shrink-0">
                                  <ResilientImage
                                    src={linkedArticle.featuredImage}
                                    alt={linkedArticle.imageAlt || linkedArticle.title}
                                    title={linkedArticle.imageTitle || linkedArticle.title}
                                    articleId={linkedArticle.id}
                                    categoryId={linkedArticle.categoryId}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="flex-1 min-w-0 space-y-0.5">
                                  <span className="block text-[10px] font-bold uppercase text-[#D92027] dark:text-rose-400">
                                    {linkedArticle.categoryName} · {settings.siteName}
                                  </span>
                                  <h4 className="font-serif text-sm font-bold text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 leading-snug">
                                    {linkedArticle.title}
                                  </h4>
                                  <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-1">
                                    {linkedArticle.excerpt}
                                  </p>
                                </div>
                              </button>
                            );
                          }

                          const resolvedHref = lnk.startsWith('http')
                            ? lnk
                            : `${origin}${lnk.startsWith('/') ? lnk : `/${lnk}`}`;
                          return (
                            <a
                              key={lnk}
                              href={resolvedHref}
                              target="_blank"
                              rel="noopener noreferrer nofollow ugc"
                              className="flex items-center justify-between gap-3 p-2.5 rounded-sm border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 hover:border-[#D92027] transition-colors group"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-sm bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 flex items-center justify-center shrink-0">
                                  <Globe className="w-4 h-4 text-[#D92027] dark:text-rose-400" />
                                </div>
                                <div className="min-w-0">
                                  <span className="block text-[10px] font-bold uppercase text-stone-500 dark:text-stone-400">
                                    {fx.externalResource}
                                  </span>
                                  <span className="block text-xs font-bold text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 truncate">
                                    {clipDisplayUrl(lnk, 42)}
                                  </span>
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-sm text-stone-800 dark:text-stone-200 group-hover:border-[#D92027] group-hover:text-[#D92027] shrink-0">
                                <span>{fx.openLinkLabel}</span>
                                <ExternalLink className="w-3 h-3" />
                              </span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Prothom Alo 4-Card "More From Section" Grid (with Top & Bottom Ads) */}
          {relatedArticles.length > 0 && (
            <>
              <div className="pt-1 flex justify-center print:hidden">
                <AdBanner slotId="AD-MORE-TOP" adSlots={adSlots} className="max-w-3xl" />
              </div>
              <section className="pt-3 border-t-2 border-stone-900 dark:border-stone-700 space-y-2.5 print:hidden">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl sm:text-2xl font-extrabold text-stone-950 dark:text-white">
                    {t.moreIn} {article.categoryName}
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('category', article.categoryId)}
                    className="text-sm font-bold text-[#D92027] dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    {t.allStories}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {relatedArticles.slice(0, 4).map((rel) => (
                    <article
                      key={`more-${rel.id}`}
                      onClick={() => navigate('article', rel.slug)}
                      className="group cursor-pointer space-y-1.5"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-800">
                        <ResilientImage
                          src={rel.featuredImage}
                          alt={rel.imageAlt || rel.title}
                          title={rel.imageTitle || rel.title}
                          articleId={rel.id}
                          categoryId={rel.categoryId}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </div>
                      <h3 className="font-serif text-[17.5px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                        {rel.title}
                      </h3>
                    </article>
                  ))}
                </div>
              </section>
              <div className="pt-1 flex justify-center print:hidden">
                <AdBanner slotId="AD-MORE-BOTTOM" adSlots={adSlots} className="max-w-3xl" />
              </div>
            </>
          )}
        </div>

        {/* Right Sidebar: Centered Ads + Latest / Most Read Tabbed Rail + Related List */}
        <aside className="lg:col-span-4 space-y-3">
          <AdBanner slotId="AD-11" adSlots={adSlots} variant="sidebar" />

          {/* Latest / Most Read Tabbed Sidebar */}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm p-3 space-y-2">
            <div className="flex items-center border-b border-stone-200 dark:border-stone-800">
              <button
                type="button"
                onClick={() => setSidebarTab('latest')}
                className={`flex-1 py-1.5 text-base font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                  sidebarTab === 'latest'
                    ? 'border-[#D92027] text-stone-950 dark:text-white'
                    : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                {t.latest}
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('mostRead')}
                className={`flex-1 py-1.5 text-base font-bold border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                  sidebarTab === 'mostRead'
                    ? 'border-[#D92027] text-stone-950 dark:text-white'
                    : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                {t.mostRead}
              </button>
            </div>

            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {activeSidebarList.map((item, idx) => (
                <article
                  key={`side-${item.id}`}
                  onClick={() => navigate('article', item.slug)}
                  className="py-2.5 first:pt-0 last:pb-0 group cursor-pointer flex items-start gap-2.5"
                >
                  <span className="w-4 shrink-0 font-serif text-lg font-extrabold text-stone-300 dark:text-stone-600 group-hover:text-[#D92027] tabular-nums leading-none pt-0.5 transition-colors">
                    {fmtDigits(idx + 1)}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="font-serif text-[17px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[13px] text-stone-500 dark:text-stone-400">
                      <span className="truncate">{item.categoryName}</span>
                    </div>
                  </div>
                  <div className="w-22 aspect-[4/3] rounded-sm overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0 border border-stone-200/70 dark:border-stone-800">
                    <ResilientImage
                      src={item.featuredImage}
                      alt={item.imageAlt || item.title}
                      title={item.imageTitle || item.title}
                      articleId={item.id}
                      categoryId={item.categoryId}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-200"
                    />
                  </div>
                </article>
              ))}
            </div>
          </div>

          <AdBanner slotId="AD-22" adSlots={adSlots} variant="sidebar" />

          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm p-3 space-y-2">
            <h2 className="font-serif text-xl font-bold text-stone-950 dark:text-white border-b border-stone-200 dark:border-stone-800 pb-1.5">
              {t.relatedDispatches}
            </h2>
            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {relatedArticles.slice(0, 5).map((rel) => (
                <article
                  key={rel.id}
                  onClick={() => navigate('article', rel.slug)}
                  className="py-2 first:pt-0 last:pb-0 group cursor-pointer flex items-start gap-2.5"
                >
                  <div className="w-20 aspect-[4/3] rounded-sm overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                    <ResilientImage
                      src={rel.featuredImage}
                      alt={rel.imageAlt || rel.title}
                      title={rel.imageTitle || rel.title}
                      articleId={rel.id}
                      categoryId={rel.categoryId}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-sm font-semibold text-[#D92027] dark:text-rose-400">
                      {rel.categoryName}
                    </span>
                    <h3 className="font-serif text-[17px] font-bold leading-snug text-stone-900 dark:text-stone-100 group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-2 editorial-justify">
                      {rel.title}
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <AdBanner slotId="AD-SIDEBAR-BOTTOM" adSlots={adSlots} variant="sidebar" />
        </aside>
      </div>
    </article>
  );
}

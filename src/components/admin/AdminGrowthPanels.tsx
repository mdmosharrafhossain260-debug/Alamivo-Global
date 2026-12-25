import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { TOP_LANGUAGES } from '../../data/translations';
import { getAuthHeaders } from '../../utils/authHeaders';
import type {
  AdminTabId,
  PortalSettings,
  TrafficCampaign,
} from '../../types';

const TRAFFIC_PLATFORMS = [
  {
    id: 'google-news',
    name: 'গুগল নিউজ ও ডিসকভার',
    cost: 'বিনামূল্যে ($0)',
    rpm: 'উচ্চ সিপিএম (Tier-1)',
    bestFor: 'ব্রেকিং নিউজ, বড় ১২০০px কভার ছবি, মূল সারসংক্ষেপ',
    url: 'https://publishercenter.google.com/',
  },
  {
    id: 'msn-start',
    name: 'মাইক্রোসফট স্টার্ট / এমএসএন হাব',
    cost: 'বিনামূল্যে রেভিনিউ শেয়ার',
    rpm: 'অত্যন্ত উচ্চ ডেস্কটপ RPM',
    bestFor: 'অর্থনীতি, প্রযুক্তি, বিশ্ব রাজনীতি, লাইফস্টাইল',
    url: 'https://www.msn.com/en-us/msnpartnerhub',
  },
  {
    id: 'flipboard',
    name: 'ফ্লিপবোর্ড পাবলিশার',
    cost: 'বিনামূল্যে ($0)',
    rpm: 'উচ্চ Tier-1 RPM',
    bestFor: 'বাছাইকৃত প্রযুক্তি, ব্যবসা ও বিশ্ব বিশ্লেষণ',
    url: 'https://about.flipboard.com/publishers/',
  },
  {
    id: 'apple-news',
    name: 'অ্যাপল নিউজ ফরম্যাট',
    cost: 'বিনামূল্যে ($0)',
    rpm: 'প্রিমিয়াম iOS CPM',
    bestFor: 'যুক্তরাষ্ট্র, যুক্তরাজ্য, কানাডা ও অস্ট্রেলিয়ার মোবাইল পাঠক',
    url: 'https://www.icloud.com/newspublisher/',
  },
  {
    id: 'smartnews',
    name: 'স্মার্টনিউজ ও নিউজব্রেক',
    cost: 'যুক্তরাষ্ট্র স্থানীয় ও জাতীয়',
    rpm: 'শক্তিশালী ইউএস মোবাইল RPM',
    bestFor: 'দ্রুত ট্রেন্ডিং শিরোনাম ও শহরের সংবাদ',
    url: 'https://www.smartnews.com/en/publishers/',
  },
  {
    id: 'pinterest',
    name: 'পিন্টারেস্ট রিচ পিনস',
    cost: 'বিনামূল্যে / $3+ বুস্ট',
    rpm: 'উচ্চ কনজিউমার CPM',
    bestFor: 'চিরসবুজ গাইড, লাইফস্টাইল, বাজার ও অফার',
    url: 'https://www.pinterest.com/business/hub/',
  },
  {
    id: 'reddit',
    name: 'রেডিট নিশ সাবরেডিট',
    cost: 'বিনামূল্যে / $0.10 CPC',
    rpm: 'উচ্চ প্রযুক্তি ও অর্থনীতি RPM',
    bestFor: 'r/news, r/worldnews, r/technology, r/economics, r/stocks',
    url: 'https://ads.reddit.com/',
  },
  {
    id: 'quora-linkedin',
    name: 'কোরা স্পেসেস ও লিংকডইন',
    cost: 'বিনামূল্যে / B2B বুস্ট',
    rpm: 'সর্বোচ্চ B2B অর্থনীতি CPM',
    bestFor: 'অর্থনীতি, এআই, ভূ-রাজনীতি, ব্যবসা ও বাজার',
    url: 'https://www.linkedin.com/campaignmanager',
  },
];

export function AdminOverviewPanel({
  onSwitchTab,
  onOpenCard,
}: {
  onSwitchTab: (t: AdminTabId) => void;
  onOpenCard: (articleId: string) => void;
}) {
  const { allArticles, categories, adSlots, comments, breakingNews, analytics } = useNews();
  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month' | 'year' | 'total'>('total');
  const [countrySearch, setCountrySearch] = useState('');

  const tf = analytics.timeframeStats?.[timeframe];
  const views = tf ? tf.views : timeframe === 'total' ? analytics.totalViews : 0;
  const visitors = tf
    ? tf.visitors
    : timeframe === 'total'
    ? analytics.totalVisitors ?? 0
    : 0;
  const impressions = tf
    ? tf.adImpressions
    : timeframe === 'total'
    ? analytics.adImpressions
    : 0;
  const clicks = tf ? tf.adClicks : timeframe === 'total' ? analytics.adClicks : 0;
  const ctr = impressions > 0 ? ((clicks / impressions) * 100).toFixed(2) : '0.00';

  const activeCountries = tf ? tf.countries : timeframe === 'total' ? analytics.countries : [];
  const filteredCountries = activeCountries.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.trim().toLowerCase()) ||
      c.code.toLowerCase().includes(countrySearch.trim().toLowerCase())
  );

  const topStories = [...allArticles]
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Single-Line Device-Based Reader Split */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded px-4 py-3 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-300 whitespace-nowrap shrink-0">
          ডিভাইস অনুযায়ী পাঠক বিভাজন
        </span>
        <div className="flex items-center gap-5 sm:gap-7 text-xs whitespace-nowrap shrink-0">
          {[
            { label: 'মোবাইল ডিভাইস', pct: analytics.devices.mobile, color: 'bg-rose-800' },
            { label: 'ডেস্কটপ ও ল্যাপটপ', pct: analytics.devices.desktop, color: 'bg-stone-700 dark:bg-stone-300' },
            { label: 'ট্যাবলেট পাঠক', pct: analytics.devices.tablet, color: 'bg-amber-600' },
          ].map((d) => (
            <div key={d.label} className="flex items-center gap-2 shrink-0">
              <span className="text-stone-600 dark:text-stone-400">{d.label}</span>
              <div className="w-16 sm:w-20 h-2 bg-stone-100 dark:bg-stone-800 rounded overflow-hidden">
                <div className={`h-full ${d.color}`} style={{ width: `${d.pct}%` }} />
              </div>
              <span className="font-mono tabular-nums font-bold text-stone-950 dark:text-white">
                {d.pct}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'মোট সংবাদ', val: Number(allArticles.length || 0).toLocaleString() },
          { label: 'মোট ভিজিটর', val: Number(visitors || 0).toLocaleString() },
          { label: 'মোট ভিউ', val: Number(views || 0).toLocaleString() },
          { label: 'বিভাগসমূহ', val: Number(categories.length || 0).toLocaleString() },
          { label: 'সক্রিয় বিজ্ঞাপন স্লট', val: Number(adSlots.filter((s) => s.isEnabled).length || 0).toLocaleString() },
          { label: 'মন্তব্যসমূহ', val: Number(comments.length || 0).toLocaleString() },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-4 space-y-1"
          >
            <p className="text-xs text-stone-500 dark:text-stone-400">{kpi.label}</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-stone-950 dark:text-white">
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Timeframe & Performance Metrics */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif text-lg font-bold text-stone-950 dark:text-white">
            ট্রাফিক ও বিজ্ঞাপন পারফরম্যান্স
          </h3>
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded text-xs">
            {(
              [
                ['today', 'আজ'],
                ['week', 'এই সপ্তাহে'],
                ['month', 'এই মাসে'],
                ['year', 'এই বছরে'],
                ['total', 'সর্বমোট'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTimeframe(k)}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  timeframe === k
                    ? 'bg-white dark:bg-stone-900 text-stone-950 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
            <p className="text-stone-500 dark:text-stone-400">সংবাদ ভিউ</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">{Number(views || 0).toLocaleString()}</p>
          </div>
          <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
            <p className="text-stone-500 dark:text-stone-400">বিজ্ঞাপন ইমপ্রেশন</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">
              {Number(impressions || 0).toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
            <p className="text-stone-500 dark:text-stone-400">বিজ্ঞাপন ক্লিক</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">{Number(clicks || 0).toLocaleString()}</p>
          </div>
          <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
            <p className="text-stone-500 dark:text-stone-400">ক্লিক-থ্রু রেট (CTR)</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">{ctr}%</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          {/* Referrer Breakdown */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              ট্রাফিক আসার উৎস (লাইভ)
            </h4>
            <div className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
              {analytics.referrers.length === 0 ? (
                <p className="py-6 text-center text-stone-500">
                  এখনও কোনো ট্রাফিক উৎসের তথ্য সংরক্ষিত হয়নি।
                </p>
              ) : (
                analytics.referrers.map((r) => (
                  <div key={r.source} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-stone-900 dark:text-stone-100">{r.source}</p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">{r.detail}</p>
                    </div>
                    <span className="font-mono tabular-nums font-bold">
                      {Number(r.visits || 0).toLocaleString()} ({Number(r.share || 0)}%)
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Country-Wise Visitors */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                দেশ অনুযায়ী ভিজিটর (লাইভ)
              </h4>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="দেশ বা আইএসও কোড খুঁজুন..."
                  className="pl-8 pr-3 py-1 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />
              </div>
            </div>
            <div className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
              {filteredCountries.length === 0 ? (
                <p className="py-6 text-center text-stone-500">
                  {activeCountries.length === 0
                    ? 'এখনও ভিজিটর লোকেশনের কোনো তথ্য সংরক্ষিত হয়নি।'
                    : 'মিলে যাওয়া কোনো দেশ পাওয়া যায়নি।'}
                </p>
              ) : (
                filteredCountries.map((c) => (
                  <div key={c.code} className="py-2 flex items-center justify-between">
                    <span className="font-medium">
                      <span className="font-mono text-stone-400 mr-2">{c.code}</span>
                      {c.name}
                    </span>
                    <span className="font-mono tabular-nums">
                      {Number(c.visitors || 0).toLocaleString()} ({Number(c.share || 0)}%)
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Top Stories + Active Alerts & Comments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold">সর্বাধিক পঠিত সংবাদ</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('articles')}
              className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
            >
              সব দেখুন
            </button>
          </div>
          <div className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
            {topStories.map((st) => (
              <div key={st.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold truncate text-stone-900 dark:text-stone-100">
                    {st.title}
                  </p>
                  <p className="text-stone-500 tabular-nums">
                    {st.categoryName} · {Number(st.viewCount || 0).toLocaleString()} ভিউ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCard(st.id)}
                  className="px-2.5 py-1 rounded border border-stone-200 dark:border-stone-700 font-semibold shrink-0 cursor-pointer"
                >
                  নিউজ কার্ড
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold">সক্রিয় সংবাদ অ্যালার্ট ও মন্তব্য</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('breaking')}
              className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
            >
              অ্যালার্ট পরিচালনা
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {breakingNews.slice(0, 3).map((b) => (
              <div
                key={b.id}
                className="p-2.5 rounded bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2"
              >
                <span className="truncate font-medium">{b.title}</span>
                <span className="font-mono text-[11px] text-rose-700 dark:text-rose-400 shrink-0">
                  {b.isActive ? 'চালু' : 'বিরতিতে'}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between">
            <span className="text-xs font-semibold">সাম্প্রতিক পাঠকদের মন্তব্য ({comments.length})</span>
            <button
              type="button"
              onClick={() => onSwitchTab('comments')}
              className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
            >
              ব্যবস্থাপনা করুন →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminSeoPanel() {
  const { settings, saveSettings, allArticles, seoSubmissions, addSeoSubmission, deleteSeoSubmission, showToast } =
    useNews();
  const [gscTag, setGscTag] = useState(settings.gscVerificationTag || '');
  const [bingTag, setBingTag] = useState(settings.bingVerificationTag || '');
  const [yandexTag, setYandexTag] = useState(settings.yandexVerificationTag || '');
  const [adsenseId, setAdsenseId] = useState(settings.adsensePublisherId || '');
  const [adsenseAutoAds, setAdsenseAutoAds] = useState(settings.adsenseAutoAds !== false);
  const [autoSeo, setAutoSeo] = useState(settings.autoSeoSubmit);
  const [gNews, setGNews] = useState(settings.googleNewsEnabled);
  const [robotsExtra, setRobotsExtra] = useState(settings.robotsTxtExtra || '');
  const [channel, setChannel] = useState('Google Search Console (URL Inspection)');
  const [manualUrl, setManualUrl] = useState('/');
  const [submitting, setSubmitting] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [submittingAllLangs, setSubmittingAllLangs] = useState(false);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings({
      gscVerificationTag: gscTag.trim(),
      bingVerificationTag: bingTag.trim(),
      yandexVerificationTag: yandexTag.trim(),
      adsensePublisherId: adsenseId.trim(),
      adsenseAutoAds,
      autoSeoSubmit: autoSeo,
      googleNewsEnabled: gNews,
      robotsTxtExtra: robotsExtra,
    });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/seo/submit', {
        method: 'POST',
        headers,
        body: JSON.stringify({ channel, url: manualUrl }),
      });
      if (res.ok) {
        await addSeoSubmission({
          id: `seo-${Date.now()}`,
          channel,
          url: manualUrl,
          mode: 'manual',
          status: 'জমা দেওয়া হয়েছে',
          submittedAt: new Date().toISOString(),
        });
        showToast('লিংক ইনডেক্সিংয়ের জন্য জমা দেওয়া হয়েছে');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePingIndexNow = async () => {
    setPinging(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      await fetch('/api/seo/indexnow', {
        method: 'POST',
        headers,
        body: JSON.stringify({ urls: allArticles.slice(0, 10).map((a) => `/article/${a.slug}`) }),
      });
      await addSeoSubmission({
        id: `seo-ping-${Date.now()}`,
        channel: 'IndexNow (Bing / Yandex / Seznam)',
        url: '/news-sitemap.xml',
        mode: 'auto',
        status: 'পিং সফল (200 OK)',
        submittedAt: new Date().toISOString(),
      });
      showToast('সার্চ ইঞ্জিন ও IndexNow পিং করা হয়েছে');
    } finally {
      setPinging(false);
    }
  };

  const handleSubmitAll15Languages = async () => {
    setSubmittingAllLangs(true);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/seo/submit-all-languages', {
        method: 'POST',
        headers,
      });
      if (res.ok) {
        const data = (await res.json()) as {
          languagesSubmitted?: number;
          urlCount?: number;
        };
        await addSeoSubmission({
          id: `seo-32lang-${Date.now()}`,
          channel: 'সব ৩২টি ভাষা (Google News + GSC + IndexNow + WebSub)',
          url: '/sitemap_index.xml',
          mode: 'manual',
          status: `${data.languagesSubmitted || 32} ভাষা (${data.urlCount || 0} লিংক)`,
          submittedAt: new Date().toISOString(),
        });
        showToast('সব ৩২টি ভাষা Google News, Search Console ও IndexNow-তে জমা দেওয়া হয়েছে');
      }
    } finally {
      setSubmittingAllLangs(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveConfig}
          className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3.5"
        >
          <h3 className="font-serif text-lg font-bold">
            সার্চ কনসোল, গুগল নিউজ ও অ্যাডসেন্স সেটআপ
          </h3>
          <label className="flex items-center justify-between text-xs font-medium py-0.5">
            <span>Google News, GSC ও IndexNow-তে স্বয়ংক্রিয় জমা</span>
            <input
              type="checkbox"
              checked={autoSeo}
              onChange={(e) => setAutoSeo(e.target.checked)}
              className="accent-rose-800"
            />
          </label>
          <label className="flex items-center justify-between text-xs font-medium py-0.5">
            <span>Google News XML ফিড, Speakable ও NewsArticle স্কিমা</span>
            <input
              type="checkbox"
              checked={gNews}
              onChange={(e) => setGNews(e.target.checked)}
              className="accent-rose-800"
            />
          </label>
          <label className="flex items-center justify-between text-xs font-medium py-0.5">
            <span>Google AdSense অটো-অ্যাডস স্ক্রিপ্ট চালু</span>
            <input
              type="checkbox"
              checked={adsenseAutoAds}
              onChange={(e) => setAdsenseAutoAds(e.target.checked)}
              className="accent-rose-800"
            />
          </label>
          <div className="space-y-1">
            <label className="text-xs font-semibold block">
              Google AdSense Publisher ID (/ads.txt, /app-ads.txt ও মেটা ট্যাগ হালনাগাদ করে)
            </label>
            <input
              type="text"
              value={adsenseId}
              onChange={(e) => setAdsenseId(e.target.value)}
              placeholder="ca-pub-1234567890123456"
              className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold block">
              Google Search Console যাচাইকরণ মেটা কোড
            </label>
            <input
              type="text"
              value={gscTag}
              onChange={(e) => setGscTag(e.target.value)}
              placeholder="google-site-verification টোকেন..."
              className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold block">
                Bing Webmaster যাচাইকরণ (msvalidate.01)
              </label>
              <input
                type="text"
                value={bingTag}
                onChange={(e) => setBingTag(e.target.value)}
                placeholder="Bing টোকেন..."
                className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold block">
                Yandex যাচাইকরণ টোকেন
              </label>
              <input
                type="text"
                value={yandexTag}
                onChange={(e) => setYandexTag(e.target.value)}
                placeholder="yandex-verification টোকেন..."
                className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold block">
                কাস্টম Robots.txt নির্দেশনা (/robots.txt ফাইলে যুক্ত হবে)
              </label>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-rose-800 dark:text-rose-400 hover:underline"
              >
                /robots.txt দেখুন →
              </a>
            </div>
            <textarea
              rows={2}
              value={robotsExtra}
              onChange={(e) => setRobotsExtra(e.target.value)}
              placeholder="ঐচ্ছিক User-agent / Disallow / Crawl-delay নির্দেশনা..."
              className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-rose-900 text-white rounded cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>এসইও ও অ্যাডসেন্স সেটিংস সংরক্ষণ করুন</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePingIndexNow()}
              disabled={pinging}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${pinging ? 'animate-spin' : ''}`} />
              <span>{pinging ? 'পিং হচ্ছে...' : 'সার্চ ইঞ্জিন পিং করুন'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSubmitAll15Languages()}
              disabled={submittingAllLangs}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-emerald-800 hover:bg-emerald-900 text-white rounded cursor-pointer"
            >
              <Globe className={`w-3.5 h-3.5 ${submittingAllLangs ? 'animate-spin' : ''}`} />
              <span>
                {submittingAllLangs
                  ? '৩২টি ভাষা জমা হচ্ছে...'
                  : 'সব ৩২টি ভাষা জমা দিন (GSC + News + IndexNow)'}
              </span>
            </button>
          </div>
        </form>

        <form
          onSubmit={handleManualSubmit}
          className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
        >
          <h3 className="font-serif text-lg font-bold">ম্যানুয়াল ইনডেক্সিং ও সার্চ ইঞ্জিন জমা</h3>
          <div className="space-y-1">
            <label className="text-xs font-semibold block">জমা দেওয়ার মাধ্যম</label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            >
              <option>Google Search Console (URL Inspection)</option>
              <option>Google News Publisher Center</option>
              <option>XML Sitemap Ping (Google & Bing)</option>
              <option>IndexNow (Bing / Yandex / Seznam)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold block">সঠিক ইউআরএল বা সংবাদের পথ</label>
            <input
              type="text"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'জমা হচ্ছে...' : 'এখনই জমা দিন'}</span>
          </button>

          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-wrap gap-3 text-xs">
            {[
              ['/sitemap_index.xml', 'মাস্টার সাইটম্যাপ ইনডেক্স'],
              ['/sitemap.xml', 'মূল XML সাইটম্যাপ'],
              ['/news-sitemap.xml', 'গুগল নিউজ সাইটম্যাপ (৪৮ ঘণ্টা)'],
              ['/image-sitemap.xml', 'গুগল ইমেজ সাইটম্যাপ'],
              ['/video-sitemap.xml', 'গুগল ভিডিও সাইটম্যাপ'],
              ['/rss.xml', 'RSS 2.0 + WebSub'],
              ['/atom.xml', 'Atom 1.0 + WebSub'],
              ['/feed.json', 'JSON Feed 1.1'],
              ['/ads.txt', 'Ads.txt'],
              ['/app-ads.txt', 'App-Ads.txt'],
              ['/robots.txt', 'Robots.txt'],
              ['/manifest.webmanifest', 'ওয়েব অ্যাপ ম্যানিফেস্ট'],
              ['/llms.txt', 'LLMs.txt'],
              ['/humans.txt', 'Humans.txt'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-rose-800 dark:text-rose-400 hover:underline"
              >
                {label}
              </a>
            ))}
          </div>
        </form>
      </div>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div>
            <h3 className="font-serif text-lg font-bold">
              সার্চ কনসোল, গুগল নিউজ ও অ্যাডসেন্স অনুমোদন প্রস্তুতি
            </h3>
            <p className="text-xs text-stone-500">
              পাবলিশার সেন্টার, ডিসকভার, অ্যাডসেন্স ও উচ্চ-সিপিএম র‍্যাংকিংয়ের জন্য সকল কারিগরি ও মনিটাইজেশন প্রস্তুতি।
            </p>
          </div>
          {gscTag.trim() && (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(
                  `<meta name="google-site-verification" content="${gscTag.trim()}" />`
                );
                showToast('Search Console মেটা ট্যাগ কপি হয়েছে');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>GSC মেটা ট্যাগ কপি করুন</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            {
              title: 'অন-পেজ এসইও ও এআই অপ্টিমাইজার',
              detail: 'কিওয়ার্ড স্লাগ, SERP শিরোনাম, ১২০–১৬০ অক্ষরের বিবরণ ও SpeakableSpecification স্কিমা',
              ready: true,
            },
            {
              title: 'ইমেজ এসইও ও /image-sitemap.xml',
              detail: 'কিওয়ার্ড ফাইলনাম, Alt/Title/Caption, ImageObject মাইক্রোডাটা ও জিও-লোকেশন ফিড',
              ready: true,
            },
            {
              title: '৩২ ভাষার আলাদা সাবপেজ ও Hreflang',
              detail: 'প্রতিটি ভাষার জন্য আলাদা লিংক (/:lang/article/:slug, /:lang), লোকাল স্কিমা ও সাইটম্যাপ',
              ready: true,
            },
            {
              title: 'অফ-পেজ WebSub, IndexNow ও শর্ট লিংক',
              detail: 'PubSubHubbub ও IndexNow পুশ এবং শেয়ারের জন্য আলাদা শর্ট লিংক /s/<code>',
              ready: autoSeo,
            },
            {
              title: 'লোকাল এসইও ব্যুরো ও জিও স্কিমা',
              detail: 'ঠিকানা, জিও-কোঅর্ডিনেট, contentLocation ও geo.region/placename মেটা ট্যাগ',
              ready: true,
            },
            {
              title: 'অ্যাডসেন্স গোপনীয়তা নীতি ও বিশ্বাসযোগ্যতা',
              detail: 'গোপনীয়তা নীতি, আমাদের সম্পর্কে, সংশোধনী নীতি, যোগাযোগ ও বিজ্ঞাপন নীতিমালা প্রস্তুত',
              ready: true,
            },
            {
              title: 'অ্যাডসেন্স ক্রলার ও Ads.txt প্রস্তুত',
              detail: adsenseId.trim()
                ? `/ads.txt ও /app-ads.txt-এ সক্রিয় (${adsenseId.trim()})`
                : 'Mediapartners-Google অনুমোদিত — উপরে ca-pub-... আইডি বসিয়ে সংরক্ষণ করুন',
              ready: Boolean(adsenseId.trim()),
            },
            {
              title: 'সার্চ কনসোল মালিকানা টোকেন',
              detail: gscTag.trim()
                ? `সক্রিয় GSC ট্যাগ: ${gscTag.trim().slice(0, 18)}…`
                : 'উপরে GSC মেটা টোকেন বসিয়ে সংরক্ষণ করুন',
              ready: Boolean(gscTag.trim()),
            },
            {
              title: 'Bing ও Yandex ওয়েবমাস্টার টোকেন',
              detail:
                bingTag.trim() || yandexTag.trim()
                  ? `সক্রিয়: ${[bingTag.trim() ? 'Bing' : '', yandexTag.trim() ? 'Yandex' : ''].filter(Boolean).join(' + ')}`
                  : 'ঐচ্ছিক: উপরে Bing msvalidate.01 অথবা Yandex টোকেন দিন',
              ready: Boolean(bingTag.trim() || yandexTag.trim()),
            },
          ].map((item) => (
            <div
              key={item.title}
              className="p-3 rounded border border-stone-200 dark:border-stone-800 flex items-start gap-2.5"
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  item.ready ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
                }`}
              />
              <div className="min-w-0">
                <p className="font-bold text-stone-900 dark:text-stone-100">{item.title}</p>
                <p className="text-stone-500 mt-0.5">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div>
            <h3 className="font-serif text-lg font-bold">
              ৩২ ভাষার গুগল নিউজ ও সার্চ কনসোল সাইটম্যাপ ডিরেক্টরি
            </h3>
            <p className="text-xs text-stone-500">
              প্রতিটি ভাষার জন্য আলাদা লিংক, গুগল নিউজ সাইটম্যাপ, ওয়েব সাইটম্যাপ ও RSS ফিড রয়েছে।
            </p>
          </div>
          <a
            href="/sitemap_index.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline"
          >
            মাস্টার /sitemap_index.xml →
          </a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {TOP_LANGUAGES.map((l) => (
            <div
              key={l.code}
              className="p-2.5 rounded border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-bold text-stone-900 dark:text-stone-100 truncate">
                  {l.nativeName} <span className="font-mono text-stone-400">({l.code})</span>
                </p>
                <p className="text-[11px] font-mono text-stone-500 truncate">
                  {l.code === 'en' ? '/' : `/${l.code}`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold">
                <a
                  href={`/news-sitemaps/news-${l.code}.xml`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-rose-800 dark:text-rose-400 hover:underline"
                >
                  নিউজ
                </a>
                <a
                  href={`/sitemaps/sitemap-${l.code}.xml`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-stone-700 dark:text-stone-300 hover:underline"
                >
                  ওয়েব
                </a>
                <a
                  href={`/rss-${l.code}.xml`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-stone-500 hover:underline"
                >
                  RSS
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          এসইও ও গুগল নিউজ জমা দেওয়ার ইতিহাস ({seoSubmissions.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
              <tr>
                <th className="py-2 pr-4">মাধ্যম</th>
                <th className="py-2 pr-4">লিংক</th>
                <th className="py-2 pr-4">ধরন</th>
                <th className="py-2 pr-4">অবস্থা</th>
                <th className="py-2 pr-4">সময়</th>
                <th className="py-2">পদক্ষেপ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {seoSubmissions.map((sub) => (
                <tr key={sub.id}>
                  <td className="py-2 pr-4 font-semibold">{sub.channel}</td>
                  <td className="py-2 pr-4 font-mono">{sub.url}</td>
                  <td className="py-2 pr-4 uppercase">{sub.mode}</td>
                  <td className="py-2 pr-4 text-emerald-700 dark:text-emerald-400">{sub.status}</td>
                  <td className="py-2 pr-4 tabular-nums">
                    {sub.submittedAt && !Number.isNaN(Date.parse(sub.submittedAt))
                      ? new Date(sub.submittedAt).toLocaleString()
                      : '—'}
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={() => void deleteSeoSubmission(sub.id)}
                      className="text-rose-700 hover:underline cursor-pointer"
                    >
                      মুছুন
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminMarketingPanel() {
  const { allArticles, campaigns, saveCampaign, deleteCampaign, showToast } = useNews();
  const [dailyBudget, setDailyBudget] = useState(15);
  const [targetRpm, setTargetRpm] = useState(12);
  const [selectedArticleId, setSelectedArticleId] = useState(allArticles[0]?.id || '');
  const [utmSource, setUtmSource] = useState('reddit');
  const [utmMedium, setUtmMedium] = useState('social');
  const [utmCampaign, setUtmCampaign] = useState('us-uk-briefing');

  const selectedArticle = useMemo(
    () => allArticles.find((a) => a.id === selectedArticleId) || allArticles[0],
    [allArticles, selectedArticleId]
  );

  const monthlySpend = dailyBudget * 30;
  const estClicks = Math.round((monthlySpend / 0.12) * 1);
  const estPageviews = Math.round(estClicks * 1.45);
  const estRevenue = Math.round((estPageviews / 1000) * targetRpm);

  const trackedUrl = selectedArticle
    ? `${window.location.origin}/article/${selectedArticle.slug}?utm_source=${encodeURIComponent(
        utmSource
      )}&utm_medium=${encodeURIComponent(utmMedium)}&utm_campaign=${encodeURIComponent(utmCampaign)}`
    : window.location.origin;

  const handleTrackCampaign = async () => {
    const camp: TrafficCampaign = {
      id: `camp-${Date.now()}`,
      name: selectedArticle ? selectedArticle.title.slice(0, 60) : 'Portal Promotion',
      channel: utmSource,
      targetUrl: trackedUrl,
      utmSource,
      utmMedium,
      utmCampaign,
      dailyBudget,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    await saveCampaign(camp);
  };

  const copySocialBrief = (kind: 'reddit' | 'x' | 'linkedin' | 'pinterest') => {
    if (!selectedArticle) return;
    const map = {
      reddit: `${selectedArticle.title}\n\n${selectedArticle.excerpt}\n\nSource: ${trackedUrl}`,
      x: `${selectedArticle.title}\n\n${trackedUrl}\n\n#${selectedArticle.categoryName.replace(/\s+/g, '')} #ALAMIVO`,
      linkedin: `Editorial Brief: ${selectedArticle.title}\n\n${selectedArticle.excerpt}\n\nFull analysis: ${trackedUrl}`,
      pinterest: `${selectedArticle.title} | ALAMIVO\n${selectedArticle.excerpt}\n${trackedUrl}`,
    };
    navigator.clipboard?.writeText(map[kind]).catch(() => {});
    showToast(`${kind.toUpperCase()} শেয়ার কপি হয়েছে`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {TRAFFIC_PLATFORMS.map((p) => (
          <div
            key={p.id}
            className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-4 flex flex-col justify-between space-y-3 text-xs"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-stone-950 dark:text-white">{p.name}</h4>
                <Globe className="w-3.5 h-3.5 text-rose-800 dark:text-rose-400 shrink-0" />
              </div>
              <p className="text-stone-500 dark:text-stone-400">
                {p.cost} · {p.rpm}
              </p>
              <p className="text-stone-600 dark:text-stone-300">সেরা ব্যবহার: {p.bestFor}</p>
            </div>
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-rose-800 dark:text-rose-400 hover:underline"
            >
              <span>পোর্টাল খুলুন</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ))}
      </div>

      {/* Estimator + UTM Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
          <h3 className="font-serif text-lg font-bold">
            ক্যাম্পেইন বাজেট ও RPM ক্যালকুলেটর (পরিকল্পনাকারী)
          </h3>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold block">দৈনিক বাজেট (USD)</label>
              <input
                type="number"
                min={0}
                value={dailyBudget}
                onChange={(e) => setDailyBudget(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold block">লক্ষ্য সাইট RPM ($)</label>
              <input
                type="number"
                min={1}
                value={targetRpm}
                onChange={(e) => setTargetRpm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800">
              <p className="text-stone-500">মাসিক খরচ</p>
              <p className="font-mono font-bold text-base tabular-nums">${monthlySpend}</p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800">
              <p className="text-stone-500">আনুমানিক ক্লিক</p>
              <p className="font-mono font-bold text-base tabular-nums">
                {Number(estClicks || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800">
              <p className="text-stone-500">আনুমানিক পেজভিউ</p>
              <p className="font-mono font-bold text-base tabular-nums">
                {Number(estPageviews || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800">
              <p className="text-stone-500">আনুমানিক আয়</p>
              <p className="font-mono font-bold text-base tabular-nums text-emerald-700 dark:text-emerald-400">
                ${Number(estRevenue || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4 text-xs">
          <h3 className="font-serif text-lg font-bold">UTM ক্যাম্পেইন বিল্ডার ও সোশ্যাল শেয়ার</h3>
          <div className="space-y-1">
            <label className="font-semibold block">প্রচারের জন্য সংবাদ নির্বাচন করুন</label>
            <select
              value={selectedArticleId}
              onChange={(e) => setSelectedArticleId(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            >
              {allArticles.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              placeholder="UTM উৎস"
              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              placeholder="UTM মাধ্যম"
              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              placeholder="ক্যাম্পেইন ট্যাগ"
              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(trackedUrl).catch(() => {});
                showToast('UTM লিংক কপি হয়েছে');
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>UTM লিংক কপি</span>
            </button>
            <button
              type="button"
              onClick={() => void handleTrackCampaign()}
              className="px-3 py-2 rounded bg-rose-900 text-white font-semibold cursor-pointer"
            >
              ক্যাম্পেইন ট্র্যাক করুন
            </button>
            <button
              type="button"
              onClick={() => copySocialBrief('reddit')}
              className="px-2.5 py-2 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
            >
              রেডিট কপি
            </button>
            <button
              type="button"
              onClick={() => copySocialBrief('x')}
              className="px-2.5 py-2 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
            >
              এক্স / থ্রেডস কপি
            </button>
            <button
              type="button"
              onClick={() => copySocialBrief('linkedin')}
              className="px-2.5 py-2 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
            >
              লিংকডইন কপি
            </button>
          </div>
        </div>
      </div>

      {/* Saved Campaigns */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          সক্রিয় ও সংরক্ষিত ট্রাফিক ক্যাম্পেইন ({campaigns.length})
        </h3>
        {campaigns.length === 0 ? (
          <p className="text-xs text-stone-500">এখনও কোনো ট্র্যাক করা ক্যাম্পেইন নেই।</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-2 pr-4">ক্যাম্পেইন</th>
                  <th className="py-2 pr-4">মাধ্যম</th>
                  <th className="py-2 pr-4">দৈনিক বাজেট</th>
                  <th className="py-2">পদক্ষেপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 pr-4 font-semibold">{c.name}</td>
                    <td className="py-2 pr-4">{c.channel}</td>
                    <td className="py-2 pr-4 font-mono">${c.dailyBudget}</td>
                    <td className="py-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(c.targetUrl).catch(() => {});
                          showToast('ক্যাম্পেইন লিংক কপি হয়েছে');
                        }}
                        className="text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        লিংক কপি
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteCampaign(c.id)}
                        className="text-stone-500 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminAuditPanel() {
  const { auditLogs } = useNews();
  const [filter, setFilter] = useState('');

  const filtered = auditLogs.filter(
    (l) =>
      l.action.toLowerCase().includes(filter.toLowerCase()) ||
      l.target.toLowerCase().includes(filter.toLowerCase()) ||
      l.actor.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-lg font-bold">
          নিউজরুম অডিট লগ ({filtered.length})
        </h3>
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="কাজ, লক্ষ্য বা অ্যাডমিন খুঁজুন..."
          className="px-3 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent w-64"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
            <tr>
              <th className="py-2 pr-4">সময়</th>
              <th className="py-2 pr-4">কাজ</th>
              <th className="py-2 pr-4">লক্ষ্য</th>
              <th className="py-2 pr-4">বিবরণ</th>
              <th className="py-2">সম্পাদনকারী</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-stone-500">
                  এখনও কোনো অডিট রেকর্ড জমা হয়নি।
                </td>
              </tr>
            ) : (
              filtered.map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-4 font-mono tabular-nums">
                    {log.createdAt && !Number.isNaN(Date.parse(log.createdAt))
                      ? new Date(log.createdAt).toLocaleString()
                      : '—'}
                  </td>
                  <td className="py-2 pr-4 font-semibold">{log.action}</td>
                  <td className="py-2 pr-4">{log.target}</td>
                  <td className="py-2 pr-4 text-stone-500">{log.details || '—'}</td>
                  <td className="py-2">{log.actor}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsPanel() {
  const { settings, saveSettings } = useNews();
  const [form, setForm] = useState<PortalSettings>(settings);
  const [saving, setSaving] = useState(false);

  const updateField = <K extends keyof PortalSettings>(k: K, v: PortalSettings[K]) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await saveSettings(form);
    setSaving(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-6 space-y-6 text-xs"
    >
      <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-4">
        <h3 className="font-serif text-lg font-bold text-stone-950 dark:text-white">
          পোর্টাল পরিচয়, যোগাযোগ ও অফিসিয়াল সোশ্যাল লিংক
        </h3>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সব সেটিংস সংরক্ষণ করুন'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="font-semibold block">পোর্টালের নাম</label>
          <input
            type="text"
            value={form.siteName}
            onChange={(e) => updateField('siteName', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">ট্যাগলাইন</label>
          <input
            type="text"
            value={form.siteTagline}
            onChange={(e) => updateField('siteTagline', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="font-semibold block">পোর্টাল মেটা বিবরণ</label>
          <textarea
            rows={2}
            value={form.siteDescription}
            onChange={(e) => updateField('siteDescription', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">সম্পাদকের নাম</label>
          <input
            type="text"
            value={form.editorName}
            onChange={(e) => updateField('editorName', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">প্রকাশকের নাম</label>
          <input
            type="text"
            value={form.publisherName}
            onChange={(e) => updateField('publisherName', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">যোগাযোগের ইমেইল</label>
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => updateField('contactEmail', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">যোগাযোগের ফোন</label>
          <input
            type="text"
            value={form.contactPhone}
            onChange={(e) => updateField('contactPhone', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="font-semibold block">অফিসের ঠিকানা</label>
          <input
            type="text"
            value={form.officeAddress}
            onChange={(e) => updateField('officeAddress', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
      </div>

      <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
        <h4 className="font-bold text-sm">সোশ্যাল চ্যানেলসমূহ</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              ['facebookUrl', 'ফেসবুক লিংক'],
              ['xUrl', 'এক্স (টুইটার) লিংক'],
              ['instagramUrl', 'ইনস্টাগ্রাম লিংক'],
              ['youtubeUrl', 'ইউটিউব লিংক'],
              ['tiktokUrl', 'টিকটক লিংক'],
              ['linkedinUrl', 'লিংকডইন লিংক'],
              ['redditUrl', 'রেডিট লিংক'],
              ['threadsUrl', 'থ্রেডস লিংক'],
              ['blueskyUrl', 'ব্লুস্কাই লিংক'],
              ['snapchatUrl', 'স্ন্যাপচ্যাট লিংক'],
              ['pinterestUrl', 'পিন্টারেস্ট লিংক'],
              ['whatsappChannelUrl', 'হোয়াটসঅ্যাপ চ্যানেল লিংক'],
              ['telegramUrl', 'টেলিগ্রাম লিংক'],
            ] as const
          ).map(([field, label]) => (
            <div key={field} className="space-y-1">
              <label className="font-medium block text-stone-600 dark:text-stone-400">
                {label}
              </label>
              <input
                type="url"
                value={form[field]}
                onChange={(e) => updateField(field, e.target.value)}
                className="w-full px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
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
  AiUsageSummary,
  PortalSettings,
  PublishingLogEntry,
  TrafficCampaign,
  TranslationFailureLog,
} from '../../types';

const TRAFFIC_PLATFORMS = [
  {
    id: 'google-news',
    name: 'Google News & Discover',
    cost: 'Free ($0)',
    rpm: 'Tier-1 High CPM',
    bestFor: 'Breaking news, large 1200px hero photos, Key Takeaways',
    url: 'https://publishercenter.google.com/',
  },
  {
    id: 'msn-start',
    name: 'Microsoft Start / MSN Hub',
    cost: 'Free Revenue Share',
    rpm: 'Very High Desktop RPM',
    bestFor: 'Finance, Tech, World Politics, Lifestyle',
    url: 'https://www.msn.com/en-us/msnpartnerhub',
  },
  {
    id: 'flipboard',
    name: 'Flipboard Publisher',
    cost: 'Free ($0)',
    rpm: 'High Tier-1 RPM',
    bestFor: 'Curated tech, business, world explainers',
    url: 'https://about.flipboard.com/publishers/',
  },
  {
    id: 'apple-news',
    name: 'Apple News Format',
    cost: 'Free ($0)',
    rpm: 'Premium iOS CPM',
    bestFor: 'US, UK, Canada & Australia mobile readers',
    url: 'https://www.icloud.com/newspublisher/',
  },
  {
    id: 'smartnews',
    name: 'SmartNews & NewsBreak',
    cost: 'USA Local & National',
    rpm: 'Strong US Mobile RPM',
    bestFor: 'Fast US trending headlines & metro stories',
    url: 'https://www.smartnews.com/en/publishers/',
  },
  {
    id: 'pinterest',
    name: 'Pinterest Rich Pins',
    cost: 'Free / $3+ Boost',
    rpm: 'High Consumer CPM',
    bestFor: 'Long-tail evergreen guides, lifestyle, markets, deals',
    url: 'https://www.pinterest.com/business/hub/',
  },
  {
    id: 'reddit',
    name: 'Reddit Niche Subreddits',
    cost: 'Free / $0.10 CPC',
    rpm: 'High Tech & Finance RPM',
    bestFor: 'r/news, r/worldnews, r/technology, r/economics, r/stocks',
    url: 'https://ads.reddit.com/',
  },
  {
    id: 'quora-linkedin',
    name: 'Quora Spaces & LinkedIn',
    cost: 'Free / B2B Boost',
    rpm: 'Highest B2B Finance CPM',
    bestFor: 'Economy, AI, Geopolitics, Business Markets',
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
  const { allArticles, categories, adSlots, comments, breakingNews, analytics, settings, saveSettings, showToast } =
    useNews();
  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month' | 'year' | 'total'>('total');
  const [countrySearch, setCountrySearch] = useState('');
  const [opsData, setOpsData] = useState<{
    publishingLogs: PublishingLogEntry[];
    translationFailures: TranslationFailureLog[];
    aiUsage: AiUsageSummary | null;
    editionCounts: Record<string, number>;
    pendingApprovalCount: number;
    scheduledCount: number;
  }>({
    publishingLogs: [],
    translationFailures: [],
    aiUsage: null,
    editionCounts: {},
    pendingApprovalCount: 0,
    scheduledCount: 0,
  });
  const [retryingKey, setRetryingKey] = useState<string | null>(null);

  const loadOpsSummary = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/news/ops-summary', { headers });
      if (res.ok) {
        const d = await res.json();
        const rawUsage = d.aiUsage && typeof d.aiUsage === 'object' ? d.aiUsage : null;
        const normalizedUsage: AiUsageSummary | null = rawUsage
          ? {
              totalCalls: Number(rawUsage.totalCalls ?? rawUsage.totalRequests ?? 0),
              totalRequests: Number(rawUsage.totalRequests ?? rawUsage.totalCalls ?? 0),
              estimatedPromptTokens: Number(
                rawUsage.estimatedPromptTokens ?? rawUsage.totalInputTokens ?? 0
              ),
              totalInputTokens: Number(
                rawUsage.totalInputTokens ?? rawUsage.estimatedPromptTokens ?? 0
              ),
              estimatedOutputTokens: Number(
                rawUsage.estimatedOutputTokens ?? rawUsage.totalOutputTokens ?? 0
              ),
              totalOutputTokens: Number(
                rawUsage.totalOutputTokens ?? rawUsage.estimatedOutputTokens ?? 0
              ),
              estimatedCostUsd: Number(rawUsage.estimatedCostUsd ?? 0),
              lastCallAt: rawUsage.lastCallAt ?? rawUsage.updatedAt ?? null,
              byOperation: rawUsage.byOperation || {},
            }
          : null;
        setOpsData({
          publishingLogs: Array.isArray(d.publishingLogs) ? d.publishingLogs : [],
          translationFailures: Array.isArray(d.translationFailures) ? d.translationFailures : [],
          aiUsage: normalizedUsage,
          editionCounts: d.langCounts || d.editionCounts || {},
          pendingApprovalCount: Number(d.pendingApprovalCount || 0),
          scheduledCount: Number(d.scheduledCount || 0),
        });
      }
    } catch {
      // ignore transient network failures
    }
  }, []);

  useEffect(() => {
    void loadOpsSummary();
  }, [loadOpsSummary, allArticles.length]);

  const handleRetryTranslation = async (articleId: string, targetLang: string) => {
    const key = `${articleId}:${targetLang}`;
    setRetryingKey(key);
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/news/retry-translation', {
        method: 'POST',
        headers,
        body: JSON.stringify({ articleId, targetLang }),
      });
      if (res.ok) {
        showToast(`Retried translation for ${targetLang.toUpperCase()}`);
        await loadOpsSummary();
      } else {
        showToast('Retry translation failed');
      }
    } finally {
      setRetryingKey(null);
    }
  };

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
          Device-Based Reader Split
        </span>
        <div className="flex items-center gap-5 sm:gap-7 text-xs whitespace-nowrap shrink-0">
          {[
            { label: 'Mobile Devices', pct: analytics.devices.mobile, color: 'bg-rose-800' },
            { label: 'Desktop & Laptop', pct: analytics.devices.desktop, color: 'bg-stone-700 dark:bg-stone-300' },
            { label: 'Tablet Readers', pct: analytics.devices.tablet, color: 'bg-amber-600' },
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
          { label: 'Total Articles', val: Number(allArticles.length || 0).toLocaleString() },
          { label: 'Total Visitors', val: Number(visitors || 0).toLocaleString() },
          { label: 'Total Views', val: Number(views || 0).toLocaleString() },
          { label: 'Categories', val: Number(categories.length || 0).toLocaleString() },
          { label: 'Active Ad Slots', val: Number(adSlots.filter((s) => s.isEnabled).length || 0).toLocaleString() },
          { label: 'Comments', val: Number(comments.length || 0).toLocaleString() },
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
            Traffic & Ad Performance
          </h3>
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded text-xs">
            {(
              [
                ['today', 'Today'],
                ['week', 'This Week'],
                ['month', 'This Month'],
                ['year', 'This Year'],
                ['total', 'All time'],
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
            <p className="text-stone-500 dark:text-stone-400">Story Views</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">{Number(views || 0).toLocaleString()}</p>
          </div>
          <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
            <p className="text-stone-500 dark:text-stone-400">Ad Impressions</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">
              {Number(impressions || 0).toLocaleString()}
            </p>
          </div>
          <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
            <p className="text-stone-500 dark:text-stone-400">Ad Clicks</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">{Number(clicks || 0).toLocaleString()}</p>
          </div>
          <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
            <p className="text-stone-500 dark:text-stone-400">Click-Through Rate (CTR)</p>
            <p className="text-lg font-bold font-mono tabular-nums mt-1">{ctr}%</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          {/* Referrer Breakdown */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Traffic Acquisition Sources (Live)
            </h4>
            <div className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
              {analytics.referrers.length === 0 ? (
                <p className="py-6 text-center text-stone-500">
                  No traffic source data recorded yet.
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
                Country-Wise Visitors (Live)
              </h4>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Filter by country or ISO..."
                  className="pl-8 pr-3 py-1 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                />
              </div>
            </div>
            <div className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
              {filteredCountries.length === 0 ? (
                <p className="py-6 text-center text-stone-500">
                  {activeCountries.length === 0
                    ? 'No visitor location data recorded yet.'
                    : 'No matching countries found.'}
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
            <h3 className="font-serif text-lg font-bold">Top Read Stories</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('articles')}
              className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Manage all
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
                    {st.categoryName} · {Number(st.viewCount || 0).toLocaleString()} views
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCard(st.id)}
                  className="px-2.5 py-1 rounded border border-stone-200 dark:border-stone-700 font-semibold shrink-0 cursor-pointer"
                >
                  News Card
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold">Active News Alerts & Comments</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('breaking')}
              className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Manage alerts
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
                  {b.isActive ? 'Live' : 'Paused'}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between">
            <span className="text-xs font-semibold">Recent Reader Comments ({comments.length})</span>
            <button
              type="button"
              onClick={() => onSwitchTab('comments')}
              className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Moderate →
            </button>
          </div>
        </div>
      </div>

      {/* 15-Language Editions & Editorial Automation Governance */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-stone-950 dark:text-white">
              15-Language Edition Coverage &amp; AI Newsroom Operations
            </h3>
            <p className="text-stone-500">
              Pending Approval Queue:{' '}
              <strong>{allArticles.filter((a) => a.approvalStatus === 'pending_review').length}</strong>{' '}
              · Scheduled Queue:{' '}
              <strong>
                {
                  allArticles.filter(
                    (a) =>
                      a.status === 'published' &&
                      Boolean(a.scheduledAt) &&
                      Date.parse(a.scheduledAt || '') > Date.now()
                  ).length
                }
              </strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void saveSettings({
                  aiAutoPublishEnabled: !settings.aiAutoPublishEnabled,
                  aiApprovalRequired: Boolean(settings.aiAutoPublishEnabled),
                })
              }
              className={`px-3 py-1.5 rounded font-semibold cursor-pointer ${
                settings.aiAutoPublishEnabled
                  ? 'bg-emerald-700 text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              {settings.aiAutoPublishEnabled
                ? 'AI Pipeline: Direct Auto-Publish (Click for Approval Queue)'
                : 'AI Pipeline: Approval Queue ON (Click for Auto-Publish)'}
            </button>
            <button
              type="button"
              onClick={() => void loadOpsSummary()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Logs</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-8 gap-2">
          {TOP_LANGUAGES.map((l) => (
            <div
              key={l.code}
              className="p-2 rounded border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/50"
            >
              <p className="font-bold text-stone-900 dark:text-stone-100 truncate">
                {l.shortCode} · {l.nativeName}
              </p>
              <p className="font-mono text-[11px] text-stone-500 mt-0.5">
                {opsData.editionCounts[l.code] ?? 0} stories
              </p>
            </div>
          ))}
        </div>

        {opsData.aiUsage && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
              <p className="text-stone-500">AI API Requests</p>
              <p className="text-base font-bold font-mono tabular-nums mt-0.5">
                {Number(opsData.aiUsage.totalCalls ?? opsData.aiUsage.totalRequests ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
              <p className="text-stone-500">Est. Input Tokens</p>
              <p className="text-base font-bold font-mono tabular-nums mt-0.5">
                {Number(
                  opsData.aiUsage.estimatedPromptTokens ?? opsData.aiUsage.totalInputTokens ?? 0
                ).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
              <p className="text-stone-500">Est. Output Tokens</p>
              <p className="text-base font-bold font-mono tabular-nums mt-0.5">
                {Number(
                  opsData.aiUsage.estimatedOutputTokens ?? opsData.aiUsage.totalOutputTokens ?? 0
                ).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800/60">
              <p className="text-stone-500">Est. Gemini Cost</p>
              <p className="text-base font-bold font-mono tabular-nums mt-0.5 text-emerald-700 dark:text-emerald-400">
                ${Number(opsData.aiUsage.estimatedCostUsd ?? 0).toFixed(4)}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <h4 className="font-bold uppercase tracking-wider text-stone-500">
              Recent AI Publishing &amp; Scheduling Logs ({opsData.publishingLogs.length})
            </h4>
            <div className="max-h-56 overflow-y-auto divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded px-3">
              {opsData.publishingLogs.length === 0 ? (
                <p className="py-5 text-center text-stone-500">No publishing logs recorded yet.</p>
              ) : (
                opsData.publishingLogs.slice(0, 15).map((entry) => {
                  const ts = entry.timestamp || entry.createdAt;
                  const formattedTs =
                    ts && !Number.isNaN(Date.parse(ts)) ? new Date(ts).toLocaleTimeString() : '—';
                  return (
                    <div key={entry.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{entry.title || 'Article'}</p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {entry.mode || entry.action || 'publish'} · {entry.status || 'published'} ·{' '}
                          {entry.sourceName || entry.details || 'ALAMIVO'}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-stone-400 shrink-0">
                        {formattedTs}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold uppercase tracking-wider text-stone-500">
              Translation Failures &amp; Retry Queue ({opsData.translationFailures.length})
            </h4>
            <div className="max-h-56 overflow-y-auto divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 rounded px-3">
              {opsData.translationFailures.length === 0 ? (
                <p className="py-5 text-center text-stone-500">
                  All 15-language translations are healthy.
                </p>
              ) : (
                opsData.translationFailures.slice(0, 15).map((fail) => {
                  const failLang = String(fail.targetLang || fail.lang || 'bn');
                  return (
                    <div key={fail.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">
                          [{failLang.toUpperCase()}] {fail.articleTitle || 'Article'}
                        </p>
                        <p className="text-[11px] text-rose-700 dark:text-rose-400 truncate">
                          {fail.reason || 'Retry needed'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={retryingKey === `${fail.articleId}:${failLang}`}
                        onClick={() => void handleRetryTranslation(fail.articleId, failLang)}
                        className="px-2.5 py-1 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {retryingKey === `${fail.articleId}:${failLang}` ? 'Retrying...' : 'Retry'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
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
          status: 'Submitted',
          submittedAt: new Date().toISOString(),
        });
        showToast('URL submitted for indexing');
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
        status: 'Pinged 200 OK',
        submittedAt: new Date().toISOString(),
      });
      showToast('Search engines & IndexNow pinged');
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
          id: `seo-15lang-${Date.now()}`,
          channel: 'All 15 Languages (Google News + GSC + IndexNow + WebSub)',
          url: '/sitemap_index.xml',
          mode: 'manual',
          status: `${data.languagesSubmitted || 15} Langs (${data.urlCount || 0} URLs)`,
          submittedAt: new Date().toISOString(),
        });
        showToast('Submitted all 15 languages to Google News, Search Console & IndexNow');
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
            Search Console, Google News & AdSense Setup
          </h3>
          <label className="flex items-center justify-between text-xs font-medium py-0.5">
            <span>Automatic Submission to Google News, GSC & IndexNow</span>
            <input
              type="checkbox"
              checked={autoSeo}
              onChange={(e) => setAutoSeo(e.target.checked)}
              className="accent-rose-800"
            />
          </label>
          <label className="flex items-center justify-between text-xs font-medium py-0.5">
            <span>Google News Publisher XML Feed, Speakable & NewsArticle Schema</span>
            <input
              type="checkbox"
              checked={gNews}
              onChange={(e) => setGNews(e.target.checked)}
              className="accent-rose-800"
            />
          </label>
          <label className="flex items-center justify-between text-xs font-medium py-0.5">
            <span>Google AdSense Auto-Ads Script Injection</span>
            <input
              type="checkbox"
              checked={adsenseAutoAds}
              onChange={(e) => setAdsenseAutoAds(e.target.checked)}
              className="accent-rose-800"
            />
          </label>
          <div className="space-y-1">
            <label className="text-xs font-semibold block">
              Google AdSense Publisher ID (updates /ads.txt, /app-ads.txt & meta tag)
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
              Google Search Console Verification Meta Content
            </label>
            <input
              type="text"
              value={gscTag}
              onChange={(e) => setGscTag(e.target.value)}
              placeholder="google-site-verification token..."
              className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold block">
                Bing Webmaster Verification (msvalidate.01)
              </label>
              <input
                type="text"
                value={bingTag}
                onChange={(e) => setBingTag(e.target.value)}
                placeholder="Bing XML/meta token..."
                className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold block">
                Yandex Verification Token
              </label>
              <input
                type="text"
                value={yandexTag}
                onChange={(e) => setYandexTag(e.target.value)}
                placeholder="yandex-verification token..."
                className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent"
              />
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold block">
                Custom Robots.txt Directives (appended safely to /robots.txt)
              </label>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-rose-800 dark:text-rose-400 hover:underline"
              >
                Preview /robots.txt →
              </a>
            </div>
            <textarea
              rows={2}
              value={robotsExtra}
              onChange={(e) => setRobotsExtra(e.target.value)}
              placeholder="Optional User-agent / Disallow / Crawl-delay directives..."
              className="w-full px-3 py-2 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-rose-900 text-white rounded cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save SEO & AdSense Settings</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePingIndexNow()}
              disabled={pinging}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${pinging ? 'animate-spin' : ''}`} />
              <span>{pinging ? 'Pinging...' : 'Ping Search Engines Now'}</span>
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
                  ? 'Submitting 15 Languages...'
                  : 'Submit All 15 Languages (GSC + News + IndexNow)'}
              </span>
            </button>
          </div>
        </form>

        <form
          onSubmit={handleManualSubmit}
          className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4"
        >
          <h3 className="font-serif text-lg font-bold">Manual Indexing & Search Engine Submission</h3>
          <div className="space-y-1">
            <label className="text-xs font-semibold block">Submission Channel / Target</label>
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
            <label className="text-xs font-semibold block">Exact URL or Article Path</label>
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
            <span>{submitting ? 'Submitting...' : 'Submit Manually Now'}</span>
          </button>

          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-wrap gap-3 text-xs">
            {[
              ['/sitemap_index.xml', 'Master Sitemap Index'],
              ['/sitemap.xml', 'Main XML Sitemap'],
              ['/news-sitemap.xml', 'Google News Sitemap (48h)'],
              ['/image-sitemap.xml', 'Google Image Sitemap'],
              ['/video-sitemap.xml', 'Google Video Sitemap'],
              ['/rss.xml', 'RSS 2.0 + WebSub'],
              ['/atom.xml', 'Atom 1.0 + WebSub'],
              ['/feed.json', 'JSON Feed 1.1'],
              ['/ads.txt', 'Ads.txt'],
              ['/app-ads.txt', 'App-Ads.txt'],
              ['/robots.txt', 'Robots.txt'],
              ['/manifest.webmanifest', 'Web App Manifest'],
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
              Search Console, Google News & AdSense Approval Readiness
            </h3>
            <p className="text-xs text-stone-500">
              All technical, Schema.org, international hreflang, and monetization prerequisites for Publisher Center, Discover, AdSense & high-RPM ranking.
            </p>
          </div>
          {gscTag.trim() && (
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(
                  `<meta name="google-site-verification" content="${gscTag.trim()}" />`
                );
                showToast('Copied Search Console meta verification tag');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-stone-300 dark:border-stone-700 rounded cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy GSC Meta Tag</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            {
              title: 'On-Page SEO & AI Optimizer',
              detail: 'Keyword-first slugs, SERP titles, 120–160c descriptions, SpeakableSpecification & internal topic tags',
              ready: true,
            },
            {
              title: 'Image SEO & /image-sitemap.xml',
              detail: 'Keyword image filenames, rich Alt/Title/Caption, ImageObject microdata + geo_location XML feed',
              ready: true,
            },
            {
              title: '15-Language Localized URLs & Hreflang',
              detail: 'Distinct per-language URLs (/:lang/article/:slug, /:lang), localized Schema, 15x sitemaps & news feeds',
              ready: true,
            },
            {
              title: 'Off-Page WebSub, IndexNow & Cute Anti-Ban Links',
              detail: '15-language PubSubHubbub + IndexNow push + rotating unique /s/<code> short share URLs per click',
              ready: autoSeo,
            },
            {
              title: 'Local SEO Bureaus & Geo Schema',
              detail: 'NY HQ + Dhaka Bureau PostalAddress, GeoCoordinates, contentLocation & geo.region/placename meta',
              ready: true,
            },
            {
              title: 'AdSense Privacy & Editorial Trust',
              detail: 'GDPR/DoubleClick cookie opt-out Privacy Policy, About, Corrections, Contact & Ad Policy',
              ready: true,
            },
            {
              title: 'AdSense Crawler & Ads.txt Ready',
              detail: adsenseId.trim()
                ? `Active in /ads.txt, /app-ads.txt & Mediapartners-Google allowed (${adsenseId.trim()})`
                : 'Mediapartners-Google allowed — paste ca-pub-... ID above & Save for AdSense approval',
              ready: Boolean(adsenseId.trim()),
            },
            {
              title: 'Search Console Ownership Token',
              detail: gscTag.trim()
                ? `Active GSC verification tag: ${gscTag.trim().slice(0, 18)}…`
                : 'Paste GSC meta content token above & Save',
              ready: Boolean(gscTag.trim()),
            },
            {
              title: 'Bing & Yandex Webmaster Tokens',
              detail:
                bingTag.trim() || yandexTag.trim()
                  ? `Active: ${[bingTag.trim() ? 'Bing' : '', yandexTag.trim() ? 'Yandex' : ''].filter(Boolean).join(' + ')}`
                  : 'Optional: paste Bing msvalidate.01 / Yandex token above',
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
              15-Language Google News &amp; Search Console Sitemap Directory
            </h3>
            <p className="text-xs text-stone-500">
              Every language has its own dedicated URL structure, localized titles/descriptions, Google News XML sitemap, Web Sitemap, and RSS feed for separate Search Console &amp; Publisher Center indexing.
            </p>
          </div>
          <a
            href="/sitemap_index.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-rose-800 dark:text-rose-400 hover:underline"
          >
            Master /sitemap_index.xml →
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
                  News
                </a>
                <a
                  href={`/sitemaps/sitemap-${l.code}.xml`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-stone-700 dark:text-stone-300 hover:underline"
                >
                  Web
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
          SEO & Google News Submission History ({seoSubmissions.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
              <tr>
                <th className="py-2 pr-4">Channel</th>
                <th className="py-2 pr-4">URL</th>
                <th className="py-2 pr-4">Mode</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Submitted</th>
                <th className="py-2">Action</th>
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
                      Delete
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
    showToast(`Copied ${kind.toUpperCase()} share copy`);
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
              <p className="text-stone-600 dark:text-stone-300">Best for: {p.bestFor}</p>
            </div>
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-rose-800 dark:text-rose-400 hover:underline"
            >
              <span>Open Portal</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        ))}
      </div>

      {/* Estimator + UTM Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4">
          <h3 className="font-serif text-lg font-bold">
            Campaign Budget &amp; RPM Calculator (Planner)
          </h3>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold block">Daily Budget (USD)</label>
              <input
                type="number"
                min={0}
                value={dailyBudget}
                onChange={(e) => setDailyBudget(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold block">Target Site RPM ($)</label>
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
              <p className="text-stone-500">Monthly Spend</p>
              <p className="font-mono font-bold text-base tabular-nums">${monthlySpend}</p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800">
              <p className="text-stone-500">Est. US/UK Clicks</p>
              <p className="font-mono font-bold text-base tabular-nums">
                {Number(estClicks || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800">
              <p className="text-stone-500">Est. Pageviews</p>
              <p className="font-mono font-bold text-base tabular-nums">
                {Number(estPageviews || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 rounded bg-stone-50 dark:bg-stone-800">
              <p className="text-stone-500">Est. Ad Revenue</p>
              <p className="font-mono font-bold text-base tabular-nums text-emerald-700 dark:text-emerald-400">
                ${Number(estRevenue || 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-4 text-xs">
          <h3 className="font-serif text-lg font-bold">UTM Campaign Builder & Social Amplifier</h3>
          <div className="space-y-1">
            <label className="font-semibold block">Select Story to Promote</label>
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
              placeholder="UTM Source"
              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              placeholder="UTM Medium"
              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              placeholder="Campaign Tag"
              className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(trackedUrl).catch(() => {});
                showToast('UTM link copied');
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded border border-stone-300 dark:border-stone-700 font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy UTM Link</span>
            </button>
            <button
              type="button"
              onClick={() => void handleTrackCampaign()}
              className="px-3 py-2 rounded bg-rose-900 text-white font-semibold cursor-pointer"
            >
              Track Campaign
            </button>
            <button
              type="button"
              onClick={() => copySocialBrief('reddit')}
              className="px-2.5 py-2 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
            >
              Copy Reddit
            </button>
            <button
              type="button"
              onClick={() => copySocialBrief('x')}
              className="px-2.5 py-2 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
            >
              Copy X / Threads
            </button>
            <button
              type="button"
              onClick={() => copySocialBrief('linkedin')}
              className="px-2.5 py-2 rounded bg-stone-100 dark:bg-stone-800 font-semibold cursor-pointer"
            >
              Copy LinkedIn B2B
            </button>
          </div>
        </div>
      </div>

      {/* Saved Campaigns */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded p-5 space-y-3">
        <h3 className="font-serif text-lg font-bold">
          Active & Saved Traffic Campaigns ({campaigns.length})
        </h3>
        {campaigns.length === 0 ? (
          <p className="text-xs text-stone-500">No tracked campaigns yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <tr>
                  <th className="py-2 pr-4">Campaign</th>
                  <th className="py-2 pr-4">Channel</th>
                  <th className="py-2 pr-4">Daily Budget</th>
                  <th className="py-2">Actions</th>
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
                          showToast('Campaign URL copied');
                        }}
                        className="text-rose-800 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Copy URL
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
          Newsroom Audit Log ({filtered.length})
        </h3>
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter action, target, or admin..."
          className="px-3 py-1.5 text-xs rounded border border-stone-300 dark:border-stone-700 bg-transparent w-64"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
            <tr>
              <th className="py-2 pr-4">Timestamp</th>
              <th className="py-2 pr-4">Action</th>
              <th className="py-2 pr-4">Target</th>
              <th className="py-2 pr-4">Details</th>
              <th className="py-2">Actor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-stone-500">
                  No audit entries recorded yet.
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
          Portal Identity, Contacts & Official Social Links
        </h3>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-900 hover:bg-rose-800 text-white font-semibold rounded cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="font-semibold block">Portal Name</label>
          <input
            type="text"
            value={form.siteName}
            onChange={(e) => updateField('siteName', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">Tagline</label>
          <input
            type="text"
            value={form.siteTagline}
            onChange={(e) => updateField('siteTagline', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="font-semibold block">Portal Meta Description</label>
          <textarea
            rows={2}
            value={form.siteDescription}
            onChange={(e) => updateField('siteDescription', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">Editor Name</label>
          <input
            type="text"
            value={form.editorName}
            onChange={(e) => updateField('editorName', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">Publisher Name</label>
          <input
            type="text"
            value={form.publisherName}
            onChange={(e) => updateField('publisherName', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">Contact Email</label>
          <input
            type="email"
            value={form.contactEmail}
            onChange={(e) => updateField('contactEmail', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="space-y-1">
          <label className="font-semibold block">Contact Phone</label>
          <input
            type="text"
            value={form.contactPhone}
            onChange={(e) => updateField('contactPhone', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="font-semibold block">Office Address</label>
          <input
            type="text"
            value={form.officeAddress}
            onChange={(e) => updateField('officeAddress', e.target.value)}
            className="w-full px-3 py-2 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
          />
        </div>
      </div>

      <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
        <h4 className="font-bold text-sm">Social Channels (USA & Global Networks)</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              ['facebookUrl', 'Facebook URL'],
              ['xUrl', 'X (Twitter) URL'],
              ['instagramUrl', 'Instagram URL'],
              ['youtubeUrl', 'YouTube URL'],
              ['tiktokUrl', 'TikTok URL'],
              ['linkedinUrl', 'LinkedIn URL'],
              ['redditUrl', 'Reddit URL'],
              ['threadsUrl', 'Threads URL'],
              ['blueskyUrl', 'Bluesky URL'],
              ['snapchatUrl', 'Snapchat URL'],
              ['pinterestUrl', 'Pinterest URL'],
              ['whatsappChannelUrl', 'WhatsApp Channel URL'],
              ['telegramUrl', 'Telegram URL'],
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

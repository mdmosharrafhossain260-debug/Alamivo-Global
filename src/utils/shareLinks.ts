import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../types';

const RANDOM_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';

export const SHARE_CHANNELS = [
  'Facebook',
  'X',
  'WhatsApp',
  'Telegram',
  'LinkedIn',
  'Threads',
  'Bluesky',
  'Reddit',
  'Pinterest',
  'Email',
  'Copy',
] as const;

export type ShareChannelKey = (typeof SHARE_CHANNELS)[number];

export function randomCuteSalt(len = 4): string {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += RANDOM_ALPHABET[Math.floor(Math.random() * RANDOM_ALPHABET.length)];
  }
  return out;
}

export function buildFallbackShortUrl(origin: string, articleId: string, lang: string): string {
  const safeId = encodeURIComponent(articleId);
  const langTag = lang && lang !== 'en' ? `${lang}-` : '';
  return `${origin}/a/${safeId}/${langTag}${randomCuteSalt(4)}`;
}

async function fetchShortLinkBatch(
  articleId: string,
  lang: string,
  count: number
): Promise<string[]> {
  try {
    const res = await fetch('/api/share-links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ articleId, lang, count }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { urls?: string[] };
    return Array.isArray(data.urls) ? data.urls.filter(Boolean) : [];
  } catch {
    return [];
  }
}

export async function generateFreshUniqueShortUrl(
  articleId: string,
  lang: string
): Promise<string> {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alamivo.com';
  const batch = await fetchShortLinkBatch(articleId, lang, 1);
  return batch[0] || buildFallbackShortUrl(origin, articleId, lang);
}

function buildInitialChannelMap(origin: string, articleId: string, lang: string): Record<ShareChannelKey, string> {
  const map = {} as Record<ShareChannelKey, string>;
  for (const ch of SHARE_CHANNELS) {
    map[ch] = buildFallbackShortUrl(origin, articleId, lang);
  }
  return map;
}

export function useRotatingShareLinks(articleId: string, language: LanguageCode) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alamivo.com';
  const [channelUrls, setChannelUrls] = useState<Record<ShareChannelKey, string>>(() =>
    buildInitialChannelMap(origin, articleId, language)
  );
  const reservePoolRef = useRef<string[]>([]);
  const fetchingRef = useRef(false);
  const activeKeyRef = useRef(`${articleId}:${language}`);

  const refillPool = useCallback(
    async (targetCount = 16) => {
      if (fetchingRef.current) return;
      fetchingRef.current = true;
      const key = `${articleId}:${language}`;
      try {
        const urls = await fetchShortLinkBatch(articleId, language, targetCount);
        if (activeKeyRef.current !== key || urls.length === 0) return;
        reservePoolRef.current.push(...urls);
      } finally {
        fetchingRef.current = false;
      }
    },
    [articleId, language]
  );

  // Assign a fresh cute /s/<code> short link to every single social channel when article/lang changes
  useEffect(() => {
    const key = `${articleId}:${language}`;
    activeKeyRef.current = key;
    reservePoolRef.current = [];
    setChannelUrls(buildInitialChannelMap(origin, articleId, language));

    let mounted = true;
    void fetchShortLinkBatch(articleId, language, SHARE_CHANNELS.length + 8).then((urls) => {
      if (!mounted || activeKeyRef.current !== key || urls.length === 0) return;
      const nextMap = {} as Record<ShareChannelKey, string>;
      SHARE_CHANNELS.forEach((ch, idx) => {
        nextMap[ch] = urls[idx] || buildFallbackShortUrl(origin, articleId, language);
      });
      reservePoolRef.current = urls.slice(SHARE_CHANNELS.length);
      setChannelUrls(nextMap);
    });
    return () => {
      mounted = false;
    };
  }, [origin, articleId, language]);

  const popFreshUrl = useCallback((): string => {
    const fromPool = reservePoolRef.current.shift();
    if (reservePoolRef.current.length < 6) {
      void refillPool(14);
    }
    return fromPool || buildFallbackShortUrl(origin, articleId, language);
  }, [origin, articleId, language, refillPool]);

  const rotateChannel = useCallback(
    (channel: ShareChannelKey) => {
      const nextUrl = popFreshUrl();
      setChannelUrls((prev) => ({
        ...prev,
        [channel]: nextUrl,
      }));
      return nextUrl;
    },
    [popFreshUrl]
  );

  const rotateAllChannels = useCallback(() => {
    setChannelUrls((prev) => {
      const next = { ...prev };
      for (const ch of SHARE_CHANNELS) {
        next[ch] = popFreshUrl();
      }
      return next;
    });
  }, [popFreshUrl]);

  return {
    channelUrls,
    copyUrl: channelUrls.Copy,
    rotateChannel,
    rotateAllChannels,
  };
}

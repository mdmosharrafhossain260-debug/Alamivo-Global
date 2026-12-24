import { lookupDictionaryExact } from '../data/languageDictionaries';

let browserGtxBlockedUntil = 0;
let browserC5BlockedUntil = 0;
let browserMmBlockedUntil = 0;

function splitTextForMt(text: string, maxChars: number): string[] {
  const clean = text.trim();
  if (clean.length <= maxChars) return [clean];
  const paragraphs = clean.split(/(\n\n|\n|<\/p>)/);
  const chunks: string[] = [];
  let buf = '';
  for (const part of paragraphs) {
    if (!part) continue;
    if ((buf + part).length > maxChars && buf.trim()) {
      chunks.push(buf.trim());
      buf = part;
    } else {
      buf += part;
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  // If any single chunk still exceeds maxChars, split on sentence boundaries
  const finalOut: string[] = [];
  for (const c of chunks) {
    if (c.length <= maxChars) {
      finalOut.push(c);
      continue;
    }
    const sentences = c.match(/[^.!?।。]+[.!?।。]*\s*/g) || [c];
    let cur = '';
    for (const s of sentences) {
      if ((cur + s).length > maxChars && cur.trim()) {
        finalOut.push(cur.trim());
        cur = s;
      } else {
        cur += s;
      }
    }
    if (cur.trim()) finalOut.push(cur.trim());
  }
  return finalOut;
}

async function translateViaBrowserGtx(text: string, targetLang: string): Promise<string> {
  if (Date.now() < browserGtxBlockedUntil) return '';
  const tl = targetLang === 'zh' ? 'zh-CN' : targetLang;
  const parts = splitTextForMt(text, 1200);
  const sep = text.includes('</p>') ? '\n' : '\n\n';
  const out: string[] = [];
  for (const part of parts) {
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
        tl
      )}&dt=t&q=${encodeURIComponent(part)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (res.status === 429 || res.status === 403) {
        browserGtxBlockedUntil = Date.now() + 3 * 60_000;
        return '';
      }
      if (!res.ok) return '';
      const data = (await res.json()) as unknown;
      if (!Array.isArray(data) || !Array.isArray(data[0])) return '';
      const joined = (data[0] as unknown[])
        .map((chunk) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
        .join('')
        .trim();
      if (!joined) return '';
      out.push(joined);
    } catch {
      browserGtxBlockedUntil = Date.now() + 60_000;
      return '';
    }
  }
  return out.join(sep).trim();
}

async function translateViaBrowserClients5(text: string, targetLang: string): Promise<string> {
  if (Date.now() < browserC5BlockedUntil) return '';
  const tl = targetLang === 'zh' ? 'zh-CN' : targetLang;
  const parts = splitTextForMt(text, 1200);
  const sep = text.includes('</p>') ? '\n' : '\n\n';
  const out: string[] = [];
  for (const part of parts) {
    try {
      const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=${encodeURIComponent(
        tl
      )}&q=${encodeURIComponent(part)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (res.status === 429 || res.status === 403) {
        browserC5BlockedUntil = Date.now() + 3 * 60_000;
        return '';
      }
      if (!res.ok) return '';
      const data = (await res.json()) as unknown;
      const first = Array.isArray(data) ? data[0] : null;
      const tr =
        typeof first === 'string'
          ? first.trim()
          : Array.isArray(first) && typeof first[0] === 'string'
          ? first[0].trim()
          : '';
      if (!tr) return '';
      out.push(tr);
    } catch {
      browserC5BlockedUntil = Date.now() + 60_000;
      return '';
    }
  }
  return out.join(sep).trim();
}

async function translateViaBrowserMyMemory(text: string, targetLang: string): Promise<string> {
  if (Date.now() < browserMmBlockedUntil) return '';
  const tl = targetLang === 'zh' ? 'zh-CN' : targetLang;
  const parts = splitTextForMt(text, 440);
  const sep = text.includes('</p>') ? '\n' : '\n\n';
  const out: string[] = [];
  for (const part of parts) {
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        part
      )}&langpair=en|${encodeURIComponent(tl)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.status === 429) {
        browserMmBlockedUntil = Date.now() + 5 * 60_000;
        return '';
      }
      if (!res.ok) return '';
      const data = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      if (data?.responseStatus === 429) {
        browserMmBlockedUntil = Date.now() + 5 * 60_000;
        return '';
      }
      const tr = String(data?.responseData?.translatedText || '').trim();
      if (!tr || /^MYMEMORY WARNING/i.test(tr)) return '';
      out.push(tr);
    } catch {
      browserMmBlockedUntil = Date.now() + 60_000;
      return '';
    }
  }
  return out.join(sep).trim();
}

/**
 * Translates a single text item directly from the visitor's browser using:
 *  1) Exact 15-language newsroom dictionary (0ms)
 *  2) Google Translate GTX (CORS-enabled neural MT on visitor's own clean IP)
 *  3) Google Clients5 dictionary-chrome endpoint
 *  4) MyMemory public CORS API
 * Only invoked as a resilient fallback when server-side Gemini/MT does not return a translation.
 */
export async function translateSingleInBrowser(
  targetLang: string,
  text: string
): Promise<string> {
  const clean = String(text || '').trim();
  if (!clean || targetLang === 'en') return '';

  const dictHit = lookupDictionaryExact(targetLang, clean);
  if (dictHit) return dictHit;

  const gtx = await translateViaBrowserGtx(clean, targetLang);
  if (gtx && gtx.toLowerCase() !== clean.toLowerCase()) return gtx;

  const c5 = await translateViaBrowserClients5(clean, targetLang);
  if (c5 && c5.toLowerCase() !== clean.toLowerCase()) return c5;

  const mm = await translateViaBrowserMyMemory(clean, targetLang);
  if (mm && mm.toLowerCase() !== clean.toLowerCase()) return mm;

  return '';
}

/**
 * Translates missing items with bounded browser concurrency (4 parallel requests).
 */
export async function translateBatchInBrowserFallback(
  targetLang: string,
  items: Array<{ key: string; text: string }>,
  concurrency = 4
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (!items.length || targetLang === 'en') return out;
  if (
    Date.now() < browserGtxBlockedUntil &&
    Date.now() < browserC5BlockedUntil &&
    Date.now() < browserMmBlockedUntil
  ) {
    // Still run 0ms dictionary lookups
    for (const it of items) {
      const hit = lookupDictionaryExact(targetLang, it.text);
      if (hit) out[it.key] = hit;
    }
    return out;
  }

  let cursor = 0;
  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < items.length) {
        const current = items[cursor++];
        const tr = await translateSingleInBrowser(targetLang, current.text);
        if (tr) out[current.key] = tr;
      }
    })
  );
  return out;
}

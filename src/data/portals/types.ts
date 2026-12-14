export interface HighCpmPortal {
  id: string;
  rank: number;
  countryCode: string;
  countryName: string;
  cpmTier: string;
  portalName: string;
  domain: string;
  feedUrl: string;
  defaultCategory: string;
}

export interface HighCpmCountryGroup {
  rank: number;
  countryCode: string;
  countryName: string;
  cpmTier: string;
  languageCode?: string;
  portals: HighCpmPortal[];
}

export type RawPortalTuple = [
  portalName: string,
  domain: string,
  feedUrl: string,
  defaultCategory: string,
];

function ensureHttps(u: string): string {
  const s = u.trim();
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

export function buildCountryGroup(
  countryRank: number,
  countryCode: string,
  countryName: string,
  cpmTier: string,
  entries: RawPortalTuple[],
  languageCode?: string
): HighCpmCountryGroup {
  return {
    rank: countryRank,
    countryCode,
    countryName,
    cpmTier,
    languageCode,
    portals: entries.slice(0, 20).map(([portalName, domain, feedUrl, defaultCategory], idx) => ({
      id: `portal-${countryCode.toLowerCase()}-${idx + 1}`,
      rank: idx + 1,
      countryCode,
      countryName,
      cpmTier,
      portalName,
      domain: ensureHttps(domain),
      feedUrl: ensureHttps(feedUrl),
      defaultCategory,
    })),
  };
}

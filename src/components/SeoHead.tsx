import { useEffect } from 'react';
import { useNews } from '../context/NewsContext';
import { TOP_LANGUAGES } from '../data/translations';
import {
  buildAbsoluteLocalizedUrl,
  buildAutoSeoForArticle,
  buildLocalizedOrigin,
  buildLocalizedPath,
  clipSeoTitleForLang,
  deriveGeoFromArticle,
  getEligibleLangCodesForArticle,
  supportsSubdomainRouting,
} from '../utils/seo';

function upsertMetaByName(name: string, content: string) {
  let el = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertMetaByProperty(property: string, content: string) {
  let el = document.head.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkRel(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function normalizeAdsenseClientId(raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (clean.startsWith('ca-pub-')) return clean;
  if (clean.startsWith('pub-')) return `ca-${clean}`;
  if (/^\d{10,20}$/.test(clean)) return `ca-pub-${clean}`;
  return clean;
}

export function SeoHead() {
  const { articles, categories, route, routeParam, settings, language, langMeta, workspaceLoaded } =
    useNews();

  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://alamivo.com';
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    const isShortShareRoute =
      currentPath.startsWith('/s/') || currentPath.startsWith('/a/');

    const siteName =
      language === 'en'
        ? settings.siteName || langMeta.brandName || 'ALAMIVO'
        : langMeta.brandName || settings.siteName || 'ALAMIVO';
    const baseDescription =
      language === 'en'
        ? settings.siteDescription ||
          langMeta.siteDescription ||
          'Independent global digital journalism, breaking reports, business, technology, and broadsheet e-paper.'
        : langMeta.siteDescription ||
          settings.siteDescription ||
          'Independent global digital journalism.';

    const sameAs = [
      settings.facebookUrl,
      settings.xUrl,
      settings.instagramUrl,
      settings.youtubeUrl,
      settings.tiktokUrl,
      settings.linkedinUrl,
      settings.redditUrl,
      settings.threadsUrl,
      settings.blueskyUrl,
      settings.pinterestUrl,
      settings.telegramUrl,
      settings.whatsappChannelUrl,
    ].filter((u) => Boolean(u && u.startsWith('http')));

    const toAbsoluteUrl = (raw?: string): string => {
      if (!raw) return `${origin}/favicon.svg`;
      if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
      return `${origin}${raw.startsWith('/') ? '' : '/'}${raw}`;
    };

    const mainOrigin = buildLocalizedOrigin(origin, 'en');
    const editionOrigin = buildLocalizedOrigin(origin, language);
    const useSubdomains =
      typeof window !== 'undefined' && supportsSubdomainRouting(window.location.hostname);

    const newsOrgSchema = {
      '@type': 'NewsMediaOrganization',
      '@id': `${mainOrigin}/#organization`,
      name: siteName,
      url: mainOrigin,
      foundingDate: '2018-01-01',
      areaServed: 'Worldwide',
      logo: {
        '@type': 'ImageObject',
        url: `${mainOrigin}/favicon.svg`,
      },
      location: [
        {
          '@type': 'Place',
          name: `${siteName} Global Headquarters`,
          address: {
            '@type': 'PostalAddress',
            streetAddress: '125 Meridian Avenue, Suite 1400',
            addressLocality: 'New York',
            addressRegion: 'NY',
            postalCode: '10001',
            addressCountry: 'US',
          },
          geo: { '@type': 'GeoCoordinates', latitude: 40.7128, longitude: -74.006 },
        },
        {
          '@type': 'Place',
          name: `${siteName} Regional Bureau`,
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Kawran Bazar',
            addressLocality: 'Dhaka',
            postalCode: '1215',
            addressCountry: 'BD',
          },
          geo: { '@type': 'GeoCoordinates', latitude: 23.7509, longitude: 90.3935 },
        },
      ],
      publishingPrinciples: buildAbsoluteLocalizedUrl(origin, '/editorial-policy', language),
      correctionsPolicy: buildAbsoluteLocalizedUrl(origin, '/corrections-policy', language),
      verificationFactCheckingPolicy: buildAbsoluteLocalizedUrl(origin, '/editorial-policy', language),
      diversityPolicy: buildAbsoluteLocalizedUrl(origin, '/about', language),
      ownershipFundingInfo: buildAbsoluteLocalizedUrl(origin, '/about', language),
      actionableFeedbackPolicy: buildAbsoluteLocalizedUrl(origin, '/contact', language),
      privacyPolicy: buildAbsoluteLocalizedUrl(origin, '/privacy-policy', language),
      masthead: buildAbsoluteLocalizedUrl(origin, '/about', language),
      ethicsPolicy: buildAbsoluteLocalizedUrl(origin, '/editorial-policy', language),
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'editorial newsroom',
        email: settings.contactEmail || 'newsdesk@alamivo.com',
        telephone: settings.contactPhone || undefined,
      },
      sameAs,
    };

    const websiteSchema = {
      '@type': 'WebSite',
      '@id': `${editionOrigin}/#website`,
      url: editionOrigin,
      name: siteName,
      description: baseDescription,
      publisher: { '@id': `${mainOrigin}/#organization` },
      inLanguage: langMeta.locale || 'en-US',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${buildAbsoluteLocalizedUrl(origin, '/search', language)}?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    };

    let pageTitle = `${langMeta.brandName} | ${langMeta.tagline}`;
    let pageDescription = baseDescription;
    let baseCanonicalPath = '/';
    let shortlinkUrl = '';
    let ogType: 'website' | 'article' = 'website';
    let ogImage = toAbsoluteUrl(articles[0]?.featuredImage);
    let ogImageAlt = articles[0]?.imageAlt || articles[0]?.title || `${siteName} Front Page`;
    let keywords = `${siteName}, ${(categories.slice(0, 6).map((c) => c.name)).join(', ')}`;
    let robotsContent =
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    let geoRegion = 'US-NY';
    let geoPlacename = 'New York, United States';
    let articleMeta: {
      publishedTime?: string;
      modifiedTime?: string;
      section?: string;
      author?: string;
      tags?: string[];
    } = {};

    let canonicalOverrideUrl = '';
    let eligibleHreflangs: string[] = TOP_LANGUAGES.map((l) => l.code);
    let prevPageUrl = '';
    let nextPageUrl = '';
    const extraGraph: Array<Record<string, unknown>> = [];

    if (route === 'admin') {
      pageTitle = `Newsroom CMS | ${siteName}`;
      baseCanonicalPath = '/admin';
      robotsContent = 'noindex, nofollow';
    } else if (route === 'not-found') {
      pageTitle = `Page Not Found | ${siteName}`;
      pageDescription = `The requested page could not be found on ${siteName}.`;
      baseCanonicalPath = currentPath || '/';
      robotsContent = 'noindex, follow';
    } else if (route === 'article') {
      const found = articles.find((a) => a.slug === routeParam || a.id === routeParam);
      if (!found) {
        if (workspaceLoaded) {
          pageTitle = `Article Not Found | ${siteName}`;
          pageDescription = `This article is unavailable or has moved on ${siteName}.`;
          baseCanonicalPath = `/article/${routeParam || 'missing'}`;
          robotsContent = 'noindex, follow';
        }
      } else {
        eligibleHreflangs = getEligibleLangCodesForArticle(found);
        const rawOverride = (found.canonicalOverride || '').trim();
        if (/^https?:\/\/[^/\s]+/i.test(rawOverride)) {
          canonicalOverrideUrl = rawOverride;
        }
        const enriched =
          language === 'en'
            ? buildAutoSeoForArticle(found, siteName)
            : {
                ...found,
                slug: found.slug || found.id,
                seoTitle: found.seoTitle || clipSeoTitleForLang(found.title, siteName),
                seoDescription:
                  found.seoDescription || found.excerpt.slice(0, 158) || baseDescription,
                imageAlt: found.imageAlt || found.imageCaption || `${found.title} — ${siteName}`,
              };
        const derivedGeo = deriveGeoFromArticle(enriched);
        geoRegion = derivedGeo.region;
        geoPlacename = derivedGeo.placename;
        pageTitle = enriched.seoTitle || clipSeoTitleForLang(enriched.title, siteName);
        pageDescription = enriched.seoDescription || enriched.excerpt || baseDescription;
        baseCanonicalPath = `/article/${enriched.slug}`;
        const localizedCanonical =
          canonicalOverrideUrl || buildAbsoluteLocalizedUrl(origin, baseCanonicalPath, language);
        shortlinkUrl = `${editionOrigin}/a/${enriched.id}`;
        ogType = 'article';
        ogImage = toAbsoluteUrl(enriched.featuredImage);
        ogImageAlt = enriched.imageAlt || enriched.imageCaption || enriched.title;
        keywords = (enriched.tags || []).join(', ') || keywords;
        articleMeta = {
          publishedTime: enriched.publishedAt,
          modifiedTime: enriched.updatedAt || enriched.publishedAt,
          section: enriched.categoryName,
          author: enriched.authorName || siteName,
          tags: enriched.tags,
        };
        const plainBody = `${enriched.excerpt || ''} ${enriched.content || ''}`
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const wordCount = plainBody ? plainBody.split(' ').length : 180;
        const pubYear = new Date(enriched.publishedAt || Date.now()).getFullYear();

        const imageObj = {
          '@type': 'ImageObject',
          url: ogImage,
          contentUrl: ogImage,
          width: 1200,
          height: 675,
          representativeOfPage: true,
          caption: enriched.imageCaption || enriched.title,
          description: ogImageAlt,
          creator: {
            '@type': 'Organization',
            name: enriched.imagePhotographer || `${siteName}`,
          },
        };

        extraGraph.push({
          '@type': 'NewsArticle',
          '@id': `${localizedCanonical}#article`,
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': localizedCanonical,
          },
          headline: enriched.title.slice(0, 110),
          description: pageDescription,
          thumbnailUrl: ogImage,
          wordCount,
          image: [imageObj],
          associatedMedia: imageObj,
          contentLocation: {
            '@type': 'Place',
            name: geoPlacename,
          },
          about: (enriched.tags || []).slice(0, 5).map((name) => ({ '@type': 'Thing', name })),
          datePublished: enriched.publishedAt,
          dateModified: enriched.updatedAt || enriched.publishedAt,
          copyrightYear: pubYear,
          copyrightHolder: { '@id': `${mainOrigin}/#organization` },
          author: {
            '@type': 'Person',
            name: enriched.authorName || `${siteName}`,
            jobTitle: enriched.authorDesignation || 'Correspondent',
            url: buildAbsoluteLocalizedUrl(origin, '/about', language),
          },
          publisher: { '@id': `${mainOrigin}/#organization` },
          articleSection: enriched.categoryName,
          keywords,
          isAccessibleForFree: true,
          inLanguage: langMeta.locale || 'en-US',
          speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['h1', 'article p'],
          },
        });

        extraGraph.push({
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: siteName,
              item: buildAbsoluteLocalizedUrl(origin, '/', language),
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: enriched.categoryName,
              item: buildAbsoluteLocalizedUrl(origin, `/category/${enriched.categoryId}`, language),
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: enriched.title,
              item: localizedCanonical,
            },
          ],
        });
      }
    } else if (route === 'category') {
      const [slug] = (routeParam || '').split('::');
      const cat = categories.find((c) => c.slug === slug || c.id === slug);
      if (!cat) {
        pageTitle = `Category Not Found | ${siteName}`;
        pageDescription = `This section is unavailable on ${siteName}.`;
        baseCanonicalPath = `/category/${slug || 'missing'}`;
        robotsContent = 'noindex, follow';
      } else {
        pageTitle = `${cat.name} | ${siteName}`;
        pageDescription =
          cat.description || `${cat.name} — ${baseDescription}`;
        baseCanonicalPath = `/category/${cat.slug}`;
        const localizedCanonical = buildAbsoluteLocalizedUrl(origin, baseCanonicalPath, language);
        const catArticles = articles.filter((a) => a.categoryId === cat.id).slice(0, 10);
        if (catArticles[0]?.featuredImage) {
          ogImage = toAbsoluteUrl(catArticles[0].featuredImage);
          ogImageAlt = catArticles[0].imageAlt || catArticles[0].title;
        }
        if (cat.id === 'bangladesh') {
          geoRegion = 'BD';
          geoPlacename = 'Dhaka, Bangladesh';
        }
        keywords = `${cat.name}, ${siteName}, ${(catArticles.slice(0, 3).map((a) => a.focusKeyword || a.title)).join(', ')}`;
        extraGraph.push({
          '@type': 'CollectionPage',
          name: `${cat.name} | ${siteName}`,
          url: localizedCanonical,
          description: pageDescription,
          inLanguage: langMeta.locale || 'en-US',
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: catArticles.map((a, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: buildAbsoluteLocalizedUrl(origin, `/article/${a.slug}`, language),
              name: a.title,
            })),
          },
        });
        extraGraph.push({
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: siteName,
              item: buildAbsoluteLocalizedUrl(origin, '/', language),
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: cat.name,
              item: localizedCanonical,
            },
          ],
        });
      }
    } else if (route === 'latest') {
      const searchParams =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const currentPage = Math.max(1, Number.parseInt(searchParams?.get('page') || '1', 10) || 1);
      const totalPages = Math.max(1, Math.ceil(articles.length / 100));
      const clampedPage = Math.min(currentPage, totalPages);
      pageTitle =
        clampedPage > 1
          ? `${langMeta.brandName} — ${langMeta.tagline} (Page ${clampedPage})`
          : `${langMeta.brandName} — ${langMeta.tagline}`;
      pageDescription = baseDescription;
      baseCanonicalPath = clampedPage > 1 ? `/latest?page=${clampedPage}` : '/latest';
      const localizedLatest = buildAbsoluteLocalizedUrl(origin, '/latest', language);
      if (clampedPage > 1) {
        prevPageUrl = clampedPage === 2 ? localizedLatest : `${localizedLatest}?page=${clampedPage - 1}`;
      }
      if (clampedPage < totalPages) {
        nextPageUrl = `${localizedLatest}?page=${clampedPage + 1}`;
      }
    } else if (route === 'breaking') {
      pageTitle = `${langMeta.brandName} — ${langMeta.tagline}`;
      pageDescription = baseDescription;
      baseCanonicalPath = '/breaking';
    } else if (route === 'epaper') {
      pageTitle = `${langMeta.brandName} — E-Paper`;
      pageDescription = baseDescription;
      baseCanonicalPath = '/epaper';
    } else if (route === 'photo-gallery') {
      pageTitle = `${langMeta.brandName} — Visual Stories`;
      baseCanonicalPath = '/photos';
    } else if (route === 'video') {
      pageTitle = `${langMeta.brandName} — Video Briefings`;
      baseCanonicalPath = '/videos';
    } else if (route === 'search') {
      pageTitle = routeParam ? `${routeParam} | ${siteName}` : `Search | ${siteName}`;
      baseCanonicalPath = routeParam ? `/search?q=${encodeURIComponent(routeParam)}` : '/search';
      robotsContent = 'noindex, follow';
    } else if (route !== 'home') {
      const routeTitleMap: Record<string, string> = {
        about: 'About Us & Masthead',
        contact: 'Contact & Newsroom Desks',
        'editorial-policy': 'Editorial Standards & Policy',
        'corrections-policy': 'Corrections & Accuracy Policy',
        'privacy-policy': 'Privacy & Cookie Policy',
        terms: 'Terms of Service',
        'ad-policy': 'Advertising & Sponsored Content Policy',
      };
      pageTitle = `${routeTitleMap[route] || 'Information'} | ${siteName}`;
      baseCanonicalPath = `/${route}`;
    } else {
      const topList = articles.slice(0, 10);
      extraGraph.push({
        '@type': 'CollectionPage',
        name: pageTitle,
        url: buildAbsoluteLocalizedUrl(origin, '/', language),
        description: pageDescription,
        inLanguage: langMeta.locale || 'en-US',
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: topList.map((a, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: buildAbsoluteLocalizedUrl(origin, `/article/${a.slug}`, language),
            name: a.title,
          })),
        },
      });
    }

    if (isShortShareRoute) {
      robotsContent = 'noindex, follow';
    }

    const localizedCanonicalPath =
      route === 'admin'
        ? '/admin'
        : route === 'search'
        ? `${buildLocalizedPath('/search', language, useSubdomains)}${routeParam ? `?q=${encodeURIComponent(routeParam)}` : ''}`
        : buildLocalizedPath(baseCanonicalPath.split('?')[0], language, useSubdomains) +
          (baseCanonicalPath.includes('?') ? `?${baseCanonicalPath.split('?')[1]}` : '');

    const canonicalUrl =
      canonicalOverrideUrl ||
      (route === 'admin'
        ? `${mainOrigin}/admin`
        : `${editionOrigin}${localizedCanonicalPath}`);
    const ogUrl =
      isShortShareRoute && typeof window !== 'undefined'
        ? window.location.href
        : canonicalUrl;
    const adsenseClient = normalizeAdsenseClientId(settings.adsensePublisherId);

    document.title = pageTitle;
    upsertLinkRel('canonical', canonicalUrl);
    upsertLinkRel('shortlink', shortlinkUrl);
    upsertLinkRel('hub', 'https://pubsubhubbub.appspot.com/');
    upsertMetaByName('description', pageDescription);
    upsertMetaByName('keywords', keywords);
    upsertMetaByName('news_keywords', keywords);
    upsertMetaByName('robots', robotsContent);
    upsertMetaByName('googlebot-news', robotsContent);
    upsertMetaByName('geo.region', geoRegion);
    upsertMetaByName('geo.placename', geoPlacename);
    upsertMetaByName('google-site-verification', (settings.gscVerificationTag || '').trim());
    upsertMetaByName('msvalidate.01', (settings.bingVerificationTag || '').trim());
    upsertMetaByName('yandex-verification', (settings.yandexVerificationTag || '').trim());
    upsertMetaByName('google-adsense-account', adsenseClient);

    upsertMetaByProperty('og:site_name', siteName);
    upsertMetaByProperty('og:type', ogType);
    upsertMetaByProperty('og:title', pageTitle);
    upsertMetaByProperty('og:description', pageDescription);
    upsertMetaByProperty('og:url', ogUrl);
    upsertMetaByProperty('og:locale', (langMeta.locale || 'en-US').replace('-', '_'));
    upsertMetaByProperty('og:image', ogImage);
    upsertMetaByProperty('og:image:width', '1200');
    upsertMetaByProperty('og:image:height', '675');
    upsertMetaByProperty('og:image:alt', ogImageAlt);

    upsertMetaByProperty('article:published_time', articleMeta.publishedTime || '');
    upsertMetaByProperty('article:modified_time', articleMeta.modifiedTime || '');
    upsertMetaByProperty('article:section', articleMeta.section || '');
    upsertMetaByProperty('article:author', articleMeta.author || '');

    document.head
      .querySelectorAll('[data-alamivo-seo-extra="true"]')
      .forEach((n) => n.remove());

    if (route !== 'admin') {
      for (const l of TOP_LANGUAGES) {
        if (l.code === language) continue;
        const altLoc = document.createElement('meta');
        altLoc.setAttribute('property', 'og:locale:alternate');
        altLoc.setAttribute('content', l.locale.replace('-', '_'));
        altLoc.setAttribute('data-alamivo-seo-extra', 'true');
        document.head.appendChild(altLoc);
      }
      const rssLink = document.createElement('link');
      rssLink.rel = 'alternate';
      rssLink.type = 'application/rss+xml';
      rssLink.title = `${siteName} RSS (${language.toUpperCase()})`;
      rssLink.href = `${editionOrigin}/rss-${language}.xml`;
      rssLink.setAttribute('data-alamivo-seo-extra', 'true');
      document.head.appendChild(rssLink);
    }

    if (route === 'article' && articleMeta.tags?.length) {
      for (const tg of articleMeta.tags.slice(0, 6)) {
        const tagMeta = document.createElement('meta');
        tagMeta.setAttribute('property', 'article:tag');
        tagMeta.setAttribute('content', tg);
        tagMeta.setAttribute('data-alamivo-seo-extra', 'true');
        document.head.appendChild(tagMeta);
      }
      const oembedLink = document.createElement('link');
      oembedLink.rel = 'alternate';
      oembedLink.type = 'application/json+oembed';
      oembedLink.title = pageTitle;
      oembedLink.href = `${origin}/api/oembed?url=${encodeURIComponent(canonicalUrl)}&lang=${encodeURIComponent(language)}`;
      oembedLink.setAttribute('data-alamivo-seo-extra', 'true');
      document.head.appendChild(oembedLink);
    }

    upsertMetaByName('twitter:card', 'summary_large_image');
    upsertMetaByName('twitter:site', `@${(settings.siteName || 'alamivo').toLowerCase().replace(/[^a-z0-9]/g, '')}`);
    upsertMetaByName('twitter:title', pageTitle);
    upsertMetaByName('twitter:description', pageDescription);
    upsertMetaByName('twitter:image', ogImage);
    upsertMetaByName('twitter:image:alt', ogImageAlt);

    // Pagination links (rel="prev" / rel="next")
    upsertLinkRel('prev', prevPageUrl);
    upsertLinkRel('next', nextPageUrl);

    // Language alternates (15-language subdomain URLs on custom domain or clean localized URLs in preview)
    document.head.querySelectorAll('link[data-alamivo-hreflang="true"]').forEach((n) => n.remove());
    if (route !== 'admin' && route !== 'search' && route !== 'not-found' && !robotsContent.startsWith('noindex')) {
      const qsSuffix = baseCanonicalPath.includes('?') ? `?${baseCanonicalPath.split('?')[1]}` : '';
      const cleanRouteOnly = baseCanonicalPath.split('?')[0];
      for (const l of TOP_LANGUAGES) {
        if (!eligibleHreflangs.includes(l.code)) continue;
        const link = document.createElement('link');
        link.rel = 'alternate';
        link.hreflang = l.code;
        link.href = `${buildAbsoluteLocalizedUrl(origin, cleanRouteOnly, l.code)}${qsSuffix}`;
        link.setAttribute('data-alamivo-hreflang', 'true');
        document.head.appendChild(link);
      }
      if (eligibleHreflangs.includes('en')) {
        const xDef = document.createElement('link');
        xDef.rel = 'alternate';
        xDef.hreflang = 'x-default';
        xDef.href = `${buildAbsoluteLocalizedUrl(origin, cleanRouteOnly, 'en')}${qsSuffix}`;
        xDef.setAttribute('data-alamivo-hreflang', 'true');
        document.head.appendChild(xDef);
      }
    }

    // Dynamic Google AdSense Auto-Ads Script (only when configured & not in admin CMS)
    const existingAdsense = document.getElementById('alamivo-adsense-script');
    if (adsenseClient && settings.adsenseAutoAds !== false && route !== 'admin') {
      const desiredSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        adsenseClient
      )}`;
      if (!existingAdsense || existingAdsense.getAttribute('src') !== desiredSrc) {
        if (existingAdsense) existingAdsense.remove();
        const adScript = document.createElement('script');
        adScript.id = 'alamivo-adsense-script';
        adScript.async = true;
        adScript.crossOrigin = 'anonymous';
        adScript.src = desiredSrc;
        document.head.appendChild(adScript);
      }
    } else if (existingAdsense) {
      existingAdsense.remove();
    }

    const ssrScript = document.getElementById('alamivo-ssr-jsonld');
    if (ssrScript) ssrScript.remove();

    let ldEl = document.getElementById('alamivo-jsonld') as HTMLScriptElement | null;
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.id = 'alamivo-jsonld';
      ldEl.type = 'application/ld+json';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [newsOrgSchema, websiteSchema, ...extraGraph],
    });
  }, [articles, categories, route, routeParam, settings, language, langMeta, workspaceLoaded]);

  return null;
}

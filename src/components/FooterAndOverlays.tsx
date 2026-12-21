import { useEffect, useId, useRef, useState } from 'react';
import { ArrowUp, Bell, ExternalLink, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useNews } from '../context/NewsContext';
import { getStaticPageContent, SOCIAL_NETWORK_NAMES } from '../data/translations';
import { AdBanner } from './AdBanner';
import { BrandMark } from './BrandMark';
import { ResilientImage } from './ResilientImage';

export function SocialBrandIcon({ network }: { network: string }) {
  const gradId = useId();
  switch (network) {
    case 'Facebook':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M16.4 15.2l.55-3.55h-3.4V9.35c0-.97.48-1.92 2-1.92H17.1V4.41S15.69 4.17 14.34 4.17c-2.82 0-4.66 1.71-4.66 4.8v2.68H6.56v3.55h3.12V23.8a12.1 12.1 0 0 0 3.87 0v-8.6h2.85z"
          />
        </svg>
      );
    case 'X':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#0F1419" />
          <path
            fill="#FFFFFF"
            d="M17.17 5.5h2.36l-5.16 5.9 6.07 8.1h-4.75l-3.72-4.87L7.7 19.5H5.34l5.52-6.31L5.04 5.5h4.87l3.37 4.45 3.89-4.45zm-.83 12.6h1.31L9.2 6.84H7.79l8.55 11.26z"
          />
        </svg>
      );
    case 'Instagram':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FD5949" />
              <stop offset="50%" stopColor="#D6249F" />
              <stop offset="100%" stopColor="#285AEB" />
            </linearGradient>
          </defs>
          <circle cx="12" cy="12" r="12" fill={`url(#${gradId})`} />
          <path
            fill="#FFFFFF"
            d="M8.8 5.2h6.4A3.6 3.6 0 0 1 18.8 8.8v6.4a3.6 3.6 0 0 1-3.6 3.6H8.8a3.6 3.6 0 0 1-3.6-3.6V8.8a3.6 3.6 0 0 1 3.6-3.6m-.15 1.4A2.05 2.05 0 0 0 6.6 8.65v6.7a2.05 2.05 0 0 0 2.05 2.05h6.7a2.05 2.05 0 0 0 2.05-2.05v-6.7A2.05 2.05 0 0 0 15.35 6.6h-6.7m7.05 1.15a.85.85 0 1 1 0 1.7.85.85 0 0 1 0-1.7M12 8.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2m0 1.4a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z"
          />
        </svg>
      );
    case 'YouTube':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#FF0000" />
          <path
            fill="#FFFFFF"
            d="M18.65 8.55a1.85 1.85 0 0 0-1.3-1.3C16.2 6.95 12 6.95 12 6.95s-4.2 0-5.35.3a1.85 1.85 0 0 0-1.3 1.3C5.05 9.7 5.05 12 5.05 12s0 2.3.3 3.45a1.85 1.85 0 0 0 1.3 1.3c1.15.3 5.35.3 5.35.3s4.2 0 5.35-.3a1.85 1.85 0 0 0 1.3-1.3c.3-1.15.3-3.45.3-3.45s0-2.3-.3-3.45zM10.55 14.2V9.8L14.4 12l-3.85 2.2z"
          />
        </svg>
      );
    case 'LinkedIn':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#0A66C2" />
          <path
            fill="#FFFFFF"
            d="M8.65 9.65v8.2H6.05v-8.2h2.6zm.17-2.45c0 .76-.57 1.37-1.48 1.37h-.02c-.88 0-1.45-.61-1.45-1.37 0-.78.59-1.37 1.49-1.37s1.45.59 1.46 1.37zm9.33 6v4.65h-2.6v-4.34c0-1.09-.39-1.83-1.36-1.83-.74 0-1.19.5-1.38.98-.07.17-.09.41-.09.65v4.54h-2.6s.03-7.36 0-8.2h2.6v1.16c.34-.53.96-1.29 2.34-1.29 1.71 0 2.99 1.12 2.99 3.63z"
          />
        </svg>
      );
    case 'Reddit':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#FF4500" />
          <path
            fill="#FFFFFF"
            d="M19.1 12.15a1.55 1.55 0 0 0-2.63-1.1c-1.08-.77-2.55-1.26-4.18-1.32l.72-3.36 2.33.5a1.1 1.1 0 1 0 1.12-1.14 1.1 1.1 0 0 0-1.01.66l-2.62-.56a.33.33 0 0 0-.39.25l-.81 3.83c-1.66.05-3.15.54-4.24 1.33a1.55 1.55 0 1 0-1.7 2.55c-.03.21-.05.42-.05.64 0 2.94 3.22 5.32 7.2 5.32s7.2-2.38 7.2-5.32c0-.21-.02-.42-.05-.63.48-.28.81-.8.81-1.4zM9.2 13.45a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3zm5.42 3.35c-.76.76-2.21.82-2.62.82s-1.86-.06-2.62-.82a.36.36 0 0 1 .51-.51c.48.48 1.49.65 2.11.65s1.63-.17 2.11-.65a.36.36 0 0 1 .51.51zm-.17-1.05a1.15 1.15 0 1 1 0-2.3 1.15 1.15 0 0 1 0 2.3z"
          />
        </svg>
      );
    case 'Threads':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#101010" />
          <path
            fill="#FFFFFF"
            d="M15.46 11.45a5.45 5.45 0 0 0-.25-.11c-.16-2.16-1.34-3.4-3.39-3.41h-.04c-1.22 0-2.24.52-2.87 1.46l1.31.9c.42-.64 1.07-.78 1.56-.78h.03c.67 0 1.18.2 1.5.58.24.28.4.66.48 1.14-.62-.11-1.3-.14-2.02-.1-2.02.12-3.32 1.29-3.23 2.93.04.84.46 1.56 1.17 2.04.6.4 1.38.59 2.19.55 1.07-.06 1.9-.47 2.48-1.22.44-.56.71-1.29.83-2.22.5.3.87.7 1.08 1.18.35.81.37 2.13-.74 3.24-.97.97-2.14 1.39-3.9 1.4-1.95-.01-3.43-.64-4.39-1.87-.91-1.15-1.38-2.8-1.4-4.91.02-2.11.49-3.76 1.4-4.91.96-1.23 2.44-1.86 4.39-1.87 1.96.01 3.47.65 4.46 1.88.49.61.85 1.37 1.09 2.25l1.53-.41c-.28-1.08-.73-2.03-1.36-2.81C16.25 5.26 14.35 4.46 12.01 4.45h-.02c-2.34.01-4.21.82-5.57 2.41-1.2 1.4-1.83 3.36-1.85 5.83v.02c.02 2.47.65 4.43 1.85 5.83 1.36 1.59 3.23 2.4 5.57 2.41h.02c2.16-.02 3.71-.58 4.97-1.84 1.71-1.71 1.66-3.84 1.1-5.15-.39-.92-1.14-1.66-2.17-2.16zm-3.27 4.02c-.9.05-1.83-.35-1.88-1.21-.04-.64.45-1.35 1.92-1.44.17-.01.34-.01.5-.01.54 0 1.05.05 1.51.15-.17 2.15-1.18 2.47-2.05 2.51z"
          />
        </svg>
      );
    case 'Bluesky':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#0285FF" />
          <path
            fill="#FFFFFF"
            d="M7.65 7.45c1.66 1.25 3.45 3.78 4.35 5.15.9-1.37 2.69-3.9 4.35-5.15 1.2-.9 3.15-1.6 3.15.62 0 .44-.25 3.72-.4 4.25-.52 1.85-2.42 2.32-4.1 2.04 2.95.5 3.7 2.16 2.08 3.82-3.08 3.16-4.43-.79-4.78-1.8-.06-.18-.09-.27-.09-.27s-.03.09-.09.27c-.35 1.01-1.7 4.96-4.78 1.8-1.62-1.66-.87-3.32 2.08-3.82-1.68.28-3.58-.19-4.1-2.04-.15-.53-.4-3.81-.4-4.25 0-2.22 1.95-1.52 3.15-.62z"
          />
        </svg>
      );
    case 'TikTok':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#010101" />
          <path
            fill="#25F4EE"
            d="M16.1 8.5a3.7 3.7 0 0 1-2.2-2.7V5.3h-2.1v9a2.1 2.1 0 1 1-1.5-2V10a4.3 4.3 0 1 0 3.7 4.25V9.6a5.8 5.8 0 0 0 3.4 1.1V8.6c-.45 0-.9-.04-1.3-.1z"
            opacity="0.9"
            transform="translate(-0.5,-0.3)"
          />
          <path
            fill="#FE2C55"
            d="M16.1 8.5a3.7 3.7 0 0 1-2.2-2.7V5.3h-2.1v9a2.1 2.1 0 1 1-1.5-2V10a4.3 4.3 0 1 0 3.7 4.25V9.6a5.8 5.8 0 0 0 3.4 1.1V8.6c-.45 0-.9-.04-1.3-.1z"
            opacity="0.9"
            transform="translate(0.5,0.3)"
          />
          <path
            fill="#FFFFFF"
            d="M16.1 8.5a3.7 3.7 0 0 1-2.2-2.7V5.3h-2.1v9a2.1 2.1 0 1 1-1.5-2V10a4.3 4.3 0 1 0 3.7 4.25V9.6a5.8 5.8 0 0 0 3.4 1.1V8.6c-.45 0-.9-.04-1.3-.1z"
          />
        </svg>
      );
    case 'Pinterest':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#E60023" />
          <path
            fill="#FFFFFF"
            d="M12.2 5.4c-3.85 0-5.8 2.75-5.8 5.05 0 1.38.52 2.61 1.65 3.07.18.07.35 0 .4-.2.04-.14.12-.5.16-.65.05-.2.03-.27-.11-.44-.32-.38-.53-.88-.53-1.58 0-2.03 1.52-3.85 3.96-3.85 2.16 0 3.35 1.32 3.35 3.09 0 2.32-1.03 4.28-2.55 4.28-.84 0-1.47-.7-1.27-1.55.24-1.02.71-2.12.71-2.86 0-.66-.35-1.21-1.08-1.21-.86 0-1.55.89-1.55 2.08 0 .76.26 1.27.26 1.27l-1.04 4.4c-.31 1.3-.05 2.89-.02 3.05.01.09.13.11.18.04.08-.1 1.07-1.33 1.4-2.55.1-.35.56-2.19.56-2.19.28.53 1.09.99 1.95.99 2.57 0 4.31-2.34 4.31-5.48 0-2.37-2.01-4.58-5.04-4.58z"
          />
        </svg>
      );
    case 'WhatsApp':
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#25D366" />
          <path
            fill="#FFFFFF"
            d="M12.02 5.3a6.68 6.68 0 0 0-5.76 10.05l-.85 3.12 3.2-.84a6.68 6.68 0 1 0 3.41-12.33zm3.88 9.44c-.16.46-.95.88-1.32.94-.35.05-.79.07-1.27-.08-.3-.1-.68-.22-1.17-.43-2.06-.89-3.4-2.97-3.5-3.1-.1-.14-.84-1.12-.84-2.14 0-1.02.53-1.52.72-1.72.19-.2.41-.26.55-.26h.4c.13 0 .3-.05.47.36.18.42.6 1.46.65 1.56.05.1.08.22.02.35-.07.14-.1.22-.2.34-.1.12-.21.27-.3.36-.1.1-.2.21-.09.41.12.2.52.86 1.12 1.39.77.69 1.42.9 1.62 1 .2.1.32.09.44-.05.12-.14.51-.6.65-.8.13-.2.27-.17.45-.1.18.07 1.18.56 1.38.66.2.1.34.15.39.24.05.08.05.49-.11.95z"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full block" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#26A5E4" />
          <path
            fill="#FFFFFF"
            d="M17.2 7.65l-1.95 9.2c-.14.64-.53.8-1.08.5l-3-2.21-1.45 1.4c-.16.16-.3.3-.61.3l.22-3.05 5.56-5.02c.24-.21-.05-.33-.37-.12l-6.87 4.33-2.96-.93c-.64-.2-.65-.64.14-.95l11.56-4.46c.54-.2 1.01.13.81.91z"
          />
        </svg>
      );
  }
}

export function StickyAdBar({ onNavigateContact }: { onNavigateContact: () => void }) {
  const { adSlots, settings, trackAdClick, t } = useNews();
  const [dismissed, setDismissed] = useState(false);

  if (!settings.allAdsEnabled || dismissed) return null;
  const sticky = adSlots.find((s) => s.id === 'AD-STICKY' && s.isEnabled);
  if (!sticky) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-stone-950 text-white border-t border-stone-800 px-4 py-2 print:hidden">
      <div className="max-w-[1280px] mx-auto flex items-center justify-center gap-4 text-xs relative">
        <a
          href={sticky.targetUrl || '#'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void trackAdClick(sticky.id)}
          className="flex items-center justify-center gap-2.5 min-w-0 text-center hover:text-amber-300 transition-colors"
        >
          <span className="font-semibold truncate">{sticky.adText || sticky.name}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNavigateContact}
            className="text-stone-400 hover:text-white underline cursor-pointer"
          >
            {t.advertise}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1 text-stone-400 hover:text-white cursor-pointer"
            aria-label={t.closeBottomAdBar}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function PortalFooter({ onOpenAuth }: { onOpenAuth: () => void }) {
  const {
    settings,
    categories,
    adSlots,
    navigate,
    subscribeNewsletter,
    isSubscribed,
    t,
    fmtDigits,
    language,
    langMeta,
    languages,
    setLanguage,
  } = useNews();
  const [email, setEmail] = useState('');
  const sn = SOCIAL_NETWORK_NAMES[language] || {};

  const socialLinks = [
    { key: 'Facebook', label: sn.Facebook || 'Facebook', url: settings.facebookUrl },
    { key: 'X', label: sn.X || 'X', url: settings.xUrl },
    { key: 'Instagram', label: sn.Instagram || 'Instagram', url: settings.instagramUrl },
    { key: 'YouTube', label: sn.YouTube || 'YouTube', url: settings.youtubeUrl },
    { key: 'LinkedIn', label: sn.LinkedIn || 'LinkedIn', url: settings.linkedinUrl },
    { key: 'Reddit', label: sn.Reddit || 'Reddit', url: settings.redditUrl },
    { key: 'Threads', label: sn.Threads || 'Threads', url: settings.threadsUrl },
    { key: 'Bluesky', label: sn.Bluesky || 'Bluesky', url: settings.blueskyUrl },
    { key: 'TikTok', label: sn.TikTok || 'TikTok', url: settings.tiktokUrl },
    { key: 'Pinterest', label: sn.Pinterest || 'Pinterest', url: settings.pinterestUrl },
    { key: 'WhatsApp', label: sn.WhatsApp || 'WhatsApp', url: settings.whatsappChannelUrl },
    { key: 'Telegram', label: sn.Telegram || 'Telegram', url: settings.telegramUrl },
  ].filter((s) => Boolean(s.url));

  const institutionalLinks = [
    { key: 'about', label: t.about, action: () => navigate('about') },
    { key: 'contact', label: t.contact, action: () => navigate('contact') },
    { key: 'editorial-policy', label: t.editorialPolicy, action: () => navigate('editorial-policy') },
    { key: 'corrections-policy', label: t.corrections, action: () => navigate('corrections-policy') },
    { key: 'privacy-policy', label: t.privacy, action: () => navigate('privacy-policy') },
    { key: 'terms', label: t.terms, action: () => navigate('terms') },
    { key: 'ad-policy', label: t.adPolicy, action: () => navigate('ad-policy') },
  ];

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    subscribeNewsletter(email.trim());
    setEmail('');
  };

  return (
    <footer className="bg-[#f5f5f5] dark:bg-[#0d0f14] text-stone-700 dark:text-stone-300 border-t-2 border-stone-900 dark:border-stone-700 mt-4 print:hidden">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-5 pt-3 flex justify-center">
        <AdBanner slotId="AD-FOOTER-MID" adSlots={adSlots} className="max-w-4xl" />
      </div>

      <div className="max-w-[1280px] mx-auto px-3 sm:px-5 pt-4 pb-4 space-y-3.5">
        {/* Top Footer Row: Logo + Description + Social Icons Below (Left) | Editor, Publisher, Address & Contact (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-3.5 border-b border-stone-300/80 dark:border-stone-800 items-center lg:items-start">
          <div className="lg:col-span-6 flex flex-col items-center text-center lg:items-start lg:text-left space-y-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('home');
              }}
              dir={langMeta.dir}
              className="inline-flex items-center justify-center lg:justify-start gap-3 group shrink-0"
            >
              <BrandMark size={54} className="w-[52px] h-[52px] transition-transform duration-200 group-hover:scale-105" />
              <div className="inline-flex flex-col items-center leading-none">
                <span className="font-brand text-[2.25rem] sm:text-[2.7rem] font-black leading-[0.86] text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 transition-colors">
                  {settings.siteName}
                </span>
                <span
                  dir={langMeta.dir}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.04em] text-[#D92027] dark:text-rose-400 mt-[3px]"
                >
                  <span className="flex-1 min-w-[12px] h-[1.5px] bg-[#D92027] dark:bg-rose-400 rounded-full shrink-0" aria-hidden="true" />
                  <span className="shrink-0">{settings.siteTagline}</span>
                  <span className="flex-1 min-w-[12px] h-[1.5px] bg-[#D92027] dark:bg-rose-400 rounded-full shrink-0" aria-hidden="true" />
                </span>
              </div>
            </a>

            <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed editorial-justify">
              {settings.siteDescription}
            </p>

            {/* Social Media Brand Icons Directly Under Logo & Description */}
            <div className="pt-0.5 flex flex-wrap items-center justify-center lg:justify-start gap-2">
              {socialLinks.map((s) => (
                <a
                  key={s.key}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-full overflow-hidden hover:scale-105 shadow-xs transition-transform shrink-0"
                >
                  <SocialBrandIcon network={s.key} />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col items-center lg:items-end text-center lg:text-right justify-center lg:pt-1 space-y-1.5 text-sm sm:text-[15px] text-stone-600 dark:text-stone-400">
            <p className="font-semibold text-stone-900 dark:text-stone-100 leading-relaxed">
              {t.editorLabel}: {settings.editorName} · {t.publisherLabel}: {settings.publisherName}
            </p>
            <p className="leading-relaxed">
              {settings.officeAddress}
            </p>
            <p className="tabular-nums font-medium text-stone-800 dark:text-stone-200">
              {settings.contactEmail} · {settings.contactPhone}
            </p>
          </div>
        </div>

        {/* Middle Directory: Responsive Sections Grid + Daily Briefing Newsletter */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-3.5 border-b border-stone-300/80 dark:border-stone-800">
          <div className="lg:col-span-8 space-y-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-950 dark:text-white text-center sm:text-left">
              {t.sectionsTitle}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-3 gap-y-1.5 text-sm font-medium">
              {categories.filter((c) => c.isActive !== false).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigate('category', c.slug)}
                  className="text-center sm:text-left py-0.5 text-stone-600 dark:text-stone-400 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer truncate"
                >
                  {c.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate('epaper')}
                className="text-center sm:text-left py-0.5 text-stone-600 dark:text-stone-400 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer truncate"
              >
                {t.epaper}
              </button>
              <button
                type="button"
                onClick={() => navigate('video')}
                className="text-center sm:text-left py-0.5 text-stone-600 dark:text-stone-400 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer truncate"
              >
                {t.videos}
              </button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-sm p-3 space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-950 dark:text-white">
                {t.dailyBriefing}
              </h3>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-snug">
                {t.briefingLead}
              </p>
              {isSubscribed ? (
                <p className="text-sm text-emerald-700 dark:text-emerald-400 font-semibold">
                  {t.subscribedBriefing}
                </p>
              ) : (
                <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="flex-1 min-w-0 px-3 py-1.5 text-sm rounded-sm bg-stone-50 dark:bg-stone-950 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-white focus:outline-none focus:border-[#D92027]"
                  />
                  <button
                    type="submit"
                    className="py-1.5 px-3.5 text-sm font-semibold bg-[#D92027] hover:bg-[#b81b21] text-white rounded-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.subscribeBtn}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Global Top 16 Languages Quick Switcher — Centered Across All Viewports */}
        <div className="flex flex-wrap items-center justify-center text-center gap-x-3 gap-y-1.5 text-sm pb-2.5 border-b border-stone-300/80 dark:border-stone-800">
          <span className="font-bold text-stone-900 dark:text-stone-200">{t.topLanguagesLabel}:</span>
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`cursor-pointer py-0.5 transition-colors ${
                lang.code === language
                  ? 'font-bold text-[#D92027] dark:text-rose-400 underline underline-offset-4'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-950 dark:hover:text-white'
              }`}
            >
              {lang.nativeName}
            </button>
          ))}
        </div>

        {/* Prothom Alo Institutional Links Row (Cleanly Wrapped on Mobile/Tab, Single Line on Desktop) */}
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-center gap-x-3 gap-y-1.5 lg:whitespace-nowrap text-sm font-semibold pb-2.5 border-b border-stone-300/80 dark:border-stone-800">
          {institutionalLinks.map((item, idx) => (
            <div key={item.key} className="inline-flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={item.action}
                className="text-stone-700 dark:text-stone-300 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                {item.label}
              </button>
              {idx < institutionalLinks.length - 1 && (
                <span className="hidden sm:inline text-stone-300 dark:text-stone-700" aria-hidden="true">
                  |
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Bottom Copyright & Back to Top Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left text-[11px] sm:text-xs text-stone-500 dark:text-stone-400">
          <span>
            © {fmtDigits(new Date().getFullYear())} {settings.publisherName}. {t.allRightsReserved}
          </span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1 font-semibold text-stone-800 dark:text-stone-200 hover:text-[#D92027] dark:hover:text-rose-400 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>{t.backToTop}</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}

export function EntryAdsOverlay() {
  const { adSlots, settings, trackAdClick, navigate, route, routeParam, t } = useNews();
  const [videoClosed, setVideoClosed] = useState(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const videoSlot = adSlots.find((s) => s.id === 'AD-VIDEO-INTRO' && s.isEnabled);
  const notif1 = adSlots.find((s) => s.id === 'AD-NOTIF-1' && s.isEnabled);
  const notif2 = adSlots.find((s) => s.id === 'AD-NOTIF-2' && s.isEnabled);
  const visibleNotifs = [notif1, notif2].filter(
    (n): n is NonNullable<typeof n> => Boolean(n && !dismissedNotifs.includes(n.id))
  );

  useEffect(() => {
    setVideoClosed(false);
  }, [route, routeParam]);

  useEffect(() => {
    if (!settings.allAdsEnabled) return;
    const timer = setTimeout(() => {
      if (notif1 || notif2) setNotifOpen(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, [settings.allAdsEnabled, notif1, notif2]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = muted;
    if (paused) vid.pause();
    else void vid.play().catch(() => {});
  }, [muted, paused]);

  if (!settings.allAdsEnabled) return null;

  return (
    <>
      {videoSlot && !videoClosed && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={t.sponsoredVideoAd}
          onClick={() => setVideoClosed(true)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1.5px] p-3 sm:p-6 print:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[92vw] sm:w-[70vw] md:w-[50vw] max-w-4xl bg-stone-950 text-white border border-stone-700 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-2 bg-stone-900 flex items-center justify-between text-xs text-stone-200 border-b border-stone-800">
              <span className="font-bold tracking-wide">{t.sponsoredSpotlight}</span>
              <button
                type="button"
                onClick={() => setVideoClosed(true)}
                className="p-1 rounded-full bg-stone-800 hover:bg-[#D92027] text-stone-200 hover:text-white transition-colors cursor-pointer"
                aria-label={t.closeVideoAd}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative aspect-video bg-black overflow-hidden">
              {videoSlot.videoUrl ? (
                <video
                  ref={videoRef}
                  src={videoSlot.videoUrl}
                  autoPlay
                  muted={muted}
                  loop
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="relative w-full h-full">
                  <ResilientImage
                    src={videoSlot.imageUrl}
                    alt={videoSlot.name}
                    className={`w-full h-full object-cover transition-transform duration-[4000ms] ease-out ${
                      paused ? 'scale-100' : 'scale-105'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-[#D92027] text-white text-[10px] font-bold uppercase tracking-wider">
                    {t.sponsored} · {t.videos}
                  </div>
                </div>
              )}
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="p-2 rounded bg-black/75 hover:bg-black text-white cursor-pointer"
                  aria-label={paused ? t.playVideoAd : t.pauseVideoAd}
                >
                  {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="p-2 rounded bg-black/75 hover:bg-black text-white cursor-pointer"
                  aria-label={muted ? t.unmuteLabel : t.muteLabel}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <a
              href={videoSlot.targetUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void trackAdClick(videoSlot.id)}
              className="block px-4 py-3 text-sm font-semibold hover:text-amber-300 transition-colors"
            >
              <p className="text-xs text-amber-400 font-bold mb-0.5">{videoSlot.name}</p>
              <p className="line-clamp-2">{videoSlot.adText || videoSlot.name}</p>
            </a>
          </div>
        </div>
      )}

      {/* Two Distinct Sponsored Notification Ad Cards */}
      {notifOpen && visibleNotifs.length > 0 && (
        <div className="fixed bottom-12 right-3 sm:right-4 z-40 w-[calc(100vw-1.5rem)] sm:w-80 space-y-2.5 print:hidden">
          {visibleNotifs.map((n) => {
            const isInternal = (n.targetUrl || '').startsWith('/');
            return (
              <div
                key={n.id}
                className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg shadow-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-stone-600 dark:text-stone-300">
                  <span className="inline-flex items-center gap-1.5 text-[#D92027] dark:text-rose-400">
                    <Bell className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.sponsoredNotifications}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setDismissedNotifs((prev) => [...prev, n.id])}
                    className="p-0.5 text-stone-400 hover:text-stone-800 dark:hover:text-white cursor-pointer"
                    aria-label={t.close}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <a
                  href={n.targetUrl || '#'}
                  target={isInternal ? undefined : '_blank'}
                  rel={isInternal ? undefined : 'noopener noreferrer'}
                  onClick={(e) => {
                    void trackAdClick(n.id);
                    if (isInternal && n.targetUrl === '/epaper') {
                      e.preventDefault();
                      navigate('epaper');
                    }
                  }}
                  className="flex items-start gap-2.5 group"
                >
                  {n.imageUrl && (
                    <div className="w-14 h-12 rounded overflow-hidden bg-stone-100 dark:bg-stone-800 shrink-0">
                      <ResilientImage
                        src={n.imageUrl}
                        alt={n.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                    <p className="font-bold text-stone-950 dark:text-white group-hover:text-[#D92027] dark:group-hover:text-rose-400 line-clamp-1">
                      {n.name}
                    </p>
                    <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-2 leading-snug">
                      {n.adText}
                    </p>
                  </div>
                </a>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export function StaticInfoPage({
  type,
}: {
  type: 'about' | 'contact' | 'editorial' | 'corrections' | 'privacy' | 'terms' | 'ad-policy';
}) {
  const { settings, language, t } = useNews();
  const contentMap = getStaticPageContent(language, type, settings);

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-5 py-5 space-y-3.5">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-3 space-y-1.5">
        <p className="text-xs font-mono uppercase tracking-widest text-rose-800 dark:text-rose-400">
          {settings.publisherName} · {t.institutionalRecord}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-950 dark:text-white editorial-justify">
          {contentMap.title}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 editorial-justify">{contentMap.subtitle}</p>
      </div>
      <div className="space-y-3 text-base leading-relaxed text-stone-700 dark:text-stone-300 editorial-justify">
        {contentMap.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}

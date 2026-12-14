import { useId } from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
  /** 'auto' follows website light/dark theme; 'light' or 'dark' locks the badge surface. */
  variant?: 'auto' | 'light' | 'dark';
}

/**
 * Official ALAMIVO emblem (identical across all 15 language editions & favicon):
 * A rounded-square badge featuring an open book at the base with a radiant
 * sunrise emerging from its center spine and spreading light upward.
 * Supports both Light (white) and Dark modes cleanly.
 */
export function BrandMark({ size = 34, className = '', variant = 'auto' }: BrandMarkProps) {
  const rawId = useId().replace(/:/g, '');
  const lightBgId = `alm-lbg-${rawId}`;
  const darkBgId = `alm-dbg-${rawId}`;
  const lightRimId = `alm-lrim-${rawId}`;
  const darkRimId = `alm-drim-${rawId}`;
  const glowId = `alm-glow-${rawId}`;
  const sunId = `alm-sun-${rawId}`;
  const rayId = `alm-ray-${rawId}`;
  const coverId = `alm-cov-${rawId}`;
  const pageLId = `alm-pgl-${rawId}`;
  const pageRId = `alm-pgr-${rawId}`;

  const showLight = variant === 'light' ? 'block' : variant === 'dark' ? 'hidden' : 'block dark:hidden';
  const showDark = variant === 'dark' ? 'block' : variant === 'light' ? 'hidden' : 'hidden dark:block';
  const pageStrokeClass =
    variant === 'light'
      ? 'stroke-[#1E293B]'
      : variant === 'dark'
      ? 'stroke-[#0F172A]'
      : 'stroke-[#1E293B] dark:stroke-[#0F172A]';
  const pageLineClass =
    variant === 'light'
      ? 'stroke-[#94A3B8]'
      : variant === 'dark'
      ? 'stroke-[#94A3B8]'
      : 'stroke-[#94A3B8] dark:stroke-[#94A3B8]';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 rounded-[24%] select-none drop-shadow-sm ${className}`}
    >
      <defs>
        {/* Light / White Mode Badge Surface */}
        <linearGradient id={lightBgId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#EEF2F6" />
        </linearGradient>
        <linearGradient id={lightRimId} x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#D92027" stopOpacity="0.65" />
        </linearGradient>

        {/* Dark Mode Badge Surface */}
        <radialGradient id={darkBgId} cx="50%" cy="22%" r="82%">
          <stop offset="0%" stopColor="#23293A" />
          <stop offset="58%" stopColor="#121622" />
          <stop offset="100%" stopColor="#07090F" />
        </radialGradient>
        <linearGradient id={darkRimId} x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.82" />
          <stop offset="52%" stopColor="#D92027" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#475569" stopOpacity="0.7" />
        </linearGradient>

        {/* Radiant Sun & Spreading Light */}
        <radialGradient id={glowId} cx="50%" cy="85%" r="65%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
          <stop offset="58%" stopColor="#EF4444" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={sunId} x1="24" y1="14" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D92027" />
        </linearGradient>
        <linearGradient id={rayId} x1="24" y1="8" x2="24" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>

        {/* Open Book Pages & Crimson Hardcover */}
        <linearGradient id={pageLId} x1="9" y1="22" x2="24" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F1F5F9" />
        </linearGradient>
        <linearGradient id={pageRId} x1="24" y1="22" x2="39" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={coverId} x1="7" y1="35" x2="41" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF233C" />
          <stop offset="50%" stopColor="#D92027" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
      </defs>

      {/* Light (White) Rounded-Square Backing */}
      <g className={showLight}>
        <rect x="1.5" y="1.5" width="45" height="45" rx="11.5" fill={`url(#${lightBgId})`} />
        <rect x="1.5" y="1.5" width="45" height="45" rx="11.5" stroke={`url(#${lightRimId})`} strokeWidth="1.45" />
        <rect x="3" y="3" width="42" height="42" rx="10" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="0.7" />
      </g>

      {/* Dark Rounded-Square Backing */}
      <g className={showDark}>
        <rect x="1.5" y="1.5" width="45" height="45" rx="11.5" fill={`url(#${darkBgId})`} />
        <rect x="1.5" y="1.5" width="45" height="45" rx="11.5" stroke={`url(#${darkRimId})`} strokeWidth="1.45" />
        <rect x="3" y="3" width="42" height="42" rx="10" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="0.6" />
      </g>

      {/* Warm Sunlight Glow Emerging from Book */}
      <ellipse cx="24" cy="21" rx="15" ry="10.5" fill={`url(#${glowId})`} />

      {/* Crisp Spreading Sun Rays */}
      <g stroke={`url(#${rayId})`} strokeWidth="2.05" strokeLinecap="round">
        <line x1="24" y1="13.6" x2="24" y2="8.4" />
        <line x1="19.06" y1="14.97" x2="16.85" y2="11.3" />
        <line x1="28.94" y1="14.97" x2="31.15" y2="11.3" />
        <line x1="15.52" y1="18.69" x2="12.3" y2="16.95" />
        <line x1="32.48" y1="18.69" x2="35.7" y2="16.95" />
      </g>

      {/* Rising Sun Dome Nestled Directly Behind Open Book Valley */}
      <path d="M 16.4 25.2 A 7.6 7.6 0 0 1 31.6 25.2 Z" fill={`url(#${sunId})`} />
      <path
        d="M 19.3 22.8 A 4.8 4.8 0 0 1 28.7 22.8"
        stroke="#FEF9C3"
        strokeOpacity="0.65"
        strokeWidth="1.05"
        strokeLinecap="round"
      />

      {/* Crimson Hardcover Cradle Under the Open Book */}
      <path
        d="M 6.8 35.6 C 12.6 34.4, 19.8 35.2, 24 39.2 C 28.2 35.2, 35.4 34.4, 41.2 35.6"
        stroke={`url(#${coverId})`}
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Open Book Left & Right Curved Pages */}
      <path
        d="M 24 24.5 C 20.4 20.6, 13.2 20.6, 8.6 22.1 L 8.0 34.3 C 13.2 33.0, 20.4 33.4, 24 37.0 Z"
        fill={`url(#${pageLId})`}
        strokeWidth="1.25"
        strokeLinejoin="round"
        className={pageStrokeClass}
      />
      <path
        d="M 24 24.5 C 27.6 20.6, 34.8 20.6, 39.4 22.1 L 40.0 34.3 C 34.8 33.0, 27.6 33.4, 24 37.0 Z"
        fill={`url(#${pageRId})`}
        strokeWidth="1.25"
        strokeLinejoin="round"
        className={pageStrokeClass}
      />

      {/* Subtle Editorial Print Lines Inside Both Open Pages */}
      <g strokeWidth="1.05" strokeLinecap="round" className={pageLineClass}>
        <path d="M 11.4 25.4 C 14.8 24.4, 18.2 24.6, 21.0 26.2" />
        <path d="M 11.2 29.4 C 14.7 28.4, 18.1 28.6, 21.0 30.2" />
        <path d="M 36.6 25.4 C 33.2 24.4, 29.8 24.6, 27.0 26.2" />
        <path d="M 36.8 29.4 C 33.3 28.4, 29.9 28.6, 27.0 30.2" />
      </g>

      {/* Center Book Spine Shadow Fold */}
      <line x1="24" y1="24.8" x2="24" y2="36.8" stroke="#94A3B8" strokeOpacity="0.65" strokeWidth="0.9" />
    </svg>
  );
}

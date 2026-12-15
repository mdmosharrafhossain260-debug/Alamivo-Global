import { useId } from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
  /** 'auto' follows website light/dark theme; 'light' or 'dark' locks the badge surface. */
  variant?: 'auto' | 'light' | 'dark';
}

/**
 * Official ALAMIVO emblem (identical across all 15 language editions & favicon):
 * Rounded-square badge with 3 curved fanned open-book page edges on both sides:
 * Red (top), Sky Blue / Asmani Nil (middle), and Tree-Leaf Green with leaf veins (bottom),
 * crowned by a giant rising half-sun spanning from left page tip to right page tip.
 */
export function BrandMark({ size = 34, className = '', variant = 'auto' }: BrandMarkProps) {
  const rawId = useId().replace(/:/g, '');
  const clipId = `alm-clip-${rawId}`;
  const lightBgId = `alm-lbg-${rawId}`;
  const darkBgId = `alm-dbg-${rawId}`;
  const lightRimId = `alm-lrim-${rawId}`;
  const darkRimId = `alm-drim-${rawId}`;
  const glowId = `alm-glow-${rawId}`;
  const sunId = `alm-sun-${rawId}`;
  const rayId = `alm-ray-${rawId}`;
  const redPageId = `alm-pred-${rawId}`;
  const bluePageId = `alm-pblue-${rawId}`;
  const greenPageId = `alm-pgreen-${rawId}`;

  const showLight = variant === 'light' ? 'block' : variant === 'dark' ? 'hidden' : 'block dark:hidden';
  const showDark = variant === 'dark' ? 'block' : variant === 'light' ? 'hidden' : 'hidden dark:block';
  const pageStrokeClass =
    variant === 'light'
      ? 'stroke-white/90'
      : variant === 'dark'
      ? 'stroke-[#0B101B]'
      : 'stroke-white/90 dark:stroke-[#0B101B]';
  const spineStrokeClass =
    variant === 'light'
      ? 'stroke-white/80'
      : variant === 'dark'
      ? 'stroke-[#0B101B]/85'
      : 'stroke-white/80 dark:stroke-[#0B101B]/85';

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
        <clipPath id={clipId}>
          <rect x="1.2" y="1.2" width="45.6" height="45.6" rx="11.5" />
        </clipPath>

        {/* Light / White Mode Badge Surface */}
        <linearGradient id={lightBgId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#EEF2F6" />
        </linearGradient>
        <linearGradient id={lightRimId} x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#D92027" stopOpacity="0.72" />
        </linearGradient>

        {/* Dark Mode Badge Surface */}
        <radialGradient id={darkBgId} cx="50%" cy="28%" r="84%">
          <stop offset="0%" stopColor="#242B3E" />
          <stop offset="58%" stopColor="#121622" />
          <stop offset="100%" stopColor="#07090F" />
        </radialGradient>
        <linearGradient id={darkRimId} x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.86" />
          <stop offset="52%" stopColor="#D92027" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#475569" stopOpacity="0.72" />
        </linearGradient>

        {/* Giant Golden-Amber Half Sun */}
        <radialGradient id={glowId} cx="50%" cy="64%" r="58%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={sunId} x1="24" y1="14" x2="24" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="48%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id={rayId} x1="24" y1="6" x2="24" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>

        {/* 3 Colored Fanned Pages: Red (Top), Sky Blue / Asmani Nil (Middle), Tree-Leaf Green (Bottom) */}
        <linearGradient id={redPageId} x1="24" y1="30" x2="24" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="45%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id={bluePageId} x1="24" y1="33" x2="24" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="38%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={greenPageId} x1="24" y1="37" x2="24" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="42%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Light / Dark Rounded-Square Backdrops */}
        <rect x="1.2" y="1.2" width="45.6" height="45.6" rx="11.5" fill={`url(#${lightBgId})`} className={showLight} />
        <rect x="1.2" y="1.2" width="45.6" height="45.6" rx="11.5" fill={`url(#${darkBgId})`} className={showDark} />

        {/* Sunlight Aura */}
        <circle cx="24" cy="27" r="21" fill={`url(#${glowId})`} />

        {/* 7 Spreading Sun Rays Crowning the Large Half-Sun */}
        <g stroke={`url(#${rayId})`} strokeWidth="2.1" strokeLinecap="round">
          <line x1="24" y1="12.9" x2="24" y2="7" />
          <line x1="17.48" y1="13.93" x2="15.66" y2="8.32" />
          <line x1="30.52" y1="13.93" x2="32.34" y2="8.32" />
          <line x1="11.6" y1="16.93" x2="8.13" y2="12.16" />
          <line x1="36.4" y1="16.93" x2="39.87" y2="12.16" />
          <line x1="6.93" y1="21.6" x2="3.85" y2="19.36" />
          <line x1="41.07" y1="21.6" x2="44.15" y2="19.36" />
        </g>

        {/* Giant Half Sun Spanning from Left Page Tips to Right Page Tips */}
        <path d="M 4.8 34.0 A 19.2 19.2 0 0 1 43.2 34.0 Z" fill={`url(#${sunId})`} />
        <path
          d="M 9.8 28.0 A 14.8 14.8 0 0 1 38.2 28.0"
          stroke="#FEF9C3"
          strokeOpacity="0.65"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        {/* Layer 3: Red (Lal) */}
        <path
          d="M 24 35.6 C 18.2 30.8, 10.6 30.6, 4.4 32.8 L 2 48 L 24 48 Z"
          fill={`url(#${redPageId})`}
          strokeWidth="1.15"
          strokeLinejoin="round"
          className={pageStrokeClass}
        />
        <path
          d="M 24 35.6 C 29.8 30.8, 37.4 30.6, 43.6 32.8 L 46 48 L 24 48 Z"
          fill={`url(#${redPageId})`}
          strokeWidth="1.15"
          strokeLinejoin="round"
          className={pageStrokeClass}
        />

        {/* Layer 2: Sky Blue (Asmani Nil) */}
        <path
          d="M 24 39.0 C 18.2 34.4, 10.6 34.2, 4.1 36.4 L 2 48 L 24 48 Z"
          fill={`url(#${bluePageId})`}
          strokeWidth="1.15"
          strokeLinejoin="round"
          className={pageStrokeClass}
        />
        <path
          d="M 24 39.0 C 29.8 34.4, 37.4 34.2, 43.9 36.4 L 46 48 L 24 48 Z"
          fill={`url(#${bluePageId})`}
          strokeWidth="1.15"
          strokeLinejoin="round"
          className={pageStrokeClass}
        />

        {/* Layer 1: Tree-Leaf Green Page with Botanical Leaf Contour & Veins */}
        <path
          d="M 24 42.4 C 19.2 38.2, 12.2 37.4, 4.0 39.8 L 2 48 L 24 48 Z"
          fill={`url(#${greenPageId})`}
          strokeWidth="1.2"
          strokeLinejoin="round"
          className={pageStrokeClass}
        />
        <path
          d="M 24 42.4 C 28.8 38.2, 35.8 37.4, 44.0 39.8 L 46 48 L 24 48 Z"
          fill={`url(#${greenPageId})`}
          strokeWidth="1.2"
          strokeLinejoin="round"
          className={pageStrokeClass}
        />

        {/* Delicate Tree-Leaf Midrib & Angled Veins on Both Bottom Pages */}
        <g stroke="#DCFCE7" strokeOpacity="0.86" strokeLinecap="round" fill="none">
          {/* Left Leaf Midrib & Side Veins */}
          <path d="M 23.1 45.2 Q 15.0 41.4 5.4 40.4" strokeWidth="0.95" />
          <path d="M 18.6 43.3 L 16.4 40.4" strokeWidth="0.72" />
          <path d="M 14.2 41.8 L 12.0 39.4" strokeWidth="0.72" />
          <path d="M 9.8 40.9 L 8.0 39.2" strokeWidth="0.68" />
          <path d="M 16.4 42.7 L 14.8 45.4" strokeWidth="0.65" />
          <path d="M 11.8 41.4 L 10.2 44.0" strokeWidth="0.65" />

          {/* Right Leaf Midrib & Side Veins */}
          <path d="M 24.9 45.2 Q 33.0 41.4 42.6 40.4" strokeWidth="0.95" />
          <path d="M 29.4 43.3 L 31.6 40.4" strokeWidth="0.72" />
          <path d="M 33.8 41.8 L 36.0 39.4" strokeWidth="0.72" />
          <path d="M 38.2 40.9 L 40.0 39.2" strokeWidth="0.68" />
          <path d="M 31.6 42.7 L 33.2 45.4" strokeWidth="0.65" />
          <path d="M 36.2 41.4 L 37.8 44.0" strokeWidth="0.65" />
        </g>

        {/* Center Spine Fold */}
        <line x1="24" y1="35.6" x2="24" y2="46.8" strokeWidth="1.1" className={spineStrokeClass} />
      </g>

      {/* Rounded-Square Outer Framing Borders */}
      <g className={showLight}>
        <rect x="1.2" y="1.2" width="45.6" height="45.6" rx="11.5" stroke={`url(#${lightRimId})`} strokeWidth="1.5" />
      </g>
      <g className={showDark}>
        <rect x="1.2" y="1.2" width="45.6" height="45.6" rx="11.5" stroke={`url(#${darkRimId})`} strokeWidth="1.5" />
      </g>
    </svg>
  );
}

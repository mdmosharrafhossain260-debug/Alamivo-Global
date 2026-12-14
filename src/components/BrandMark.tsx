interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Fixed global news emblem for ALAMIVO.
 * Combines a rising sun-crimson meridian globe with an architectural "A" press beacon,
 * remaining identical across all 10 localized editions.
 */
export function BrandMark({ size = 34, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Crisp globe outer ring */}
      <circle
        cx="20"
        cy="20"
        r="17.5"
        stroke="currentColor"
        strokeWidth="1.75"
        className="text-stone-900 dark:text-stone-100"
      />
      {/* Equatorial & vertical global meridian lines */}
      <ellipse
        cx="20"
        cy="20"
        rx="8.5"
        ry="17.5"
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-stone-400 dark:text-stone-500"
      />
      <line
        x1="2.5"
        y1="20"
        x2="37.5"
        y2="20"
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-stone-400 dark:text-stone-500"
      />
      {/* Signature Prothom-inspired crimson press sun disk */}
      <circle cx="20" cy="13.5" r="5.2" fill="#D92027" />
      {/* Architectural "A" press chevron anchored across the horizon */}
      <path
        d="M11.5 30.5L20 13.5L28.5 30.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-stone-950 dark:text-white"
      />
      <line
        x1="14.7"
        y1="24.5"
        x2="25.3"
        y2="24.5"
        stroke="#D92027"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
